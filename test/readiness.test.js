// P2: How ready am I? The score is the share of a dream job's skills you have, weighted by how often real
// listings (and the listing you picked, and O*NET) ask for each. Skills only; professional skills are left out.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import { targetSkills, readiness, whyText, MAX_SKILLS } from '../shared/readiness.js';

const demand = {
  listings: 4,
  skills: [
    { name: 'Python', category: 'lang', listings: 4, required: 4, onet: true },
    { name: 'SQL', category: 'data', listings: 2, required: 0, onet: false },
    { name: 'Docker', category: 'tool', listings: 0, required: 0, onet: true },
    { name: 'Communication', category: 'soft', listings: 4, required: 4, onet: false },
  ],
};

test('readiness: skills are ranked by how much employers ask for them', () => {
  const t = targetSkills({ demand });
  assert.deepEqual(t.map(x => x.name), ['Python', 'SQL', 'Docker'], 'soft skills are left out');
  assert.equal(t[0].weight, 3 + 1 + 1, 'every listing + required in all + O*NET');
  assert.equal(t[1].weight, 1.5);
  assert.equal(t[2].weight, 1);
  const withListing = targetSkills({ demand, listing: { skills: ['Docker', 'Excel'] } });
  assert.equal(withListing.find(x => x.name === 'Docker').weight, 3.5, 'the listing you picked counts extra');
  assert.ok(withListing.find(x => x.name === 'Excel').inListing);
  const many = { listings: 1, skills: Array.from({ length: 40 }, (_, i) => ({ name: `S${i}`, category: 'tool', listings: 1, required: 0, onet: false })) };
  assert.equal(targetSkills({ demand: many }).length, MAX_SKILLS);
  assert.deepEqual(targetSkills({ demand: { listings: 0, skills: [] } }), [], 'nothing to measure means nothing, not a guess');
});

test('readiness: the score counts your resume and the boxes you tick', () => {
  const t = targetSkills({ demand });
  const none = readiness(t);
  assert.equal(none.score, 0);
  assert.equal(none.level.name, 'Getting started');
  const r = readiness(t, { resume: ['python'], mine: ['Docker'] });
  assert.equal(r.score, Math.round((100 * 6) / 7.5));
  assert.equal(r.level.name, 'Ready to apply');
  assert.equal(r.rows.find(x => x.name === 'Python').from, 'resume');
  assert.equal(r.rows.find(x => x.name === 'Docker').from, 'you');
  assert.deepEqual(r.missing.map(x => x.name), ['SQL']);
  assert.equal(readiness(t, { resume: ['SQL'] }).level.name, 'Getting started');
  assert.equal(readiness([], {}).score, null);
  assert.equal(whyText(t[0], 4), 'asked in 4 of 4 listings (required in 4) · an in-demand tool (O*NET)');
});

test('readiness: the page and API', async () => {
  const { SECTIONS } = await import('../public/js/features.js');
  const p2 = SECTIONS.plan.groups.flatMap(([, l]) => l).find(f => f.id === 'P2');
  assert.equal(p2.href, '/plan/readiness');
  assert.equal(p2.now, true);
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/plan/readiness`)).status, 200);
    for (const f of ['/js/pages/readiness.js', '/shared/readiness.js']) assert.equal((await fetch(base + f)).status, 200, f);
    const res = await fetch(`${base}/api/careers/15-1252.00/skills`);
    assert.equal(res.status, 200);
    const d = await res.json();
    assert.equal(d.title, 'Software Developers');
    assert.equal(typeof d.listings, 'number');
    assert.ok(d.skills.some(s => s.onet), 'O*NET in-demand tools are included');
    assert.ok(d.skills.every(s => s.category !== 'soft' || s.listings), 'soft skills only when a listing asks');
    assert.ok(d.onet.url.startsWith('https://'));
    assert.equal((await fetch(`${base}/api/careers/nope/skills`)).status, 400);
    assert.equal((await fetch(`${base}/api/careers/99-9999.99/skills`)).status, 404);
  } finally { server.close(); }
});
