// E7: your first year. Every program links its source on a UMD site, fields are real, and the page loads.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_YEAR_PROGRAMS, ONLY_ONE, HOUSING_NOTE, PROGRAMS_CHECKED } from '../shared/data/first-year-programs.js';
import { FIELDS } from '../shared/data/fields.js';

const FIELD_IDS = new Set(FIELDS.map(f => f.id));
const umd = url => /^https:\/\/([a-z0-9-]+\.)*umd\.edu\//.test(url);

test('first year: every program says how to get in and links UMD’s own page', () => {
  assert.match(PROGRAMS_CHECKED, /^\d{4}-\d{2}-\d{2}$/);
  const ids = new Set();
  for (const p of FIRST_YEAR_PROGRAMS) {
    assert.ok(!ids.has(p.id), p.id); ids.add(p.id);
    assert.ok(p.name && p.kind && p.what, p.id);
    assert.ok(p.how.length >= 1, `${p.id} says how to get in`);
    assert.ok(p.sources.length && p.sources.every(s => umd(s.url)), `${p.id} cites a umd.edu page`);
    for (const f of p.fits) assert.ok(FIELD_IDS.has(f), `${p.id}: ${f}`);
    for (const part of p.parts || []) { assert.ok(umd(part.url), part.id); part.fits.forEach(f => assert.ok(FIELD_IDS.has(f), `${part.id}: ${f}`)); }
  }
  for (const id of ['honors', 'scholars', 'fire']) assert.ok(ids.has(id), id);
  assert.ok(FIRST_YEAR_PROGRAMS.find(p => p.id === 'honors').parts.some(x => x.id === 'gemstone'));
  assert.ok(umd(ONLY_ONE.source) && umd(HOUSING_NOTE.source));
});

test('first year: the page is in the menu and loads', async () => {
  const { SECTIONS } = await import('../public/js/features.js');
  const e7 = SECTIONS.find.groups.flatMap(([, l]) => l).find(f => f.id === 'E7');
  assert.equal(e7.href, '/find/first-year');
  assert.equal(e7.now, true);
  // Round 1 is done: every Find it core tool works now.
  assert.ok(SECTIONS.find.groups[0][1].every(f => f.now), 'all of Find it’s core tools are ready');
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/find/first-year`)).status, 200);
    for (const f of ['/js/pages/firstyear.js', '/shared/data/first-year-programs.js']) assert.equal((await fetch(base + f)).status, 200, f);
    const plan = await (await fetch(`${base}/api/plans/build`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ major: 'computer-science', prior: ['MATH140'], priorCredits: 0 }) })).json();
    assert.ok(plan.terms[0].items.some(i => /MATH140 is covered/.test(i.freed || '')), 'AP credit frees the first-semester math slot');
  } finally { server.close(); }
});
