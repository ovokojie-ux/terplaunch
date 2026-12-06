// Who can apply: class years, graduation dates and minimum GPA, read from a posting's own words and
// compared with your year (from your graduation date). When a posting doesn't say, we say so.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import { whoCanApply, myYear, yearFit, parseTerm, describeWho } from '../shared/classYear.js';
import { scoreJob } from '../shared/match.js';

const now = new Date('2026-12-06T12:00:00');
const freshman = { ...myYear({ stage: 'umd', gradTerm: 'May 2030', now }), gpa: 3.4 };

test('class year: your year comes from your graduation date', () => {
  assert.equal(myYear({ stage: 'umd', gradTerm: 'May 2030', now }).year, 1);
  assert.equal(myYear({ stage: 'umd', gradTerm: 'Spring 2029', now }).year, 2);
  assert.equal(myYear({ stage: 'umd', gradTerm: 'December 2027', now }).year, 3, 'a December grad belongs to that school year');
  assert.equal(myYear({ stage: 'umd', gradTerm: 'May 2027', now }).year, 4);
  assert.equal(myYear({ stage: 'grad', gradTerm: 'Graduated 2026', now }).year, 5);
  assert.equal(myYear({ stage: 'hs', now }).year, 0);
  assert.equal(myYear({ stage: 'umd', now }).year, null, 'no date, no guess');
  assert.equal(myYear({ stage: 'umd', gradTerm: 'May 2030', now: new Date('2027-06-15') }).year, 2, 'from June you count as your next year');
  assert.deepEqual(parseTerm('Dec. 2029'), { y: 2029, m: 12 });
});

test('class year: read from the posting', () => {
  const r = whoCanApply('Open to rising juniors and seniors pursuing a degree in CS. Minimum GPA of 3.0.');
  assert.deepEqual(r.years, [2, 3], 'rising juniors are sophomores now');
  assert.equal(r.gpa, 3);
  assert.match(r.quote.join(' '), /Minimum GPA of 3\.0\./, 'the quote keeps "3.0" whole');
  assert.deepEqual(whoCanApply('For first- and second-year students.').years, [1, 2]);
  assert.deepEqual(whoCanApply('Sophomore standing or above.').years, [2, 3, 4]);
  assert.deepEqual(whoCanApply('Currently enrolled undergraduate juniors or seniors.').years, [3, 4]);
  assert.ok(whoCanApply('Open to students of all class years.').all);
  const g = whoCanApply('Must be graduating between December 2027 and June 2028.');
  assert.deepEqual([g.gradFrom, g.gradTo], [{ y: 2027, m: 12 }, { y: 2028, m: 6 }]);
  assert.ok(whoCanApply('Must be currently pursuing a Master\'s or PhD.').gradOnly);
  assert.equal(whoCanApply('Senior Software Engineer\nWork with senior and junior engineers.'), null, 'job titles and coworkers are not class years');
  assert.equal(whoCanApply('Assist seniors at our community center.'), null);
  assert.equal(whoCanApply('Build dashboards in Tableau.'), null, 'nothing said, nothing guessed');
});

test('class year: compared with you', () => {
  const rising = yearFit(whoCanApply('Open to rising juniors and seniors.'), freshman, { level: 'intern', now });
  assert.equal(rising.status, 'notyet');
  assert.equal(rising.tag, 'Not yet for freshmen');
  assert.equal(rising.applyIn, 'Fall 2027');
  const explore = yearFit(whoCanApply('For first- and second-year students.'), freshman, { level: 'intern', now });
  assert.equal(explore.status, 'open');
  assert.equal(explore.tag, 'Open to freshmen');
  assert.equal(yearFit(whoCanApply('Graduating between December 2027 and June 2028.'), freshman, { now }).status, 'notyet');
  assert.equal(yearFit(whoCanApply('Cumulative GPA of 3.6 or higher.'), freshman, { level: 'intern', now }).status, 'gpa');
  assert.equal(yearFit(null, freshman, { level: 'entry', now }).status, 'later', 'full-time jobs are for after you graduate');
  assert.equal(yearFit(null, freshman, { level: 'intern', now }).status, 'unknown');
  assert.equal(yearFit(null, { ...myYear({ stage: 'umd', gradTerm: 'May 2027', now }) }, { level: 'entry', now }).status, 'unknown', 'seniors can apply to new-grad jobs');
  assert.equal(yearFit(whoCanApply('Open to rising juniors.'), {}, { now }).status, 'nome');
  assert.match(describeWho(whoCanApply('Expected graduation date: May 2028.')), /graduating in May 2028/);
});

test('class year: ranking puts what you can apply to first', () => {
  const job = (title, text, level = 'intern') => ({ title, analysis: { level, who: whoCanApply(text), skills: { required: [], preferred: [] } } });
  const profile = { stage: 'umd', grad: 'May 2030', gpa: 3.4 };
  const open = scoreJob(job('Explore Intern', 'For first- and second-year students.'), profile);
  const notYet = scoreJob(job('SWE Intern', 'Open to rising juniors and seniors.'), profile);
  assert.ok(open.score > notYet.score * 2);
  assert.equal(open.who.status, 'open');
  assert.ok(open.reasons.includes('Open to freshmen'));
  assert.ok(notYet.flags.some(f => f.type === 'year'));
});

test('class year: the jobs API reads who can apply and filters by it', async () => {
  const { createApp } = await import('../server/index.js');
  const { getDb } = await import('../server/db.js');
  const { processRaw } = await import('../server/pipeline/ingest.js');
  const { DedupeIndex } = await import('../server/pipeline/dedupe.js');
  getDb();
  const idx = new DedupeIndex();
  const raw = (title, text) => ({ title, company: 'Test Co', location: 'College Park, MD', url: `https://example.com/${encodeURIComponent(title)}`, applyUrl: `https://example.com/${encodeURIComponent(title)}`, platform: 'greenhouse', source: 'test', sourceJobId: title, isDirect: true, postedAt: new Date().toISOString(), descriptionText: text });
  assert.equal(processRaw(raw('Explore Intern', 'A summer internship for first- and second-year students. Python.'), idx), 'created', 'internships are on the board');
  processRaw(raw('Software Engineering Intern', 'Summer internship. Open to rising juniors and seniors. Minimum GPA of 3.5.'), idx);
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}/api/jobs?stage=umd&grad=${encodeURIComponent('May 2030')}&gpa=3.2`;
    const all = await (await fetch(base)).json();
    assert.equal(all.total, 2);
    assert.equal(all.items[0].job.title, 'Explore Intern', 'the one you can apply to ranks first');
    assert.deepEqual(all.facets.who, { now: 1, first: 1, gpaUnder: 0 }, 'not-yet comes before GPA');
    assert.equal((await (await fetch(`${base}&who=now`)).json()).total, 1);
    assert.equal((await (await fetch(`${base}&who=first`)).json()).total, 1);
    assert.equal((await (await fetch(`${base}&level=intern`)).json()).total, 2);
    const junior = await (await fetch(`${base.replace('May%202030', 'May%202028')}&gpaOk=1`)).json();
    assert.equal(junior.total, 1, 'a junior under the GPA minimum can hide it');
  } finally { server.close(); }
});
