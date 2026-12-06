import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build } from '../scripts/data/programs.js';
import { PROGRAMS, MAJORS, MINORS, MAJOR_ALIASES, COLLEGES, findMajor, programId } from '../shared/umd.js';
import { sanitizeProfile } from '../shared/profile.js';
import { ROLE_FAMILIES } from '../shared/roles.js';

const snap = JSON.parse(fs.readFileSync(new URL('../datasets/umd/programs.json', import.meta.url)));

test('generated module matches the saved snapshot', () => {
  const { programsJs, descJs } = build(snap);
  assert.equal(fs.readFileSync(new URL('../shared/data/programs.js', import.meta.url), 'utf8'), programsJs, 'run npm run data:programs -- --build-only');
  assert.equal(fs.readFileSync(new URL('../shared/data/program-descriptions.js', import.meta.url), 'utf8'), descJs);
});

test('every program from the page is present, with sensible fields', () => {
  assert.equal(PROGRAMS.length, snap.all.length);
  for (const p of PROGRAMS) {
    assert.ok(p.kinds.length, `${p.name} has a type`);
    assert.match(p.url, /^https:\/\//, `${p.name} links to UMD`);
    for (const c of p.colleges) assert.ok(COLLEGES[c], `${p.name}: known college ${c}`);
  }
  assert.ok(MAJORS.length >= 100 && MINORS.length >= 100);
});

test('every major has a college label and career tags from roles.js', () => {
  for (const m of MAJORS) {
    assert.ok(m.college, m.name);
    assert.ok(m.roleFamilies.length, `${m.name} has career tags`);
    for (const f of m.roleFamilies) assert.ok(ROLE_FAMILIES[f], `${m.name}: ${f}`);
  }
});

test('old major ids still work', () => {
  for (const [from, to] of Object.entries(MAJOR_ALIASES)) assert.equal(programId(from), to);
  assert.equal(findMajor('family-science').name, 'Family Health');
  const p = sanitizeProfile({ school: { majorIds: ['community-health', 'computer-science'], minorIds: ['aerospace-engineering', 'statistics'] } });
  assert.deepEqual(p.school.majorIds, ['public-health-practice', 'computer-science']);
  // Aerospace Engineering is not offered as a minor; Statistics is.
  assert.deepEqual(p.school.minorIds, ['statistics']);
});

test('links UMD’s page gets wrong are replaced with the department’s current page', async () => {
  const { PROGRAM_LINK_FIXES, PROGRAM_BY_ID } = await import('../shared/umd.js');
  for (const [id, url] of Object.entries(PROGRAM_LINK_FIXES)) {
    assert.ok(PROGRAM_BY_ID[id], `${id} is a UMD program`);
    assert.equal(PROGRAM_BY_ID[id].url, url);
    assert.notEqual(snap.all.find(p => p.name === PROGRAM_BY_ID[id].name)?.url, url, `${id}: UMD's page has changed its link; drop the fix if UMD's works now`);
  }
  assert.equal(findMajor('psychology').url, 'https://psyc.umd.edu/undergraduate/program-overview');
});
