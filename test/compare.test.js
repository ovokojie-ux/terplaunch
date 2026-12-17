// E4: compare majors. Math load and sample classes come only from requirement data; other majors say so.
// Overlap is per pair, and "classes that count for both" only appears when both majors have the data.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import { requirementFacts, compareMajors } from '../server/data/compare.js';
import { REQUIREMENTS } from '../shared/data/requirements/index.js';

test('compare: math load and sample classes come from the requirements', () => {
  const cs = requirementFacts('computer-science');
  assert.equal(cs.mathLoad, 'heavy');
  assert.deepEqual(cs.math.slice(0, 2).map(x => x.text), ['MATH140', 'MATH141']);
  assert.equal(cs.math[0].title, 'Calculus I');
  assert.ok(cs.sample.some(s => s.code === 'CMSC131' && s.title));
  assert.ok(!cs.sample.some(s => /^(MATH|STAT)/.test(s.code)), 'math is listed under math, not samples');
  assert.equal(cs.gateway.by, 45);
  assert.equal(requirementFacts('finance').mathLoad, 'light');
  assert.equal(requirementFacts('biological-sciences').mathLoad, 'medium');
  assert.equal(requirementFacts('individual-studies-program'), null, 'no requirement data, no claims');
  for (const id of Object.keys(REQUIREMENTS)) { const r = requirementFacts(id); assert.ok(r.sample.length >= 1, id); assert.ok(r.source?.url, id); } // Philosophy names only ARHU158; the rest is choices
});

test('compare: majors side by side, with overlap per pair', () => {
  assert.equal(compareMajors(['computer-science']), null);
  assert.equal(compareMajors(['computer-science', 'not-a-major']), null);
  const c = compareMajors(['computer-science', 'social-data-science', 'mechanical-engineering', 'finance']);
  assert.equal(c.majors.length, 3, 'three at most');
  assert.equal(c.pairs.length, 3);
  const [csInfo, csMe, infoMe] = c.pairs;
  assert.deepEqual(csInfo.fields, ['Computing and Data']);
  assert.deepEqual(csInfo.courses, [], 'both have requirement data and share no required class');
  assert.equal(csInfo.careers[0].title, 'Software Developers', 'most common job first');
  assert.deepEqual(csMe.courses.map(x => x.code), ['MATH140', 'MATH141']);
  assert.deepEqual(infoMe.courses, []);
  assert.ok(c.majors[1].requirements);
  // A major with no requirement data (Individual Studies: students design their own) makes no shared-class claim.
  const isp = compareMajors(['computer-science', 'individual-studies-program']);
  assert.equal(isp.pairs[0].courses, null);
  assert.equal(isp.majors[1].requirements, null);
  assert.ok(c.majors[0].earnings.oneYear > 0);
  assert.ok(c.majors[0].careers.length <= 5 && c.majors[0].careerCount >= c.majors[0].careers.length);
  assert.ok(!c.majors[0].careers.some(x => /, All Other$/.test(x.title)), 'catch-all groups go last');
  assert.equal('_careers' in c.majors[0], false);
});

test('compare: the page and API', async () => {
  const { SECTIONS } = await import('../public/js/features.js');
  assert.equal(SECTIONS.find.groups.flatMap(([, l]) => l).find(f => f.id === 'E4').href, '/find/compare');
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/find/compare`)).status, 200);
    const ok = await (await fetch(`${base}/api/majors/compare?ids=psychology,biological-sciences`)).json();
    assert.equal(ok.majors.length, 2);
    assert.ok(ok.pairs[0].courses.some(x => x.code === 'BSCI170'));
    assert.equal((await fetch(`${base}/api/majors/compare?ids=psychology`)).status, 400);
  } finally { server.close(); }
});
