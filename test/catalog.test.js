// server/data/catalog.js: the course catalog the plan builder uses: the saved snapshot on a fresh copy,
// then Testudo terms once they're imported, merged across terms.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { getDb } = await import('../server/db.js');
const { planCatalog, testudoRecords, SNAPSHOT } = await import('../server/data/catalog.js');

test('a fresh copy uses the saved snapshot', () => {
  const c = planCatalog();
  assert.equal(c.source, 'snapshot');
  const snap = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
  assert.equal(c.list().length, Object.keys(snap.courses).length);
  assert.ok(c.has('CMSC131') || c.has('ENGL101'));
});

test('Testudo terms: newest term wins, every term offered is kept, graduate courses left out', () => {
  const db = getDb();
  const add = db.prepare(`INSERT INTO courses (term, id, dept, level, title, credits_min, credits_max, gen_ed_json, grading_json, reqs_json, prereq_ids_json, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?)`);
  add.run('202608', 'TEST101', 'TEST', 100, 'Old title', 3, 3, '[["DSNS","Natural Sciences"]]', '{}', '[]', 'Old.');
  add.run('202701', 'TEST101', 'TEST', 100, 'New title', 3, 4, '[["DSNS","Natural Sciences"],["DVUP","Understanding Plural Societies"]]',
    JSON.stringify({ Prerequisite: 'TEST100.', 'Cross-listed with': 'OTHR101 and MORE 102.', Restriction: 'Majors only.' }), '["TEST100"]', 'x'.repeat(500));
  add.run('202701', 'TEST601', 'TEST', 600, 'Graduate seminar', 3, 3, '[]', '{}', '[]', '');
  const all = testudoRecords(db);
  const r = all.get('TEST101');
  assert.equal(r.t, 'New title');
  assert.deepEqual(r.c, [3, 4]);
  assert.deepEqual(r.g, ['DSNS', 'DVUP']);
  assert.deepEqual(r.p, ['TEST100']);
  assert.deepEqual(r.x, ['OTHR101', 'MORE102']);
  assert.deepEqual(r.o, ['202608', '202701']);
  assert.equal(r.r, 'TEST100.');
  assert.equal(r.z, 'Majors only.');
  assert.equal(r.d.length, 400);
  assert.ok(all.has('TEST601'));
  assert.ok(!testudoRecords(db, { undergradOnly: true }).has('TEST601'));

  db.prepare(`INSERT INTO course_terms (term, label, fetched_at, course_count) VALUES ('202701', 'Spring 2027', '2026-12-01T00:00:00Z', 2)`).run();
  const c = planCatalog();
  assert.equal(c.source, 'database');
  assert.deepEqual(c.terms, [{ term: '202701', label: 'Spring 2027' }]);
  assert.equal(c.get('TEST101').title, 'New title');
  assert.ok(!c.has('TEST601'));
  assert.equal(planCatalog(), c, 'cached until a new import lands');
  db.prepare(`UPDATE course_terms SET fetched_at = '2026-12-05T00:00:00Z'`).run();
  assert.notEqual(planCatalog(), c);
});
