process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const T = await import('../server/data/testudo.js');
const { createApp } = await import('../server/index.js');
const fx = name => fs.readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

test('parses terms and departments', () => {
  const { terms, current } = T.parseTerms(fx('testudo-term.html'));
  assert.equal(current, '202701');
  assert.ok(terms.some(t => t.term === '202701' && t.label === 'Spring 2027'));
  assert.deepEqual(T.parseDepartments(fx('testudo-term.html')), [{ code: 'AAST', name: 'Asian American Studies' }, { code: 'CMSC', name: 'Computer Science' }]);
});

test('parses courses: credits, requirements, prerequisites, Gen Ed', () => {
  const cs = T.parseCourses(fx('testudo-cmsc.html'));
  assert.deepEqual(cs.map(c => c.id), ['CMSC131', 'CMSC132', 'CMSC216']);
  const c132 = cs[1];
  assert.equal(c132.title, 'Object-Oriented Programming II');
  assert.equal(c132.credits_min, 4);
  assert.match(c132.reqs.Prerequisite, /CMSC131/);
  assert.deepEqual(c132.prereqIds, ['CMSC131', 'CMSC133', 'MATH140']);
  assert.ok(c132.description.length > 50);
  const gen = T.parseCourses(fx('testudo-aast.html')).find(c => c.genEd.length);
  assert.ok(gen, 'a Gen Ed course');
  for (const [code, name] of gen.genEd) { assert.match(code, /^[A-Z]{4}$/); assert.ok(name.length > 5); }
});

test('parses sections: seats, instructors, meetings, notes', () => {
  const s = T.parseSections(fx('testudo-cmsc-sections.html')).CMSC131;
  assert.ok(s.length > 3);
  for (const x of s) {
    assert.match(x.section, /^\w{4}$/);
    assert.ok(Number.isInteger(x.seats) && Number.isInteger(x.open) && x.open <= x.seats);
    assert.ok(x.meetings.length >= 1);
  }
  assert.ok(s[0].meetings.some(m => m.type === 'Discussion'));
  assert.match(s[0].meetings[0].start, /^\d{1,2}:\d\d[ap]m$/);
  const note = T.parseSections(fx('testudo-aast-sections.html')).AAST378[0];
  assert.equal(note.meetings[0].note, 'Contact department or instructor for details.');
});

test('imports a term, then searches and reads it', async () => {
  const pages = {
    [`${T.SOC}/202701`]: fx('testudo-term.html'),
    [`${T.SOC}/202701/CMSC`]: fx('testudo-cmsc.html'),
    [`${T.SOC}/202701/AAST`]: fx('testudo-aast.html'),
  };
  const fetchText = async url => {
    if (pages[url]) return pages[url];
    if (url.includes('/sections?courseIds=')) return url.includes('CMSC') ? fx('testudo-cmsc-sections.html') : fx('testudo-aast-sections.html');
    throw new Error('unexpected ' + url);
  };
  const r = await T.importTerm('202701', { fetchText, minDepts: 2, minCourses: 3 });
  assert.equal(r.label, 'Spring 2027');
  assert.ok(r.courses >= 4 && r.sections > 3);

  const c = T.getCourse('cmsc131');
  assert.equal(c.title, 'Object-Oriented Programming I');
  assert.ok(c.sections.length > 3 && c.openSeats >= 0);
  assert.deepEqual(c.unlocks.map(u => u.id), ['CMSC132']);
  assert.equal(c.testudo, 'https://app.testudo.umd.edu/soc/202701/CMSC/CMSC131');

  assert.deepEqual(T.searchCourses({ q: 'cmsc 13' }).results.map(x => x.id), ['CMSC131', 'CMSC132']);
  assert.equal(T.searchCourses({ q: 'object-oriented' }).total, 2);
  assert.ok(T.searchCourses({ dept: 'aast' }).results.every(x => x.dept === 'AAST'));
  const gen = T.searchCourses({ genEd: T.parseCourses(fx('testudo-aast.html')).find(x => x.genEd.length).genEd[0][0] });
  assert.ok(gen.total >= 1);
  // Graduate courses are hidden unless asked for
  assert.ok(T.searchCourses({}).results.every(x => x.level < 500));

  // Over HTTP
  const app = createApp();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    const meta = await (await fetch(`${base}/courses/meta`)).json();
    assert.equal(meta.term, '202701');
    assert.ok(meta.depts.some(d => d.code === 'CMSC'));
    const one = await fetch(`${base}/courses/CMSC216`);
    assert.equal(one.status, 200);
    assert.deepEqual((await one.json()).prereqIds, ['CMSC132', 'MATH141']);
    assert.equal((await fetch(`${base}/courses/NOPE123`)).status, 404);
    assert.equal((await fetch(`${base}/courses/hello`)).status, 400);
    const list = await (await fetch(`${base}/courses?q=programming&limit=1`)).json();
    assert.equal(list.results.length, 1);
  } finally { server.close(); }
});
