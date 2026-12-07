// What search engines see: robots.txt and the sitemap.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';

const { createApp } = await import('../server/index.js');
const server = createApp().listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

test('robots.txt keeps personal pages and the API out of search, and points to the sitemap', async () => {
  const r = await fetch(`${base}/robots.txt`);
  assert.equal(r.status, 200);
  const text = await r.text();
  for (const line of ['Disallow: /api/', 'Disallow: /me', 'Disallow: /admin.html']) assert.ok(text.includes(line), line);
  assert.match(text, /Sitemap: https?:\/\/\S+\/sitemap\.xml/);
});

test('the sitemap lists public pages that exist, and no personal ones', async () => {
  const r = await fetch(`${base}/sitemap.xml`);
  assert.equal(r.status, 200);
  const urls = [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
  for (const p of ['/', '/ask', '/plan/four-year', '/launch/jobs', '/find/majors']) assert.ok(urls.includes(p), p);
  assert.ok(urls.some(p => p.startsWith('/find/fields/')));
  assert.ok(!urls.some(p => p.startsWith('/me')));
  assert.equal(new Set(urls).size, urls.length);
  for (const p of urls.slice(0, 40)) assert.equal((await fetch(base + p)).status, 200, p);
});
