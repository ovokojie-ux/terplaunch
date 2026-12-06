// S4: email reminders for milestones (UMD career fairs, registrar dates, your own dates), over an in-memory database.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
process.env.ADMIN_TOKEN = 'test-admin';
import test from 'node:test';
import assert from 'node:assert/strict';

const { getDb } = await import('../server/db.js');
const rem = await import('../server/notify/reminders.js');
const { CAREER_FAIRS } = await import('../shared/data/careerFairs.js');
const { datesBetween } = await import('../server/data/termDates.js');
const { easternIso } = await import('../shared/time.js');

const day = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
let token;

test('verify an email address', async () => {
  const db = getDb();
  const start = await rem.startVerification({ channel: 'email', address: 'Student@Example.com', consent: true });
  assert.match(start.masked, /^s•••@example\.com$/);
  const code = db.prepare('SELECT body FROM outbox ORDER BY id DESC').get().body.match(/\d{6}/)[0];
  ({ token } = rem.confirmVerification({ contactId: start.contactId, code }));
  assert.ok(token);
});

test('a career fair: 8 a.m. College Park time, on the day and days before', async () => {
  CAREER_FAIRS.push({ id: 'test-fair', name: 'Test Engineering Fair', start: day(20), from: '12:00', to: '18:00', place: 'Stamp Student Union' });
  const r = rem.createReminders({ token, kind: 'fair', itemId: 'test-fair', offsets: [10080, 0, 999] });
  assert.equal(r.created.length, 2); // 999 isn't a choice
  assert.equal(r.channel, 'email');
  const db = getDb();
  const row = db.prepare(`SELECT * FROM reminders WHERE kind = 'fair' AND offset_minutes = 0`).get();
  assert.equal(row.item_time, easternIso(day(20), '08:00'));
  db.prepare(`UPDATE reminders SET send_at = ? WHERE id = ?`).run(new Date(Date.now() - 1000).toISOString(), row.id);
  assert.equal((await rem.dispatchDue()).sent, 1);
  const mail = db.prepare('SELECT subject, body FROM outbox ORDER BY id DESC').get();
  assert.match(mail.subject, /^Reminder: Test Engineering Fair — today$/);
  assert.match(mail.body, /is today, 12 p\.m\. to 6 p\.m\., at Stamp Student Union\./);
  assert.match(mail.body, /Unsubscribe: /);
  // The Career Center moves the fair: the reminder for the old date is cancelled, not sent.
  CAREER_FAIRS.at(-1).start = day(21);
  db.prepare(`UPDATE reminders SET send_at = ? WHERE kind = 'fair' AND status = 'scheduled'`).run(new Date(Date.now() - 1000).toISOString());
  assert.equal((await rem.dispatchDue()).sent, 0);
  assert.equal(db.prepare(`SELECT error FROM reminders WHERE kind = 'fair' AND offset_minutes = 10080`).get().error, 'fair moved or removed');
  CAREER_FAIRS.pop();
  assert.throws(() => rem.createReminders({ token, kind: 'fair', itemId: 'just-in-time' }), /isn’t dated yet/);
});

test('a UMD date from the registrar', async t => {
  const d = datesBetween(day(3), day(190)).items.find(x => x.from >= day(3));
  if (!d) return t.skip('no registrar dates ahead in the data');
  const r = rem.createReminders({ token, kind: 'term', itemId: `${d.from}|${d.name}`, offsets: [1440] });
  assert.equal(r.created.length, 1);
  assert.throws(() => rem.createReminders({ token, kind: 'term', itemId: `${d.from}|Made-up day` }), /isn’t on the registrar’s calendar/);
});

test('your own milestone: checked, then sent with a link back to the site', async () => {
  assert.throws(() => rem.cleanMilestone({ title: '', date: day(5) }), /name/);
  assert.throws(() => rem.cleanMilestone({ title: 'Too far', date: day(400) }), /a year/);
  assert.throws(() => rem.cleanMilestone({ title: 'Past', date: day(-3) }), /a year/);
  assert.equal(rem.cleanMilestone({ title: 'x', date: day(5), path: '//evil.example' }).path, '/me/reminders');
  assert.equal(rem.cleanMilestone({ title: 'x', date: day(5), path: 'https://evil.example' }).path, '/me/reminders');
  assert.equal(rem.cleanMilestone({ title: ' Interview <b>at</b>\n Acme ', date: day(5), path: '/launch/plan' }).title, 'Interview  b at /b  Acme'.replace(/\s+/g, ' '));
  assert.throws(() => rem.createReminders({ token, kind: 'milestone', itemId: 'Bad Id!', extra: { title: 'x', date: day(5) } }), /Unknown item/);
  const r = rem.createReminders({ token, kind: 'milestone', itemId: 'plan-end', offsets: [1440], extra: { title: 'Your 90-day plan ends', date: day(5), path: '/launch/plan' } });
  assert.equal(r.created.length, 1);
  const db = getDb();
  db.prepare(`UPDATE reminders SET send_at = ? WHERE kind = 'milestone'`).run(new Date(Date.now() - 1000).toISOString());
  assert.equal((await rem.dispatchDue()).sent, 1);
  const mail = db.prepare('SELECT subject, body FROM outbox ORDER BY id DESC').get();
  assert.match(mail.subject, /^Reminder: Your 90-day plan ends — \w+day, \w+ \d+$/);
  assert.match(mail.body, /Open TerpLaunch: http\S*\/launch\/plan/);
  assert.throws(() => rem.createReminders({ token, kind: 'nope', itemId: 'x' }), /Unknown reminder type/);
  assert.throws(() => rem.createReminders({ token: 'bad', kind: 'milestone', itemId: 'x' }), /Verify/);
});

test('a date the registrar lists under two terms belongs to the later one (May Commencement is Spring’s)', () => {
  const c = datesBetween('2027-05-20', '2027-05-30').items.filter(x => x.name === 'Commencement');
  assert.ok(c.length >= 1);
  for (const x of c) assert.equal(x.label, 'Spring 2027');
});
