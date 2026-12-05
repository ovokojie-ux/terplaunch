// TerpLaunch's own reviews, end to end over HTTP with an in-memory database: sign-in, limits, reports, moderators.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
process.env.ADMIN_TOKEN = 'test-admin';
process.env.PUBLIC_URL = 'http://localhost:3000';
import test from 'node:test';
import assert from 'node:assert/strict';

const auth = await import('../server/auth.js');
const R = await import('../server/reviews.js');
const { createApp } = await import('../server/index.js');
const { getDb, authorKey } = await import('../server/db.js');

const codes = {};
auth.__setAuthTestHooks({ codeSink: (email, code) => { codes[email] = code; } });
const server = createApp().listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;
test.after(() => server.close());

const req = (method, body, cookie, extra = {}) => ({
  method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...extra }, body: body ? JSON.stringify(body) : undefined,
});
async function signIn(email) {
  await fetch(`${base}/auth/email/start`, req('POST', { email }));
  const res = await fetch(`${base}/auth/email/verify`, req('POST', { email, code: codes[email] }));
  return (res.headers.getSetCookie().find(c => c.startsWith('tl_session=')) || '').split(';')[0];
}

const db = getDb();
db.prepare(`INSERT INTO courses (term, id, dept, level, title, credits_min, credits_max, gen_ed_json, grading_json, reqs_json, prereq_ids_json, description) VALUES ('202701', 'CMSC131', 'CMSC', 100, 'Object-Oriented Programming I', 4, 4, '[]', '[]', '{}', '[]', 'Intro')`).run();
db.prepare(`INSERT INTO course_sections (term, course_id, section, instructors_json, seats, open_seats, waitlist, holdfile, delivery, meetings_json) VALUES ('202701', 'CMSC131', '0101', '["Pat Lee"]', 30, 3, 0, 0, 'f2f', '[]')`).run();

const good = { course: 'CMSC131', professor: 'Pat Lee', term: 'Fall 2026', rating: 4, difficulty: 3, grade: 'A-', body: 'Clear lectures and fair projects. Start the projects early and go to office hours.', agree: true };

test('reviews: sign in to write; text, class and professor are checked', async () => {
  const out = await fetch(`${base}/reviews`, req('POST', good));
  assert.equal(out.status, 401);
  const a = await signIn('a@terpmail.umd.edu');
  const bad = async (patch, re) => {
    const r = await fetch(`${base}/reviews`, req('POST', { ...good, ...patch }, a));
    assert.equal(r.status, 400, JSON.stringify(patch));
    assert.match((await r.json()).error, re);
  };
  await bad({ body: 'too short' }, /at least 40/);
  await bad({ body: 'Great class, see my notes at www.example.com for the whole semester.' }, /links/);
  await bad({ body: 'Great class. Text me at 301-555-0199 if you want my old notes from it.' }, /phone/);
  await bad({ body: 'Great class. Email me at terp@example.com if you want my old notes.' }, /email/);
  await bad({ professor: 'Somebody Else' }, /don’t have Somebody Else teaching CMSC131/);
  await bad({ course: 'ZZZZ999' }, /UMD class/);
  await bad({ rating: 9 }, /1 to 5 stars/);
  await bad({ term: 'Fall 2099' }, /hasn’t happened/);
  await bad({ agree: false }, /guidelines/);

  const ok = await (await fetch(`${base}/reviews`, req('POST', good, a))).json();
  assert.equal(ok.updated, false);
  // The same class + professor again edits it instead of adding a second one.
  const again = await (await fetch(`${base}/reviews`, req('POST', { ...good, rating: 5 }, a))).json();
  assert.deepEqual([again.id, again.updated], [ok.id, true]);

  const mine = await (await fetch(`${base}/reviews?course=CMSC131`, req('GET', null, a))).json();
  assert.equal(mine.items.length, 1);
  assert.equal(mine.items[0].mine, true);
  assert.equal(mine.items[0].rating, 5);
  assert.deepEqual(mine.professorsTaught, ['Pat Lee']);
  const anon = await (await fetch(`${base}/reviews?course=CMSC131`)).json();
  assert.equal(anon.items[0].mine, false);
  assert.ok(!JSON.stringify(anon).includes('terpmail'), 'no names or emails');
  assert.deepEqual(anon.summary, { count: 1, rating: 5, difficulty: 3 });
  const byProf = await (await fetch(`${base}/reviews?professor=${encodeURIComponent('Pat Lee')}`)).json();
  assert.equal(byProf.items.length, 1);
  assert.deepEqual(R.reviewStats(['CMSC131']).CMSC131.professors['Pat Lee'], { count: 1, rating: 5, difficulty: 3 });
});

test('reviews: reports hide a review until a moderator keeps or removes it', async () => {
  const a = await signIn('a2@terpmail.umd.edu');
  const b = await signIn('b@terpmail.umd.edu');
  const c = await signIn('c@terpmail.umd.edu');
  const { id } = await (await fetch(`${base}/reviews`, req('POST', { ...good, professor: '', body: 'Too much busywork but the TAs were great. Expect weekly quizzes in discussion.' }, a))).json();
  const own = await fetch(`${base}/reviews/${id}/report`, req('POST', { reason: 'spam' }, a));
  assert.match((await own.json()).error, /your own review/);
  assert.equal((await fetch(`${base}/reviews/${id}/report`, req('POST', { reason: 'nope' }, b))).status, 400);
  await fetch(`${base}/reviews/${id}/report`, req('POST', { reason: 'personal' }, b));
  await fetch(`${base}/reviews/${id}/report`, req('POST', { reason: 'personal' }, b)); // counted once
  await fetch(`${base}/reviews/${id}/report`, req('POST', { reason: 'false' }, c));
  let list = await (await fetch(`${base}/reviews?course=CMSC131`)).json();
  assert.ok(list.items.some(r => r.id === id), 'two reports: still shown');
  await fetch(`${base}/reviews/${id}/report`, req('POST', { reason: 'spam' })); // signed out counts too
  list = await (await fetch(`${base}/reviews?course=CMSC131`)).json();
  assert.ok(!list.items.some(r => r.id === id), 'three reports: hidden');
  const author = await (await fetch(`${base}/reviews?course=CMSC131`, req('GET', null, a))).json();
  assert.equal(author.items.find(r => r.id === id).status, 'hidden', 'the author still sees it, marked hidden');

  const admin = { Authorization: 'Bearer test-admin' };
  assert.equal((await fetch(`${base}/admin/reviews`)).status, 401);
  const q = await (await fetch(`${base}/admin/reviews`, { headers: admin })).json();
  const item = q.reported.find(r => r.id === id);
  assert.equal(item.reports, 3);
  assert.match(item.writer.code, /^[0-9a-f]{8}$/, 'moderators get a writer code, not a name');
  assert.equal(item.writer.reviews, 1);
  const a2 = db.prepare(`SELECT id FROM users WHERE email = 'a2@terpmail.umd.edu'`).get().id;
  assert.ok(!JSON.stringify(q).includes('terpmail') && !JSON.stringify(q).includes(a2), 'no emails or account ids for moderators');
  assert.ok(item.reasons.some(x => /Personal attack/.test(x)));
  await fetch(`${base}/admin/reviews/${id}`, req('POST', { action: 'keep' }, null, admin));
  list = await (await fetch(`${base}/reviews?course=CMSC131`)).json();
  assert.ok(list.items.some(r => r.id === id), 'kept: shown again');
  await fetch(`${base}/admin/reviews/${id}`, req('POST', { action: 'remove', note: 'personal attack' }, null, admin));
  list = await (await fetch(`${base}/reviews?course=CMSC131`)).json();
  assert.ok(!list.items.some(r => r.id === id), 'removed');
  const edit = await fetch(`${base}/reviews`, req('POST', { ...good, professor: '' }, a));
  assert.equal(edit.status, 403, 'a removed review can’t be edited back');
  assert.equal((await fetch(`${base}/reviews/${id}`, req('DELETE', null, a))).status, 404);
});

test('reviews: daily limit, and deleting your own', async () => {
  const d = await signIn('d@terpmail.umd.edu');
  const uid = db.prepare(`SELECT id FROM users WHERE email = 'd@terpmail.umd.edu'`).get().id;
  const now = new Date().toISOString();
  for (let i = 0; i < R.LIMITS.perDay; i++) {
    db.prepare(`INSERT INTO courses (term, id, dept, level, title, credits_min, credits_max, gen_ed_json, grading_json, reqs_json, prereq_ids_json, description) VALUES ('202701', ?, 'TEST', 100, 'T', 3, 3, '[]', '[]', '{}', '[]', '')`).run(`TEST1${String(i).padStart(2, '0')}`);
    db.prepare(`INSERT INTO reviews (author, course_id, professor, rating, body, created_at, updated_at) VALUES (?, ?, '', 4, 'x', ?, ?)`).run(authorKey(uid), `TEST1${String(i).padStart(2, '0')}`, now, now);
  }
  const more = await fetch(`${base}/reviews`, req('POST', good, d));
  assert.equal(more.status, 429);
  assert.match((await more.json()).error, /reviews today/);
  const id = db.prepare('SELECT id FROM reviews WHERE author = ? LIMIT 1').get(authorKey(uid)).id;
  const other = await signIn('e@terpmail.umd.edu');
  assert.equal((await fetch(`${base}/reviews/${id}`, req('DELETE', null, other))).status, 404, 'not yours');
  assert.equal((await fetch(`${base}/reviews/${id}`, req('DELETE', null, d))).status, 200);
  // Deleting the account deletes its reviews, even though they don't point to it.
  assert.equal((await fetch(`${base}/account`, req('DELETE', null, d))).status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM reviews WHERE author = ?').get(authorKey(uid)).n, 0);
});

test('reviews: anonymous, in the database too', async () => {
  const g = await signIn('jordan.smith@terpmail.umd.edu');
  const uid = db.prepare(`SELECT id FROM users WHERE email = 'jordan.smith@terpmail.umd.edu'`).get().id;
  db.prepare(`UPDATE users SET name = 'Jordan Smith' WHERE id = ?`).run(uid);
  for (const body of ['Clear lectures and fair projects, start early. Hope this helps, Jordan Smith', 'Clear lectures and fair projects, start early. From jordan.smith on Discord, good luck all.']) {
    const r = await fetch(`${base}/reviews`, req('POST', { ...good, body }, g));
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /your own name/);
  }
  // A first name alone, or the professor's name, is fine.
  assert.ok(!R.namesWriter('Jordan from my discussion said the same: Pat Lee explains things well.', { name: 'Jordan Smith', email: 'jordan.smith@terpmail.umd.edu' }));
  const { id } = await (await fetch(`${base}/reviews`, req('POST', good, g))).json();
  // No column ties a review to an account: only the author code, which isn't the account id or email.
  const cols = db.prepare('PRAGMA table_info(reviews)').all().map(c => c.name);
  assert.ok(!cols.includes('user_id') && !cols.includes('email'));
  const row = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  assert.ok(!JSON.stringify(row).includes(uid) && !JSON.stringify(row).includes('jordan'));
  assert.equal(row.author, authorKey(uid));
  assert.notEqual(authorKey(uid), authorKey('someone-else'));
  // Reports store a code too, not the reporter's account.
  const h = await signIn('h@terpmail.umd.edu');
  const hid = db.prepare(`SELECT id FROM users WHERE email = 'h@terpmail.umd.edu'`).get().id;
  await fetch(`${base}/reviews/${id}/report`, req('POST', { reason: 'other' }, h));
  const rep = db.prepare('SELECT reporter FROM review_reports WHERE review_id = ?').all(id).map(x => x.reporter);
  assert.equal(rep.length, 1);
  assert.match(rep[0], /^u:[0-9a-f]{64}$/);
  assert.ok(!rep[0].includes(hid));
  // Public answers say nothing about the writer.
  const pub = await (await fetch(`${base}/reviews?course=CMSC131`)).json();
  const it = pub.items.find(r => r.id === id);
  assert.deepEqual(Object.keys(it).sort(), ['body', 'course', 'date', 'difficulty', 'edited', 'grade', 'id', 'mine', 'professor', 'rating', 'term']);
  assert.match(it.date, /^\d{4}-\d{2}$/, 'month only, not the exact time');
});

test('reviews: requests from another site are blocked', async () => {
  const f = await signIn('f@terpmail.umd.edu');
  const r = await fetch(`${base}/reviews`, req('POST', good, f, { Origin: 'https://evil.example' }));
  assert.equal(r.status, 403);
});
