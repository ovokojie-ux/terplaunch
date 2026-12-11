// "Report an issue" (asked Dec 11): anyone can send one; it waits on the admin page and can be marked done.
// Only what was typed, the page and screen size are kept.
import test from 'node:test';
import assert from 'node:assert/strict';

test('issues: a report is kept for the admin page and can be marked done', async () => {
  process.env.ADMIN_TOKEN ||= 'test-admin-token-123456';
  const { config } = await import('../server/config.js');
  config.adminToken = process.env.ADMIN_TOKEN;
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const post = (p, body, headers = {}) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  try {
    assert.equal((await post('/issues', { what: 'hi' })).status, 400, 'too short');
    assert.equal((await post('/issues', { what: 'The schedule page is blank', email: 'not an email' })).status, 400);
    const ok = await post('/issues', { kind: 'broken', what: 'The schedule page is blank on my phone', page: '/plan/schedule', screen: '390x800', email: '' });
    assert.equal(ok.status, 200);
    await post('/issues', { kind: 'nonsense', what: 'Odd page address', page: 'javascript:alert(1)' });
    const admin = { Authorization: `Bearer ${config.adminToken}` };
    const o = await (await fetch(`${base}/admin/overview`, { headers: admin })).json();
    assert.equal(o.issues.length, 2);
    const [odd, first] = o.issues;
    assert.deepEqual(first.payload, { kind: 'broken', what: 'The schedule page is blank on my phone', page: '/plan/schedule', screen: '390x800' });
    assert.equal(odd.payload.kind, 'other');
    assert.equal(odd.payload.page, null, 'only a page address on this site is kept');
    assert.ok(!o.submissions.some(s => s.kind === 'issue'), 'issues are not event submissions');
    assert.equal((await post(`/admin/submissions/${first.id}`, { action: 'approve' }, admin)).status, 200);
    const after = await (await fetch(`${base}/admin/overview`, { headers: admin })).json();
    assert.equal(after.issues.length, 1, 'marked done');
  } finally { server.close(); }
});
