// D6 (asked Dec 6): popular tools aren't hidden behind Find it / Plan it / Launch. Each tool is listed once,
// the header's tabs are real tools, the All tools page loads, and home no longer forces a stage first.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SECTIONS, TOOL_GROUPS, HEADER_TABS, POPULAR, TOOL_BY_ID, toolGroups, toolForPath } from '../public/js/features.js';

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('tools: every tool is in exactly one group, and listed once', () => {
  const all = Object.values(SECTIONS).flatMap(s => s.groups.flatMap(([, l]) => l));
  const ids = all.map(f => f.id);
  assert.equal(new Set(ids).size, ids.length, 'no tool twice');
  assert.equal(all.filter(f => f.title === 'Resume check').length, 1, 'resume check is listed once');
  const grouped = TOOL_GROUPS.flatMap(g => g.ids);
  assert.deepEqual([...grouped].sort(), [...ids].sort(), 'every tool is in a group');
  assert.equal(new Set(grouped).size, grouped.length);
});

test('tools: header tabs and popular tools are ready tools', () => {
  for (const t of [...HEADER_TABS.map(x => x.id), ...POPULAR]) assert.ok(TOOL_BY_ID[t]?.now && TOOL_BY_ID[t].href, t);
  assert.deepEqual(HEADER_TABS.map(t => t.label), ['Jobs', 'Schedule', 'Four-year plan', 'Majors', 'Events']);
  assert.ok(toolGroups().every(g => g.ready.length + g.soon.length === g.ids.length));
  assert.equal(toolForPath('/launch/jobs/abc').id, 'jobs');
  assert.equal(toolForPath('/plan/schedule').id, 'P11');
  assert.equal(toolForPath('/'), null);
});

test('tools: the menus, home and start page no longer depend on sections', () => {
  assert.doesNotMatch(read('public/js/ui/menus.js'), /SECTIONS|Find it|Plan it/);
  const home = read('public/js/pages/home.js');
  assert.doesNotMatch(home, /navigate\('\/start'/, 'home shows the tools even before you say where you are');
  assert.match(home, /popularCards\(\)/);
  assert.doesNotMatch(read('public/js/pages/start.js'), /navigate\(`\/\$\{section\}`\)/);
});

test('tools: /tools and the old section addresses load', async () => {
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const p of ['/tools', '/find', '/plan', '/launch', '/about']) assert.equal((await fetch(base + p)).status, 200, p);
    assert.equal((await fetch(`${base}/js/pages/tools.js`)).status, 200);
    assert.equal((await fetch(`${base}/js/pages/section.js`)).status, 404, 'the old section page is gone');
  } finally { server.close(); }
});
