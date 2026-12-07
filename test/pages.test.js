// 0.8: the jobs board, tracker, resume check, campus calendar and clubs live in the new design.
// Every page in the menus has a route, nothing links to the old pages, and old bookmarks still land.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { SECTIONS } = await import('../public/js/features.js');
const { createApp } = await import('../server/index.js');
const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('pages: every ready tool in the menus has a route in the new design', () => {
  const main = read('public/js/main.js');
  const routes = [...main.matchAll(/re: \/(.+?)\/,/g)].map(m => new RegExp(m[1]));
  const hrefs = Object.values(SECTIONS).flatMap(s => s.groups.flatMap(([, list]) => list)).filter(f => f.now).map(f => f.href);
  for (const p of ['/launch/jobs', '/launch/tracker', '/plan/resume', '/plan/calendar', '/plan/clubs']) assert.ok(hrefs.includes(p), `${p} is in a menu`);
  for (const h of hrefs) assert.ok(routes.some(r => r.test(h)), `${h} has a route`);
  assert.ok(routes.some(r => r.test('/launch/jobs/greenhouse-123')), 'a single job has a route');
});

test('pages: nothing links to the old design any more', () => {
  const files = ['public/js/features.js', 'public/js/pages/home.js', 'public/js/pages/tools.js', 'public/js/ui/menus.js', 'server/notify/reminders.js'];
  for (const f of files) assert.doesNotMatch(read(f), /classic\.html/, f);
  for (const old of ['app.js', 'jobs.js', 'resume.js', 'events.js', 'profile.js']) assert.ok(!fs.existsSync(new URL(`../public/js/${old}`, import.meta.url)), `public/js/${old} is gone`);
  // Old bookmarks: classic.html#/jobs and friends redirect to the new pages.
  const redirect = read('public/js/classic-redirect.js');
  for (const [from, to] of [['/jobs', '/launch/jobs'], ['/tracker', '/launch/tracker'], ['/resume', '/plan/resume'], ['/events', '/plan/calendar'], ['/resources', '/plan/clubs']]) assert.match(redirect, new RegExp(`'${from}': '${to}'`));
  assert.match(read('public/classic.html'), /classic-redirect\.js/);
});

test('pages: the new addresses load the site', async () => {
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const p of ['/launch/jobs', '/launch/jobs/some-job-id', '/launch/tracker', '/plan/resume', '/plan/calendar', '/plan/clubs']) {
      const res = await fetch(base + p);
      assert.equal(res.status, 200, p);
      assert.match(await res.text(), /css\/launch\.css/, `${p} serves the new design`);
    }
  } finally { server.close(); }
});

test('pages: the newest pages load, and scripts, styles and API answers are sent compressed', async () => {
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const p of ['/launch/plan', '/launch/offers', '/launch/check-in', '/launch/kit', '/me/reminders']) assert.equal((await fetch(base + p)).status, 200, p);
    // fetch() unzips for us, so ask with node:http to see the raw header.
    const http = await import('node:http');
    const enc = p => new Promise((ok, bad) => http.get(base + p, { headers: { 'Accept-Encoding': 'gzip' } }, r => { r.resume(); ok(r.headers['content-encoding']); }).on('error', bad));
    for (const p of ['/js/main.js', '/css/launch.css', '/shared/offers.js', '/launch/plan']) assert.equal(await enc(p), 'gzip', p);
  } finally { server.close(); }
});

test('pages: after an update, browsers never mix new pages with old shared files', async () => {
  // Shared code was cached for an hour, so an updated page could import an old /shared file that lacked a
  // new export, and the whole site stopped starting (blank home, dead buttons, stuck loading screen).
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const p of ['/shared/transfer.js', '/js/main.js', '/js/boot-guard.js']) {
      const res = await fetch(base + p);
      assert.equal(res.status, 200, p);
      assert.match(res.headers.get('cache-control'), /max-age=0\b/, `${p} is checked on every load`);
    }
  } finally { server.close(); }
  // The safety net loads before the site's code, and main.js tells it the site started.
  const html = read('public/index.html');
  assert.ok(html.indexOf('/js/boot-guard.js') > 0 && html.indexOf('/js/boot-guard.js') < html.indexOf('/js/main.js'));
  assert.match(read('public/js/main.js'), /window\.tlBooted\?\.\(\)/);
});
