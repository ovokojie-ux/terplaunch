// P1: pick a dream job. It's saved in the profile (checked like everything else there), a real listing is
// matched to O*NET careers only by the words in its title, and the page and API work.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeProfile, sanitizeDream, mergeProfile, emptyProfile } from '../shared/profile.js';
import { careersForTitle, careersForMajor } from '../server/data/careers.js';

test('dream job: saved in the profile, junk dropped', () => {
  assert.equal(emptyProfile().goals.dream, null);
  assert.equal(sanitizeDream({ code: 'nope', title: 'x' }), null);
  assert.equal(sanitizeDream({ code: '15-1252.00' }), null, 'needs a title');
  const d = sanitizeDream({ code: '15-1252.00', title: 'Software Developers', extra: 1, listing: { id: 'j1', title: 'SWE I', company: 'Acme', skills: ['Python', 'Python', 7, 'x'.repeat(99)] } });
  assert.deepEqual(Object.keys(d).sort(), ['at', 'code', 'listing', 'title']);
  assert.deepEqual(d.listing.skills, ['Python', 'x'.repeat(40)]);
  const p = mergeProfile(sanitizeProfile({ stage: 'umd', goals: { cities: ['baltimore'] } }), { goals: { dream: d } });
  assert.equal(p.goals.dream.code, '15-1252.00');
  assert.deepEqual(p.goals.cities, ['baltimore'], 'other goals kept');
  assert.equal(mergeProfile(p, { goals: { dream: null } }).goals.dream, null, 'can be cleared');
});

test('dream job: a listing title is matched to careers by its words', () => {
  const swe = careersForTitle('Software Engineer II - Backend');
  assert.equal(swe.how, 'title');
  assert.equal(swe.careers[0].title, 'Software Developers');
  assert.equal(swe.careers[0].matched, 'software engineer');
  assert.ok(!/, All Other$/.test(swe.careers[0].title), 'catch-all groups never come first');
  assert.equal(careersForTitle('Registered Nurse - ICU').careers[0].title, 'Registered Nurses');
  assert.equal(careersForTitle('Junior Web Developer').careers[0].title, 'Web Developers');
  assert.equal(careersForTitle('Financial Analyst, Associate').careers[0].code, '13-2051.00');
  const none = careersForTitle('Zzqx Wizard');
  assert.equal(none.how, 'none');
  assert.deepEqual(none.careers, [], 'no match means none, not a guess');
});

test('dream job: a major’s careers come most common first', () => {
  const cs = careersForMajor('computer-science').careers;
  assert.equal(cs[0].title, 'Software Developers');
});

test('dream job: the page and API', async () => {
  const { SECTIONS } = await import('../public/js/features.js');
  const p1 = SECTIONS.plan.groups.flatMap(([, l]) => l).find(f => f.id === 'P1');
  assert.equal(p1.href, '/plan/dream-job');
  assert.equal(p1.now, true);
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/plan/dream-job`)).status, 200);
    for (const f of ['/js/pages/dreamjob.js', '/js/state/dreamJob.js', '/css/planit.css']) assert.equal((await fetch(base + f)).status, 200, f);
    const r = await (await fetch(`${base}/api/careers/for-title?title=${encodeURIComponent('Mechanical Engineer I')}`)).json();
    assert.equal(r.careers[0].title, 'Mechanical Engineers');
    assert.equal((await fetch(`${base}/api/careers/for-title?title=x`)).status, 400);
    assert.equal((await fetch(`${base}/api/careers/15-1252.00`)).status, 200, 'the career route still works');
  } finally { server.close(); }
});
