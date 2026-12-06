// P10 This week: one checklist from UMD's dates, saved jobs, campus events and next steps. Every item says
// where it came from; nothing is made up.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWeek, whenText } from '../shared/week.js';

const today = '2026-12-06';
const dates = [
  { term: '202701', label: 'Spring 2027', name: 'Early registration', from: '2026-11-02', to: '2026-12-10', source: 'https://registrar.umd.edu/x' },
  { term: '202701', label: 'Spring 2027', name: 'General registration', from: '2026-12-11', to: '2027-01-26', source: 'https://registrar.umd.edu/x' },
  { term: '202608', label: 'Fall 2026', name: 'Last day of classes', from: '2026-12-11', to: '2026-12-11' },
  { term: '202608', label: 'Fall 2026', name: 'Final exams', from: '2026-12-14', to: '2026-12-21' },
  { term: '202608', label: 'Fall 2026', name: 'Last day to apply for May graduation', from: '2026-12-09', to: '2026-12-09' },
  { term: '202608', label: 'Fall 2026', name: 'Grades due', from: '2026-12-23', to: '2026-12-23' },
];

test('this week: UMD dates only for UMD students, registration as one to-do, graduation only for seniors', () => {
  const w = buildWeek({ today, stage: 'umd', year: 1, grad: 'May 2030', dates });
  const ids = w.week.map(i => i.id);
  assert.equal(ids.filter(id => id.startsWith('umd:register')).length, 1, 'early and general registration merged');
  const reg = w.week.find(i => i.id === 'umd:register:202701');
  assert.equal(reg.when, '2026-12-10');
  assert.match(reg.why, /Early registration runs until Dec 10\. General registration runs Dec 11 to Jan 26\./);
  assert.ok(w.week.some(i => i.title === 'Last day of classes'));
  assert.ok(w.soon.some(i => i.title.startsWith('Final exams')), 'after 7 days → coming up');
  assert.ok(!w.week.concat(w.soon).some(i => /graduation|Grades due/.test(i.title)), 'not for a freshman; grade deadlines are for faculty');
  assert.ok(buildWeek({ today, stage: 'umd', year: 4, grad: 'May 2027', dates }).week.some(i => /graduation/.test(i.title)));
  assert.equal(buildWeek({ today, stage: 'hs', dates }).week.filter(i => i.id.startsWith('umd:')).length, 0);
  assert.ok(w.week.some(i => i.id === 'step:schedule-202701'), 'registration open and no schedule yet');
  assert.ok(!buildWeek({ today, stage: 'umd', year: 1, grad: 'May 2030', dates, scheduleTerms: ['202701'] }).week.some(i => i.id === 'step:schedule-202701'));
});

test('this week: saved jobs, follow-ups, interviews, events and your own to-dos', () => {
  const tracker = {
    a: { id: 'a', title: 'Intern A', company: 'Co A', deadline: '2026-12-09', stage: 'saved' },
    b: { id: 'b', title: 'Intern B', company: 'Co B', deadline: '2026-12-20', stage: 'saved' },
    c: { id: 'c', title: 'Intern C', company: 'Co C', stage: 'saved' },
    d: { id: 'd', title: 'Job D', company: 'Co D', deadline: '2027-03-01', stage: 'saved' },
    e: { id: 'e', title: 'Job E', company: 'Co E', stage: 'applied', updatedAt: '2026-11-15T10:00:00Z' },
    f: { id: 'f', title: 'Job F', company: 'Co F', stage: 'applied', updatedAt: '2026-12-01T10:00:00Z' },
    g: { id: 'g', title: 'Job G', company: 'Co G', stage: 'interviewing' },
  };
  const events = [
    { id: 1, name: 'Career fair', tags: ['career'], startsAt: '2026-12-08T15:00:00Z' },
    { id: 2, name: 'Movie night', tags: ['social'], startsAt: '2026-12-08T23:00:00Z' },
    { id: 3, name: 'Software networking night', tags: ['networking'], startsAt: '2026-12-09T23:00:00Z' },
    { id: 4, name: 'Hackathon', tags: ['hackathon'], startsAt: '2026-12-30T15:00:00Z' },
  ];
  const w = buildWeek({ today, tracker, events, words: ['Software'], mine: [{ id: 'mine:1', text: 'Call home', due: '2026-12-07' }, { id: 'mine:2', text: 'Read a book', due: null }] });
  const t = w.week.map(i => i.title);
  assert.ok(t.includes('Apply: Intern A'));
  assert.ok(w.soon.some(i => i.title === 'Apply: Intern B'), 'deadline in 14 days → coming up');
  assert.ok(t.includes('Apply to the 2 jobs you saved'), 'no date or far away: one grouped item');
  assert.ok(t.includes('Follow up: Job E') && !t.includes('Follow up: Job F'), 'follow up after 14 days');
  assert.ok(t.includes('Get ready for your Co G interview'));
  assert.deepEqual(w.week.filter(i => i.kind === 'event').map(i => i.title), ['Go: Career fair', 'Go: Software networking night'], 'useful events in the next 7 days only, by date');
  assert.ok(t.includes('Call home') && t.includes('Read a book'));
  assert.equal(w.week[0].title, 'Call home', 'dated items first, soonest first');
  for (const i of [...w.week, ...w.soon]) assert.ok(i.source, `${i.title} says where it came from`);
});

test('this week: next steps fit where you are, at most four', () => {
  const none = buildWeek({ today, stage: 'umd' }).week.filter(i => i.kind === 'step').map(i => i.id);
  assert.deepEqual(none, ['step:grad-date', 'step:dream-job', 'step:four-year']);
  assert.deepEqual(buildWeek({ today, stage: 'hs' }).week.filter(i => i.kind === 'step').map(i => i.id), [], 'high school: no dream job nudge yet');
  const dream = { code: '15-1252.00', title: 'Software Developers' };
  const s = buildWeek({ today, stage: 'umd', year: 1, grad: 'May 2030', dream, resume: { score: 55, at: '2026-12-01T00:00:00Z' }, topMissing: { skill: 'SQL', classes: 3 }, openToFirstYears: 2, hasFourYear: true }).week.filter(i => i.kind === 'step');
  assert.ok(s.length <= 4);
  assert.deepEqual(s.map(i => i.title), ['Fix your resume (score 55)', 'Start learning SQL', 'Look at the 2 internships open to freshmen']);
  assert.match(s[1].why, /3 UMD classes teach it/);
  assert.equal(s[2].href, '/launch/jobs?who=first');
});

test('this week: when text', () => {
  assert.equal(whenText('2026-12-06', today), 'Today');
  assert.equal(whenText('2026-12-07', today), 'Tomorrow');
  assert.equal(whenText('2026-12-11', today), 'Fri, Dec 11');
  assert.equal(whenText('2026-12-20', today), 'Dec 20 · in 14 days');
  assert.equal(whenText('2026-12-01', today), 'now');
});

test('this week: page, dates API and feature link', async () => {
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal((await fetch(`${base}/plan/week`)).status, 200);
    for (const f of ['/js/pages/week.js', '/shared/week.js', '/js/state/progress.js']) assert.equal((await fetch(base + f)).status, 200, f);
    const r = await fetch(`${base}/api/dates?from=2026-12-06&to=2026-12-27`);
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.ok(Array.isArray(j.items));
    for (const i of j.items) assert.ok(i.to >= '2026-12-06' && i.from <= '2026-12-27', i.name);
    assert.equal((await fetch(`${base}/api/dates?from=2026-12-27&to=2026-12-06`)).status, 400, 'backwards');
    assert.equal((await fetch(`${base}/api/dates?from=2026-01-01&to=2027-12-31`)).status, 400, 'too long a range');
  } finally { server.close(); }
  const { SECTIONS } = await import('../public/js/features.js');
  const p10 = SECTIONS.plan.groups.flatMap(([, l]) => l).find(f => f.id === 'P10');
  assert.equal(p10.href, '/plan/week');
  assert.equal(p10.now, true);
});
