// The fields map: every UMD major in exactly one place, every career a real O*NET job, and the API.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { FIELDS, PLACE_OF_MAJOR, FIELDS_STATUS } = await import('../shared/data/fields.js');
const { MAJORS } = await import('../shared/umd.js');
const { createApp } = await import('../server/index.js');
const { fieldsDoc } = await import('../scripts/data/fields-doc.js');

test('fields: every UMD major sits in exactly one subfield', () => {
  const seen = {};
  for (const f of FIELDS) for (const s of f.subfields) for (const m of s.majors) (seen[m] ??= []).push(s.id);
  assert.deepEqual(Object.entries(seen).filter(([, v]) => v.length > 1), [], 'no major twice');
  assert.deepEqual(MAJORS.filter(m => !seen[m.id]).map(m => m.id), [], 'no major left out');
  assert.deepEqual(Object.keys(seen).filter(id => !MAJORS.some(m => m.id === id)), [], 'no made-up majors');
  assert.deepEqual(PLACE_OF_MAJOR['computer-science'], { field: 'computing', subfield: 'computer-science' });
});

test('fields: careers are real O*NET jobs, and every write-up is filled in and short', () => {
  const codes = new Set(JSON.parse(fs.readFileSync(new URL('../datasets/onet/careers.json', import.meta.url))).careers.map(c => c.code));
  const ids = new Set();
  for (const f of FIELDS) {
    for (const x of [f, ...f.subfields]) {
      assert.ok(!ids.has(x.id), `id ${x.id} used once`);
      ids.add(x.id);
      for (const k of ['study', 'work']) assert.ok(x[k] && x[k].length >= 20 && x[k].length <= 200, `${x.id}.${k}`);
    }
    for (const s of f.subfields) for (const c of s.careers) assert.ok(codes.has(c), `${s.id}: ${c} is an O*NET job`);
  }
  assert.equal(FIELDS_STATUS.draft, true, 'stays marked as a draft until someone reviews it');
});

test('fields: the API and the review page', async () => {
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const all = await (await fetch(`${base}/fields`)).json();
    assert.equal(all.fields.length, FIELDS.length);
    const eng = await (await fetch(`${base}/fields/engineering`)).json();
    const mech = eng.subfields.find(s => s.id === 'mechanical-aerospace');
    assert.ok(mech.majors.some(m => m.name === 'Mechanical Engineering'));
    assert.equal(mech.careers[0].title, 'Mechanical Engineers');
    assert.equal((await fetch(`${base}/fields/nope`)).status, 404);
  } finally { server.close(); }
  const doc = fieldsDoc();
  assert.match(doc, /104 UMD majors/);
  assert.equal(fs.readFileSync(new URL('../docs/FIELDS.md', import.meta.url), 'utf8'), doc + '\n', 'docs/FIELDS.md is up to date (npm run docs:fields)');
});

test('fields: every major has a short plain-English summary, and only real majors do', async () => {
  const { MAJOR_SUMMARIES, SUMMARIES_STATUS } = await import('../shared/data/major-summaries.js');
  assert.deepEqual(MAJORS.filter(m => !MAJOR_SUMMARIES[m.id]).map(m => m.id), [], 'none missing');
  assert.deepEqual(Object.keys(MAJOR_SUMMARIES).filter(id => !MAJORS.some(m => m.id === id)), [], 'none made up');
  for (const [id, s] of Object.entries(MAJOR_SUMMARIES)) {
    assert.ok(s.length >= 60 && s.length <= 260, `${id}: ${s.length} characters`);
    assert.ok(s.split(/(?<=\.)\s/).length <= 2, `${id}: at most two sentences`);
    assert.doesNotMatch(s, /\b(UMD|Maryland|required|requirement|admission|ranked)\b/i, `${id}: no UMD-specific claims`);
  }
  assert.equal(SUMMARIES_STATUS.draft, true);
  const { careersForMajor, fieldsMap } = await import('../server/data/careers.js');
  assert.equal(careersForMajor('computer-science').major.summary, MAJOR_SUMMARIES['computer-science']);
  assert.ok(fieldsMap().fields.every(f => f.subfields.every(s => s.majors.every(m => m.summary))));
});
