// End-to-end over an in-memory database: ingestion/merge, reminders lifecycle, and the HTTP API.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
process.env.ADMIN_TOKEN = 'test-admin';
import test from 'node:test';
import assert from 'node:assert/strict';

const { getDb } = await import('../server/db.js');
const { processRaw } = await import('../server/pipeline/ingest.js');
const { DedupeIndex } = await import('../server/pipeline/dedupe.js');
const { upsertEvent } = await import('../server/events/ingest.js');
const rem = await import('../server/notify/reminders.js');
const { createApp } = await import('../server/index.js');

const desc = `About the role\nBuild Python services for satellite operations.\nRequirements\n• Bachelor's degree in Computer Science\n• Experience with Python and SQL\nPreferred\n• Docker\nApply by 2099-01-15.\n` + 'More detail about the team and mission. '.repeat(30);
const idx = new DedupeIndex();

test('ingest: create, update, merge across platforms, skip senior', () => {
  const base = { source: 'greenhouse:acme', platform: 'greenhouse', sourceJobId: '1', title: 'Software Engineer I', company: 'Acme Space Inc.', companyDomain: 'acme.example', location: 'Greenbelt, MD', descriptionText: desc, url: 'https://boards.greenhouse.io/acme/jobs/1', applyUrl: 'https://boards.greenhouse.io/acme/jobs/1', isDirect: true, postedAt: new Date().toISOString() };
  assert.equal(processRaw(base, idx), 'created');
  assert.equal(processRaw(base, idx), 'updated');
  assert.equal(processRaw({ ...base, source: 'jsearch', platform: 'linkedin', sourceJobId: 'li-9', company: 'Acme Space', url: 'https://www.linkedin.com/jobs/view/9', applyUrl: 'https://boards.greenhouse.io/acme/jobs/1?utm_source=linkedin', isDirect: false }, idx), 'merged');
  assert.equal(processRaw({ ...base, sourceJobId: '2', title: 'Senior Staff Engineer', url: 'https://boards.greenhouse.io/acme/jobs/2' }, idx), 'skipped:experienced-level');
  const db = getDb();
  assert.equal(db.prepare('SELECT COUNT(*) n FROM jobs').get().n, 1);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM job_sources').get().n, 2);
  const job = db.prepare('SELECT * FROM jobs').get();
  assert.equal(job.apply_url, 'https://boards.greenhouse.io/acme/jobs/1', 'employer link stays canonical');
  assert.ok(JSON.parse(job.ties_json).some(t => t.type === 'near'));
});

test('reminders: verify → schedule → dispatch → reschedule → unsubscribe', async () => {
  const db = getDb();
  const startsAt = new Date(Date.now() + 3 * 86400000).toISOString();
  upsertEvent({ source: 'terplink', sourceId: '77', name: 'Career Fair Prep Workshop', organization: 'Test Org', startsAt, endsAt: null, location: 'Room 1', description: 'Resume tips', url: 'https://example.org/e/77', imageUrl: null, categories: [], perks: ['Free Food'] });
  const ev = db.prepare('SELECT * FROM events').get();
  assert.ok(JSON.parse(ev.tags_json).includes('career'));
  const start = await rem.startVerification({ channel: 'sms', address: '(301) 555-0199', consent: true });
  const code = db.prepare(`SELECT body FROM outbox ORDER BY id DESC`).get().body.match(/\d{6}/)[0];
  assert.throws(() => rem.confirmVerification({ contactId: start.contactId, code: code === '000000' ? '111111' : '000000' }), /not correct/);
  const { token } = rem.confirmVerification({ contactId: start.contactId, code });
  const r = rem.createReminders({ token, kind: 'event', itemId: ev.id, offsets: [1440, 60] });
  assert.equal(r.created.length, 2);
  // event moves an hour later -> reminders follow
  upsertEvent({ source: 'terplink', sourceId: '77', name: 'Career Fair Prep Workshop', organization: 'Test Org', startsAt: new Date(new Date(startsAt).getTime() + 3600000).toISOString(), endsAt: null, location: 'Room 1', description: 'Resume tips', url: 'https://example.org/e/77', imageUrl: null, categories: [], perks: [] });
  await new Promise(res => setTimeout(res, 50));
  const rows = db.prepare('SELECT * FROM reminders ORDER BY offset_minutes').all();
  assert.equal(new Date(rows[1].item_time).getTime(), new Date(startsAt).getTime() + 3600000);
  db.prepare(`UPDATE reminders SET send_at = ? WHERE offset_minutes = 1440`).run(new Date(Date.now() - 1000).toISOString());
  const d = await rem.dispatchDue();
  assert.equal(d.sent, 1);
  assert.match(db.prepare(`SELECT body FROM outbox ORDER BY id DESC`).get().body, /Career Fair Prep Workshop/);
  const unsub = db.prepare('SELECT unsubscribe_token FROM contacts').get().unsubscribe_token;
  assert.ok(rem.unsubscribe(unsub));
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM reminders WHERE status = 'scheduled'`).get().n, 0);
});

test('HTTP API', async () => {
  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    const jobs = await (await fetch(`${base}/jobs?major=computer-science&cities=college-park&skills=Python,SQL`)).json();
    assert.equal(jobs.total, 1);
    assert.ok(jobs.items[0].fit.score >= 70, String(jobs.items[0].fit.score));
    const detail = await (await fetch(`${base}/jobs/${jobs.items[0].job.id}`)).json();
    assert.equal(detail.job.sources.length, 2);
    const ics = await fetch(`${base}/jobs/${jobs.items[0].job.id}/ics`);
    assert.equal(ics.status, 200);
    assert.match(await ics.text(), /BEGIN:VEVENT/);
    const an = await (await fetch(`${base}/jobs/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Financial Analyst', company: 'Capital One', text: 'Build financial models in Excel. Requirements: Bachelor’s degree in Finance. 0-1 years of experience.' }) })).json();
    assert.equal(an.job.analysis.family, 'finance');
    assert.ok(an.job.ties.some(t => t.label === 'Terp-heavy employer'));
    const meta = await (await fetch(`${base}/meta`)).json();
    assert.equal(meta.notify.sms, 'log');
    assert.equal((await fetch(`${base}/admin/overview`)).status, 401);
    assert.equal((await fetch(`${base}/admin/overview`, { headers: { Authorization: 'Bearer test-admin' } })).status, 200);
    const bad = await fetch(`${base}/jobs/import`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: 'http://127.0.0.1:22/' }) });
    assert.equal(bad.status, 422, 'private addresses are refused');
  } finally { server.close(); }
});
