// Security hardening (asked Dec 11): browser protections, changes only from the site's own pages, a lockout for
// guessing the admin password, plain error messages, and no fixed secret in the code.
import test from 'node:test';
import assert from 'node:assert/strict';

async function start() {
  process.env.ADMIN_TOKEN ||= 'test-admin-token-123456';
  const { config } = await import('../server/config.js');
  config.adminToken = process.env.ADMIN_TOKEN;
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  return { server, config, base: `http://127.0.0.1:${server.address().port}` };
}

test('security: every answer carries the browser protections', async () => {
  const { server, base } = await start();
  try {
    for (const p of ['/', '/api/auth/options', '/nope.js']) {
      const h = (await fetch(base + p)).headers;
      assert.match(h.get('content-security-policy'), /script-src 'self'/, p);
      assert.match(h.get('content-security-policy'), /object-src 'none'/, p);
      assert.match(h.get('content-security-policy'), /frame-ancestors 'none'/, p);
      assert.equal(h.get('x-content-type-options'), 'nosniff');
      assert.equal(h.get('x-frame-options'), 'DENY');
      assert.equal(h.get('cross-origin-opener-policy'), 'same-origin');
      assert.equal(h.get('x-powered-by'), null, 'doesn’t say what the server runs');
    }
    // Account answers are never stored by the browser or a proxy.
    assert.equal((await fetch(base + '/api/auth/options')).headers.get('cache-control'), 'no-store');
    const txt = await (await fetch(base + '/.well-known/security.txt')).text();
    assert.match(txt, /^Contact: http.*\/about$/m);
    assert.match(txt, /^Expires: \d{4}-\d\d-\d\dT/m);
  } finally { server.close(); }
});

test('security: a change sent from another site is blocked; the site’s own requests go through', async () => {
  const { server, base } = await start();
  const report = { kind: 'broken', what: 'The schedule page is blank on my phone' };
  const post = headers => fetch(base + '/api/issues', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(report) });
  try {
    assert.equal((await post({ Origin: 'https://evil.example' })).status, 403);
    assert.equal((await post({ 'Sec-Fetch-Site': 'cross-site' })).status, 403);
    assert.equal((await post({ 'Sec-Fetch-Site': 'same-site' })).status, 403, 'a neighbouring subdomain is another site too');
    // A plain HTML form (not JSON) can't post at all.
    const form = await fetch(base + '/api/issues', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'kind=broken&what=hello+there+friend' });
    assert.equal(form.status, 415);
    const own = await post({ Origin: base, 'Sec-Fetch-Site': 'same-origin' });
    assert.equal(own.status, 200);
    // Reading is fine from anywhere (search engines, links).
    assert.equal((await fetch(base + '/api/auth/options', { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 200);
  } finally { server.close(); }
});

test('security: broken requests get a short message, never a stack trace', async () => {
  const { server, base } = await start();
  try {
    const bad = await fetch(base + '/api/issues', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"what": oops' });
    assert.equal(bad.status, 400);
    const text = await bad.text();
    assert.deepEqual(JSON.parse(text), { error: 'That request wasn’t valid JSON.' });
    assert.doesNotMatch(text, /at \w+ \(|node_modules|SyntaxError/);
    const big = await fetch(base + '/api/issues', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ what: 'x'.repeat(400_000) }) });
    assert.equal(big.status, 413);
  } finally { server.close(); }
});

test('security: guessing the admin password locks that address out for a while', async () => {
  const { adminLocked, adminFailed } = await import('../server/security.js');
  const ip = '203.0.113.9', t0 = Date.now();
  for (let i = 0; i < 7; i++) adminFailed(ip, t0);
  assert.equal(adminLocked(ip, t0), false);
  adminFailed(ip, t0);
  assert.equal(adminLocked(ip, t0), true, 'eight wrong tries');
  assert.equal(adminLocked(ip, t0 + 16 * 60_000), false, 'free again after 15 minutes');

  const { server, base, config } = await start();
  const get = tok => fetch(base + '/api/admin/overview', { headers: { Authorization: `Bearer ${tok}` } });
  try {
    assert.equal((await get(config.adminToken)).status, 200);
    for (let i = 0; i < 8; i++) assert.equal((await get('wrong-' + i)).status, 401);
    assert.equal((await get(config.adminToken)).status, 429, 'locked, even with the right token');
  } finally { server.close(); }
});

test('security: email codes are hashed with a random secret kept in the database, not one written in the code', async () => {
  const { appSecret } = await import('../server/security.js');
  const a = appSecret('login-codes');
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.equal(appSecret('login-codes'), a, 'the same one every time');
  assert.notEqual(appSecret('contact-codes'), a);
  const fs = await import('node:fs');
  for (const f of ['server/auth.js', 'server/notify/reminders.js']) assert.doesNotMatch(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /terplaunch-dev-secret/);
});
