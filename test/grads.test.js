// Where graduates work (Census ACS): matching UMD majors to Census fields, counting jobs, and the API.
// The rows below are made up for the test (TEST); real numbers come only from `npm run data:grads`.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const G = await import('../scripts/data/grads.js');
const C = await import('../server/data/careers.js');
const { MAJORS } = await import('../shared/umd.js');

test('grads: every UMD major has a Census field and says how close the match is', () => {
  const map = JSON.parse(fs.readFileSync(new URL('../datasets/umd/major-fod.json', import.meta.url))).majors;
  assert.deepEqual(MAJORS.filter(m => !map[m.id]).map(m => m.id), []);
  for (const [id, [code, match, label]] of Object.entries(map)) {
    assert.match(code, /^\d{4}$/, id);
    assert.ok(['same', 'broader', 'closest'].includes(match), id);
    assert.ok(label, id);
  }
  assert.deepEqual(map.english, ['3301', 'same', 'English Language And Literature']);
});

test('grads: counts only working 25 to 64 year olds, by weight, and drops small groups', () => {
  assert.equal(G.occTitle('CMM-Software Developers'), 'Software Developers');
  const head = ['PWGTP', 'OCCP', 'AGEP', 'ESR', 'SCHL', 'FOD1P'];
  const row = (w, occ, age, esr, schl) => [String(w), occ, String(age), esr, schl, '3301'];
  const rows = [head];
  for (let i = 0; i < 200; i++) rows.push(row(10, '2850', 30, '1', '21')); // TEST: writers
  for (let i = 0; i < 100; i++) rows.push(row(20, '2310', 40, '1', '22')); // TEST: teachers, with a master's
  for (let i = 0; i < 10; i++) rows.push(row(10, '4720', 30, '1', '21')); // TEST: too few to show
  rows.push(row(999, '2850', 70, '1', '21'), row(999, '2850', 30, '3', '21'), row(999, '0009', 30, '6', '21')); // too old, unemployed, no job
  const t = G.tally(rows, { 2850: 'ENT-Writers And Authors', 2310: 'EDU-Elementary And Middle School Teachers' });
  assert.equal(t.sample, 310);
  assert.equal(t.people, 2000 + 2000 + 100);
  assert.deepEqual(t.jobs.map(j => [j.title, j.share]), [['Writers And Authors', 48.8], ['Elementary And Middle School Teachers', 48.8]]);
  assert.equal(t.gradDegree, 48.8);
  assert.equal(G.tally([head, ...rows.slice(1, 50)]).tooSmall, true, 'under 300 people: not shown');
  assert.throws(() => G.tally([['PWGTP', 'OCCP']]), /Unexpected columns/);
});

test('grads: a major’s careers include where its grads work, and nothing when there’s no data', () => {
  C.loadGrads({ about: { source: 'TEST' }, fields: { 3301: { label: 'English Language And Literature', people: 1, sample: 400, gradDegree: 40, jobs: [{ occ: '2850', title: 'Writers And Authors', share: 5, sample: 50 }] } } });
  try {
    const w = C.careersForMajor('english').whereGradsWork;
    assert.deepEqual([w.censusField, w.match, w.jobs[0].title], ['English Language And Literature', 'same', 'Writers And Authors']);
    assert.equal(C.careersForMajor('history').whereGradsWork, null, 'no data for that field: null');
    C.loadGrads(null);
    assert.equal(C.careersForMajor('english').whereGradsWork, null);
  } finally { C.loadGrads(); }
});
