process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const P = await import('../server/data/planetterp.js');
const { getDb } = await import('../server/db.js');
const { createApp } = await import('../server/index.js');
const rows = JSON.parse(fs.readFileSync(new URL('./fixtures/planetterp-grades-cmsc131.json', import.meta.url)));

test('summarizes grade rows: recent years only, overall and per professor', () => {
  const s = P.summarizeGrades(rows);
  assert.equal(s.to, '202601');
  assert.ok(s.from > '201808', 'old semesters are left out');
  const n = rows.filter(r => r.semester > '202201').reduce((a, r) => a + ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F', 'W', 'Other'].reduce((x, k) => x + r[k], 0), 0);
  assert.equal(s.overall.students, n);
  assert.ok(s.overall.gpa > 0 && s.overall.gpa <= 4);
  assert.ok(s.overall.aRate >= 0 && s.overall.aRate <= 100);
  assert.equal(s.professors.reduce((a, p) => a + p.students, 0), n);
  assert.ok(s.professors.every((p, i, l) => i === 0 || l[i - 1].lastTaught >= p.lastTaught), 'most recent first');
  assert.equal(P.summarizeGrades([]), null);
  // GPA math: one A and one C, no W
  const one = P.summarizeGrades([{ semester: '202601', professor: 'X', A: 1, C: 1 }]);
  assert.equal(one.overall.gpa, 3);
  assert.equal(one.overall.aRate, 50);
});

test('bulk import pages through courses and professors', async () => {
  const courses = Array.from({ length: 250 }, (_, i) => ({ name: `TEST${String(100 + i).padStart(3, '0')}`, average_gpa: i % 5 ? 3.123 : null }));
  const profs = [{ name: 'Nora Burkhauser', slug: 'burkhauser', average_rating: 2.2063 }, { name: 'New Person', slug: 'person', average_rating: null }];
  const urls = [];
  const fetchJson = async url => {
    urls.push(url);
    const u = new URL(url), off = +u.searchParams.get('offset');
    return (u.pathname.endsWith('/courses') ? courses : profs).slice(off, off + 100);
  };
  const r = await P.importPlanetTerp({ fetchJson, minCourses: 10 });
  assert.deepEqual(r, { courses: 250, professors: 2 });
  assert.equal(urls.filter(u => u.includes('/courses')).length, 3);
  assert.equal(P.courseGpa('TEST101'), 3.12);
  assert.equal(P.courseGpa('TEST100'), null);
  assert.deepEqual(P.professor('Nora Burkhauser'), { name: 'Nora Burkhauser', rating: 2.21, url: 'https://planetterp.com/professor/burkhauser' });
  assert.equal(P.professor('Nobody'), null);
  assert.ok(P.lastPlanetTerpRun().at);
  await assert.rejects(P.importPlanetTerp({ fetchJson: async () => [] }), /keeping the old copy/);
  assert.equal(P.courseGpa('TEST101'), 3.12, 'a bad run leaves the old data');
});

test('grade breakdowns are fetched once, cached 30 days, and survive an outage', async () => {
  let calls = 0;
  const ok = async () => { calls++; return rows; };
  const down = async () => { calls++; throw Object.assign(new Error('down'), { status: 503 }); };
  const t0 = Date.parse('2026-12-01T00:00:00Z');
  const a = await P.courseGrades('CMSC131', { fetchJson: ok, now: t0 });
  const b = await P.courseGrades('CMSC131', { fetchJson: ok, now: t0 + 86_400_000 });
  assert.equal(calls, 1);
  assert.deepEqual(a, b);
  const c = await P.courseGrades('CMSC131', { fetchJson: down, now: t0 + 40 * 86_400_000 });
  assert.equal(calls, 2);
  assert.deepEqual(c, a, 'old copy kept when PlanetTerp is down');
  await assert.rejects(P.courseGrades('CMSC999', { fetchJson: down }));
  const none = await P.courseGrades('CMSC998', { fetchJson: async () => { throw Object.assign(new Error('nope'), { status: 400 }); } });
  assert.equal(none, null);
});

test('API: grades only for known courses', async () => {
  getDb().prepare("INSERT OR REPLACE INTO pt_courses (id, avg_gpa, fetched_at) VALUES ('CMSC131', 2.49, ?)").run(new Date().toISOString());
  const app = createApp();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    const r = await (await fetch(`${base}/courses/CMSC131/grades`)).json(); // cached by the test above
    assert.equal(r.grades.to, '202601');
    assert.match(r.source, /unofficial/);
    assert.equal((await fetch(`${base}/courses/ZZZZ999/grades`)).status, 404);
    assert.equal((await fetch(`${base}/courses/nope/grades`)).status, 400);
  } finally { server.close(); }
});
