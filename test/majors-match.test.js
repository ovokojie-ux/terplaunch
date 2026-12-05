// E3: majors that fit you. Rankings follow the answers, reasons are real, pay only counts when asked,
// and AP credit only counts toward courses a major's requirements actually name.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import { matchMajors, majorPlaces } from '../shared/majorMatch.js';
import { SUBJECT_INTERESTS, VALUE_INTERESTS, SUBJECTS, VALUES } from '../shared/data/about-you.js';
import { INTERESTS, MAJORS } from '../shared/umd.js';
import { majorFacts } from '../server/data/careers.js';

const techie = { game: { 'app-bridge': 'a', 'robot-stars': 'a', 'hackers-community': 'a', 'puzzle-deal': 'a' }, subjects: ['math', 'computer-science'] };

test('majors: answer → interest links use UMD’s own tags', () => {
  for (const s of SUBJECTS) assert.ok(SUBJECT_INTERESTS[s.id]?.length, `${s.id} has interests`);
  for (const [id, tags] of [...Object.entries(SUBJECT_INTERESTS), ...Object.entries(VALUE_INTERESTS)]) for (const t of tags) assert.ok(INTERESTS.includes(t), `${id}: ${t}`);
  for (const v of VALUES.filter(x => !['pay', 'stable', 'flexible'].includes(x.id))) assert.ok(VALUE_INTERESTS[v.id], v.id);
  assert.ok(MAJORS.filter(m => !majorPlaces(m.id).length).length === 0, 'every major is on the fields map');
});

test('majors: the ranking follows the answers, with reasons', () => {
  assert.deepEqual(matchMajors({}), []);
  const r = matchMajors(techie);
  const cs = r.find(m => m.id === 'computer-science');
  assert.ok(r.slice(0, 3).includes(cs), 'Computer Science is near the top');
  assert.equal(cs.lep, true, 'Limited Enrollment is flagged');
  assert.equal(r[0].score, cs.score, 'ties share the top score');
  assert.ok(r.slice(0, 6).every(m => m.places.some(p => p.field === 'computing')));
  assert.match(cs.reasons[0], /Computing and Data/);
  assert.ok(cs.reasons.some(x => /UMD lists it under/.test(x)));
  for (const m of r) assert.ok(m.score > 0 && m.score <= 1 && ['strong', 'good', 'some'].includes(m.level));

  const helper = matchMajors({ game: { 'court-patient': 'b', 'teach-listen': 'b', 'people-cultures': 'a' }, subjects: ['psychology', 'biology'], values: ['helping'] });
  assert.ok(['health', 'mind-development'].includes(helper[0].places[0].field), helper[0].name);
});

test('majors: pay counts only when you ask for it, from real Scorecard numbers', () => {
  const facts = majorFacts();
  assert.ok(Object.keys(facts).length > 40);
  for (const f of Object.values(facts)) assert.ok(f.earnings1yr > 10000 && f.earnings1yr < 300000);
  const without = matchMajors(techie, facts);
  assert.ok(!without.some(m => m.reasons.some(x => /College Scorecard/.test(x))), 'no pay reasons unless pay was picked');
  const withPay = matchMajors({ ...techie, values: ['pay'] }, facts);
  const cs = withPay.find(m => m.id === 'computer-science');
  assert.ok(cs.reasons.some(x => x.includes(`$${facts['computer-science'].earnings1yr.toLocaleString('en-US')}`)));
});

test('majors: AP credit only counts toward courses the major requires', () => {
  const exams = [{ kind: 'ap', exam: 'ap:computer-science-a', score: 5 }];
  const cs = matchMajors({ ...techie, exams }).find(m => m.id === 'computer-science');
  assert.ok(cs.reasons.some(x => /CMSC131/.test(x)), 'AP CS A counts for CMSC131 in Computer Science');
  const noScore = matchMajors({ ...techie, exams: [{ kind: 'ap', exam: 'ap:computer-science-a' }] }).find(m => m.id === 'computer-science');
  assert.ok(!noScore.reasons.some(x => /AP\/IB scores/.test(x)), 'no score, no credit claim');
  const info = matchMajors({ ...techie, exams }).find(m => m.id === 'information-science');
  assert.ok(!info.reasons.some(x => /AP\/IB scores/.test(x)), 'no requirement data for this major, so no claim');
});

test('majors: the page is in the menu and loads', async () => {
  const { SECTIONS } = await import('../public/js/features.js');
  const e3 = SECTIONS.find.groups.flatMap(([, l]) => l).find(f => f.id === 'E3');
  assert.equal(e3.href, '/find/majors');
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/find/majors`)).status, 200);
    const facts = await (await fetch(`${base}/api/majors/facts`)).json();
    assert.ok(facts['computer-science'].earnings1yr > 0);
    for (const f of ['/shared/majorMatch.js', '/js/pages/majors.js', '/js/ui/careerPanels.js']) assert.equal((await fetch(base + f)).status, 200, f);
  } finally { server.close(); }
});
