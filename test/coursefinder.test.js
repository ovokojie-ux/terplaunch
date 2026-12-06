// P4 course finder: classes that teach a skill, only when the course's own words name it. Uses a few
// made-up courses in an in-memory database (the real list comes from Testudo).
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import { getDb } from '../server/db.js';
import { findCourses } from '../server/data/courseFinder.js';

const TERM = '202701';
function seed() {
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO course_terms (term, label, fetched_at, course_count) VALUES (?, ?, ?, ?)').run(TERM, 'Spring 2027', '2026-12-01T00:00:00Z', 6);
  const add = (id, title, description, { level = +id.slice(4, 5) * 100, prereq = '', restriction = '', ids = [], open = 10 } = {}) => {
    const reqs = {};
    if (prereq) reqs.Prerequisite = prereq;
    if (restriction) reqs.Restriction = restriction;
    db.prepare(`INSERT OR REPLACE INTO courses (term, id, dept, level, title, credits_min, credits_max, gen_ed_json, grading_json, reqs_json, prereq_ids_json, description)
      VALUES (?, ?, ?, ?, ?, 3, 3, '[]', '[]', ?, ?, ?)`).run(TERM, id, id.slice(0, 4), level, title, JSON.stringify(reqs), JSON.stringify(ids), description);
    db.prepare(`INSERT OR REPLACE INTO course_sections (term, course_id, section, instructors_json, seats, open_seats, waitlist, holdfile, delivery, meetings_json)
      VALUES (?, ?, '0101', '[]', 30, ?, 0, 0, 'f2f', '[]')`).run(TERM, id, open);
  };
  add('TEST120', 'Python Programming for Everyone', 'An introduction to programming in Python.');
  add('TEST220', 'Data Wrangling', 'Students clean data with Python and SQL.', { prereq: 'Minimum grade of C- in TEST120.', ids: ['TEST120'] });
  add('TEST420', 'Advanced Python Systems', 'Large systems in Python.', { prereq: 'TEST220.', ids: ['TEST220'], restriction: 'Must be in the Test major.', open: 0 });
  add('TEST126', 'Triathlon Training', 'Prepare for a sprint triathlon.');
  add('TEST230', 'Principles of Accounting I', 'Basic theory and techniques of financial accounting.');
  add('TEST230L', 'Principles of Accounting I', 'Basic theory and techniques of financial accounting.');
}

test('course finder: classes that name the skill, best first, with their prerequisite chain', () => {
  seed();
  const r = findCourses({ term: TERM, skills: ['Python', 'Agile/Scrum', 'AWS', 'Accounting'], year: 1 });
  assert.equal(r.label, 'Spring 2027');
  const py = r.groups.find(g => g.skill === 'Python');
  assert.deepEqual(py.courses.map(c => c.id), ['TEST120', 'TEST220', 'TEST420'], 'named in the title, open, no prerequisites first');
  assert.equal(py.courses[0].says, 'An introduction to programming in Python.', 'quotes the course');
  assert.deepEqual(py.courses[2].prereq.path, ['TEST120', 'TEST220']);
  assert.equal(py.courses[2].prereq.semesters, 2);
  assert.ok(py.courses[2].restricted);
  assert.deepEqual(r.none.sort(), ['AWS', 'Agile/Scrum'], 'a "sprint triathlon" is not Agile, and nothing is made up');
  const acct = r.groups.find(g => g.skill === 'Accounting');
  assert.equal(acct.total, 1, 'same-title versions are one row');
  assert.deepEqual(acct.courses[0].alsoAs, ['TEST230L']);
});

test('course finder: filters and typed topics', () => {
  seed();
  assert.deepEqual(findCourses({ term: TERM, skills: ['Python'], open: true }).groups[0].courses.map(c => c.id), ['TEST120', 'TEST220']);
  assert.deepEqual(findCourses({ term: TERM, skills: ['Python'], anyone: true, maxLevel: 299 }).groups[0].courses.map(c => c.id), ['TEST120', 'TEST220']);
  const typed = findCourses({ term: TERM, q: 'python' });
  assert.equal(typed.groups[0].kind, 'skill', 'a typed skill name searches that skill');
  const topic = findCourses({ term: TERM, q: 'triathlon' });
  assert.equal(topic.groups[0].kind, 'topic');
  assert.deepEqual(topic.groups[0].courses.map(c => c.id), ['TEST126']);
  assert.equal(findCourses({ term: TERM, skills: ['Python'], per: 0 }).groups[0].courses.length, 0, 'counts only');
});

test('course finder: the page and API', async () => {
  const { SECTIONS } = await import('../public/js/features.js');
  const p4 = SECTIONS.plan.groups.flatMap(([, l]) => l).find(f => f.id === 'P4');
  assert.equal(p4.href, '/plan/courses');
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/plan/courses`)).status, 200);
    assert.equal((await fetch(`${base}/js/pages/courses.js`)).status, 200);
    const r = await (await fetch(`${base}/api/courses/finder?term=${TERM}&skills=Python&year=1`)).json();
    assert.equal(r.groups[0].courses[0].id, 'TEST120');
    assert.ok(Array.isArray((await (await fetch(`${base}/api/courses/finder`)).json()).groups), 'the finder route is not mistaken for a course code');
  } finally { server.close(); }
});
