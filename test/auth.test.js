// Sign-in and sync, end to end over HTTP with an in-memory database.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
process.env.ADMIN_TOKEN = 'test-admin';
process.env.GOOGLE_CLIENT_ID = 'test-client.apps.googleusercontent.com';
process.env.GOOGLE_CLIENT_SECRET = 'test-secret';
process.env.PUBLIC_URL = 'http://localhost:3000';
import test from 'node:test';
import assert from 'node:assert/strict';

const auth = await import('../server/auth.js');
const { createApp } = await import('../server/index.js');
const { getDb } = await import('../server/db.js');

const codes = {};
auth.__setAuthTestHooks({ codeSink: (email, code) => { codes[email] = code; } });

const server = createApp().listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;
test.after(() => server.close());

const json = (method, body, cookie, extra = {}) => ({
  method, redirect: 'manual',
  headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...extra },
  body: body ? JSON.stringify(body) : undefined,
});
const sessionCookie = res => (res.headers.getSetCookie().find(c => c.startsWith('tl_session=')) || '').split(';')[0];
const fakeIdToken = claims => ['e30', Buffer.from(JSON.stringify(claims)).toString('base64url'), 'sig'].join('.');

let cookie;

test('auth: options report Google and console email on a developer machine', async () => {
  const o = await (await fetch(`${base}/auth/options`)).json();
  assert.deepEqual(o, { google: true, email: 'console' });
  const me = await (await fetch(`${base}/account`)).json();
  assert.equal(me.user, null);
});

test('auth: email code signs in, wrong codes are limited', async () => {
  const bad = await fetch(`${base}/auth/email/start`, json('POST', { email: 'not-an-email' }));
  assert.equal(bad.status, 400);

  const start = await (await fetch(`${base}/auth/email/start`, json('POST', { email: '  Testudo@TerpMail.umd.edu ' }))).json();
  assert.equal(start.masked, 't•••@terpmail.umd.edu');
  const code = codes['testudo@terpmail.umd.edu'];
  assert.match(code, /^\d{6}$/);
  const again = await fetch(`${base}/auth/email/start`, json('POST', { email: 'testudo@terpmail.umd.edu' }));
  assert.equal(again.status, 429, 'a second code within 30 seconds is refused');

  const wrong = code === '000000' ? '111111' : '000000';
  const r1 = await fetch(`${base}/auth/email/verify`, json('POST', { email: 'testudo@terpmail.umd.edu', code: wrong }));
  assert.equal(r1.status, 400);
  assert.match((await r1.json()).error, /isn’t right/);
  assert.equal(sessionCookie(r1), '');

  const ok = await fetch(`${base}/auth/email/verify`, json('POST', { email: 'testudo@terpmail.umd.edu', code: code.slice(0, 3) + ' ' + code.slice(3) }));
  assert.equal(ok.status, 200);
  const setCookie = ok.headers.getSetCookie().join('\n');
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  cookie = sessionCookie(ok);
  const body = await ok.json();
  assert.equal(body.user.email, 'testudo@terpmail.umd.edu');
  assert.equal(body.user.method, 'email');

  const reuse = await fetch(`${base}/auth/email/verify`, json('POST', { email: 'testudo@terpmail.umd.edu', code }));
  assert.equal(reuse.status, 400, 'a code works only once');

  const stored = getDb().prepare('SELECT token_hash FROM sessions').all();
  assert.ok(stored.every(s => !cookie.includes(s.token_hash)), 'only a hash of the session token is stored');
  assert.equal(getDb().prepare("SELECT COUNT(*) n FROM outbox WHERE body LIKE ?").get(`%${code}%`).n, 0, 'codes never land in the outbox');
});

test('auth: five wrong tries lock the code', async () => {
  await fetch(`${base}/auth/email/start`, json('POST', { email: 'lock@example.com' }));
  const real = codes['lock@example.com'];
  const wrong = real === '123456' ? '654321' : '123456';
  for (let i = 0; i < 5; i++) await fetch(`${base}/auth/email/verify`, json('POST', { email: 'lock@example.com', code: wrong }));
  const r = await fetch(`${base}/auth/email/verify`, json('POST', { email: 'lock@example.com', code: real }));
  assert.equal(r.status, 429);
});

test('account: sync stores only clean data, and blocks other sites', async () => {
  const future = new Date(Date.now() + 365 * 86400_000).toISOString();
  const put = await fetch(`${base}/account/data`, json('PUT', {
    profile: { stage: 'umd', name: 'Sam', school: { majorIds: ['civil-engineering', 'fake'] }, updatedAt: future, extra: 'x' },
    appearance: { theme: 'chalk', paper: 'lasers', size: 'l' }, appearanceUpdatedAt: '2026-01-01T00:00:00.000Z',
  }, cookie));
  assert.equal(put.status, 200);
  const me = await (await fetch(`${base}/account`, { headers: { Cookie: cookie } })).json();
  assert.equal(me.user.email, 'testudo@terpmail.umd.edu');
  assert.deepEqual(me.data.profile.school.majorIds, ['civil-engineering']);
  assert.equal(me.data.profile.extra, undefined);
  assert.ok(Date.parse(me.data.profileUpdatedAt) <= Date.now(), 'future timestamps are clamped');
  assert.equal(me.data.appearance.theme, 'chalk');
  assert.equal(me.data.appearance.paper, 'grid', 'unknown values fall back to defaults');
  assert.equal(me.data.appearanceUpdatedAt, '2026-01-01T00:00:00.000Z');

  const cross = await fetch(`${base}/account/data`, json('PUT', { profile: { name: 'Mallory' } }, cookie, { Origin: 'https://evil.example' }));
  assert.equal(cross.status, 403);
  const anon = await fetch(`${base}/account/data`, json('PUT', { profile: {} }));
  assert.equal(anon.status, 401);
});

test('auth: Google sign-in checks state and links to the same email', async () => {
  const start = await fetch(`${base}/auth/google/start?return=/plan`, { redirect: 'manual' });
  assert.equal(start.status, 302);
  const loc = new URL(start.headers.get('location'));
  assert.equal(loc.origin + loc.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(loc.searchParams.get('client_id'), 'test-client.apps.googleusercontent.com');
  assert.equal(loc.searchParams.get('redirect_uri'), 'http://localhost:3000/api/auth/google/callback');
  assert.equal(loc.searchParams.get('code_challenge_method'), 'S256');
  const state = loc.searchParams.get('state');
  const oauthCookie = start.headers.getSetCookie().find(c => c.startsWith('tl_oauth=')).split(';')[0];

  const bad = await fetch(`${base}/auth/google/callback?code=abc&state=wrong`, { redirect: 'manual', headers: { Cookie: oauthCookie } });
  assert.equal(bad.headers.get('location'), '/plan?signin_error=expired');

  let sent;
  auth.__setAuthTestHooks({ fetchImpl: async (url, opts) => {
    sent = { url, body: new URLSearchParams(opts.body) };
    return new Response(JSON.stringify({ id_token: fakeIdToken({ iss: 'https://accounts.google.com', aud: 'test-client.apps.googleusercontent.com', sub: 'g-123', email: 'Testudo@terpmail.umd.edu', email_verified: true, given_name: 'Sam', exp: Math.floor(Date.now() / 1000) + 600 }) }), { status: 200 });
  } });
  const ok = await fetch(`${base}/auth/google/callback?code=abc&state=${state}`, { redirect: 'manual', headers: { Cookie: oauthCookie } });
  assert.equal(ok.headers.get('location'), '/plan?signed_in=google');
  assert.equal(sent.url, 'https://oauth2.googleapis.com/token');
  assert.equal(sent.body.get('client_secret'), 'test-secret');
  assert.ok(sent.body.get('code_verifier'));
  const gCookie = sessionCookie(ok);
  const me = await (await fetch(`${base}/account`, { headers: { Cookie: gCookie } })).json();
  assert.equal(me.user.email, 'testudo@terpmail.umd.edu');
  assert.equal(me.user.google, true);
  assert.equal(me.data.profile.name, 'Sam', 'same account as the email sign-in, with its synced data');
  assert.equal(getDb().prepare('SELECT COUNT(*) n FROM users WHERE email = ?').get('testudo@terpmail.umd.edu').n, 1);

  const cancelled = await fetch(`${base}/auth/google/callback?error=access_denied&state=${state}`, { redirect: 'manual' });
  assert.equal(cancelled.headers.get('location'), '/me?signin_error=cancelled');
  const offsite = await fetch(`${base}/auth/google/start?return=//evil.example`, { redirect: 'manual' });
  const ret = JSON.parse(decodeURIComponent(offsite.headers.getSetCookie().find(c => c.startsWith('tl_oauth=')).split(';')[0].slice(9)));
  assert.equal(ret.ret, '/me', 'return paths stay on this site');
});

test('auth: Google ID token checks', () => {
  const good = { iss: 'accounts.google.com', aud: 'cid', sub: '1', email: 'a@b.co', email_verified: true, exp: Math.floor(Date.now() / 1000) + 60 };
  assert.equal(auth.checkGoogleIdToken(fakeIdToken(good), 'cid').sub, '1');
  assert.throws(() => auth.checkGoogleIdToken(fakeIdToken({ ...good, aud: 'other' }), 'cid'), /audience/);
  assert.throws(() => auth.checkGoogleIdToken(fakeIdToken({ ...good, iss: 'https://evil.example' }), 'cid'), /issuer/);
  assert.throws(() => auth.checkGoogleIdToken(fakeIdToken({ ...good, exp: 1 }), 'cid'), /expired/);
  assert.throws(() => auth.checkGoogleIdToken(fakeIdToken({ ...good, email_verified: false }), 'cid'), /verified/);
  assert.throws(() => auth.checkGoogleIdToken('nope', 'cid'), /malformed/);
});

test('auth: sign out ends the session; delete removes the account and its data', async () => {
  const out = await fetch(`${base}/auth/logout`, json('POST', null, cookie));
  assert.equal(out.status, 200);
  assert.equal((await (await fetch(`${base}/account`, { headers: { Cookie: cookie } })).json()).user, null);

  await fetch(`${base}/auth/email/start`, json('POST', { email: 'bye@example.com' }));
  const v = await fetch(`${base}/auth/email/verify`, json('POST', { email: 'bye@example.com', code: codes['bye@example.com'] }));
  const c = sessionCookie(v);
  await fetch(`${base}/account/data`, json('PUT', { profile: { name: 'Bye' } }, c));
  const del = await fetch(`${base}/account`, json('DELETE', null, c));
  assert.equal(del.status, 200);
  assert.equal(getDb().prepare('SELECT COUNT(*) n FROM users WHERE email = ?').get('bye@example.com').n, 0);
  assert.equal(getDb().prepare('SELECT COUNT(*) n FROM user_data ud LEFT JOIN users u ON u.id = ud.user_id WHERE u.id IS NULL').get().n, 0);
  assert.equal((await (await fetch(`${base}/account`, { headers: { Cookie: c } })).json()).user, null);
});
