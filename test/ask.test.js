// S2 Ask-a-Terp, free version: answers only from the site's data, each with a source; nothing when it doesn't know.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';

const { answer } = await import('../server/data/ask.js');
const { getCareer } = await import('../server/data/careers.js');
const { CLEARANCE_TIMES } = await import('../shared/data/clearanceTimes.js');
const { PROGRAM_DESCRIPTIONS } = await import('../shared/data/program-descriptions.js');
const { createApp } = await import('../server/index.js');

const CMSC131 = { id: 'CMSC131', title: 'Object-Oriented Programming I', credits: 4, genEd: [], reqs: { Corequisite: 'MATH140.' }, description: 'Introduction to programming.', testudo: 'https://app.testudo.umd.edu/soc/202701/CMSC/CMSC131', sections: [{}, {}], openSeats: 12 };
const SRC = {
  today: () => '2026-12-07',
  term: () => ({ term: '202701', label: 'Spring 2027', fetchedAt: '2026-12-05T10:00:00Z' }),
  depts: () => new Set(['CMSC', 'MATH']),
  course: id => (id === 'CMSC131' ? CMSC131 : null),
  gpa: id => (id === 'CMSC131' ? 2.91 : null),
};
const ask = q => answer(q, SRC).answers;

test('ask: a course code gets the class facts from the Schedule of Classes', () => {
  const [c] = ask('what are the prereqs for cmsc 131?');
  assert.equal(c.kind, 'course');
  assert.equal(c.title, 'CMSC131: Object-Oriented Programming I');
  assert.deepEqual(c.facts.map(f => f.label), ['Credits', 'Corequisite', 'In Spring 2027', 'Average GPA']);
  assert.match(c.facts[3].value, /2\.91 \(PlanetTerp, unofficial\)/);
  assert.equal(c.source.url, CMSC131.testudo);
  const [m] = ask('MATH999');
  assert.equal(m.kind, 'course-missing');
  assert.match(m.text, /isn’t in UMD’s Schedule of Classes for Spring 2027/);
  // Not a department: "make 100k" isn't a course.
  assert.ok(!ask('do nurses make 100k').some(a => /course/.test(a.kind)));
});

test('ask: UMD dates come from the registrar, the next one ahead', () => {
  const [b] = ask('when is spring break?');
  assert.equal(b.title, 'Spring break, Spring 2027');
  assert.deepEqual(b.rows.map(r => [r.label, r.value]), [['Spring Break', 'Sunday, March 14, 2027 to Sunday, March 21, 2027']]);
  assert.match(b.source.url, /registrar\.umd\.edu/);
  const [d] = ask('last day to drop a class');
  assert.equal(d.title, 'Dropping a class, Spring 2027');
  assert.equal(d.rows.length, 3);
  const [c] = ask('cancel registration');
  assert.equal(c.rows.length, 1, 'canceling isn’t also a question about registering');
  // Graduation: December's degree date, then May's Commencement under Spring (not repeated under Fall).
  const [g] = ask('when is graduation');
  assert.equal(g.title, 'Graduation, Fall 2026 and Spring 2027');
  assert.deepEqual(g.rows.map(r => r.label), ['Fall 2026: Degree conferral date', 'Spring 2027: Commencement', 'Spring 2027: Commencement', 'Spring 2027: Degree conferral date']);
  // A term that's over, asked by name; a term we don't have.
  const [old] = ask('spring break 2026');
  assert.equal(old.title, 'Spring break, Spring 2026');
  assert.equal(old.sub, 'This date has passed.');
  const [none] = ask('when do classes start in fall 2027');
  assert.equal(none.kind, 'date-missing');
});

test('ask: AP and IB scores from the registrar’s charts', () => {
  const [bc] = ask('AP calc BC 5');
  assert.equal(bc.title, 'AP Math-Calculus BC (68): a score of 5');
  assert.match(bc.rows[0].value, /^8 credits\. Counts as MATH140 and MATH141/);
  assert.match(bc.sub, /exams taken May 2023 to May 2026/);
  const p1 = ask('ap physics 1 score of 4');
  assert.deepEqual(p1.map(a => a.title), ['AP Physics 1 (83): a score of 4'], 'the 1 is the exam, the 4 is the score');
  assert.equal(ask('AP physics 5').length, 4, 'all four physics exams when it isn’t clear which');
  const [ib] = ask('IB math AA HL 6');
  assert.match(ib.rows[0].value, /MATH140/);
  assert.equal(ask('AP underwater basket weaving 5')[0].kind, 'exam-missing');
  assert.ok(!ask('AP psychology 5').some(a => a.kind === 'major'), 'an AP subject isn’t a question about the major');
});

test('ask: career fairs, clearances, majors and careers', () => {
  const [f] = ask('computer science career fair');
  assert.deepEqual(f.rows.map(r => r.label), ['Computer Science Career & Internship Fair']);
  assert.ok(!ask('when is the career fair').some(a => a.kind === 'career'), '“fair” isn’t a job');
  const [cl] = ask('how long does a top secret clearance take');
  assert.equal(cl.rows[0].value, `${CLEARANCE_TIMES.topSecret.allCases} days on average`);
  const [m] = ask('what can I do with a psychology major');
  assert.equal(m.title, 'Psychology major');
  assert.equal(m.text, PROGRAM_DESCRIPTIONS.psychology, 'UMD’s own words, not ours');
  assert.equal(ask('cs major')[0].title, 'Computer Science major');
  const [n] = ask('how much do nurses make?');
  assert.equal(n.title, 'Registered Nurses');
  const pay = getCareer('29-1141.00').pay.us.median;
  assert.equal(n.facts[0].value, `$${pay.toLocaleString('en-US')} a year (middle value)`);
  assert.equal(ask('nurse')[0].title, 'Registered Nurses');
  assert.equal(ask('nurses')[0].title, 'Registered Nurses');
  // A field isn't a job, and a word only in a job's description doesn't name it.
  assert.deepEqual(ask('engineering'), []);
  assert.deepEqual(ask('what jobs pay the most'), []);
  // The major's card already lists its jobs and pay.
  assert.deepEqual(ask('mechanical engineering salary').map(a => a.kind), ['major']);
  assert.equal(ask('mechanical engineer salary')[0].title, 'Mechanical Engineers');
});

test('ask: nothing made up when the data doesn’t have it', () => {
  for (const q of ['where is the library', 'hello', 'what is the meaning of life', '']) assert.deepEqual(ask(q), [], q);
});

test('ask: the API answers', async () => {
  const server = createApp().listen(0);
  try {
    const r = await (await fetch(`http://127.0.0.1:${server.address().port}/api/ask?q=${encodeURIComponent('when are finals')}`)).json();
    assert.equal(r.answers[0].kind, 'date');
    assert.equal((await fetch(`http://127.0.0.1:${server.address().port}/ask`)).status, 200);
  } finally { server.close(); }
});
