import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePrereq, prereqStatus, prereqSummary, prereqCodes } from '../shared/prereqs.js';

const sum = t => prereqSummary(parsePrereq(t));
const status = (t, done, now) => prereqStatus(parsePrereq(t), new Set(done), new Set(now || []));

test('reads Testudo prerequisite sentences', () => {
  assert.equal(sum('Minimum grade of C- in CMSC250 and CMSC216.'), 'CMSC250 and CMSC216');
  assert.equal(sum('1 course with a minimum grade of C- from (ECON306, ECON326).'), 'ECON306 or ECON326');
  assert.equal(sum('ARTT200, ARTT210, and (ARTT150 or IMDM150); or permission of the department.'), '(ARTT200 and ARTT210 and (ARTT150 or IMDM150)) or permission');
  assert.equal(sum('Minimum grade of C- in MATH115; or must have math eligibility of MATH140 or higher.'), 'MATH115 or placement test');
  assert.equal(sum('BSOS326 or SDSB326, INST327, and INST414 or SDSI414.'), '(BSOS326 or SDSB326) and INST327 and (INST414 or SDSI414)');
  assert.equal(sum(''), '');
  assert.deepEqual(prereqCodes(parsePrereq('CMSC250 and (MATH240 or MATH341)')).sort(), ['CMSC250', 'MATH240', 'MATH341']);
});

test('checks a plan against them', () => {
  assert.equal(status('Minimum grade of C- in CMSC250 and CMSC216.', ['CMSC250', 'CMSC216']), 'yes');
  assert.equal(status('Minimum grade of C- in CMSC250 and CMSC216.', ['CMSC250']), 'no');
  assert.equal(status('CMSC131 or CMSC133.', ['CMSC133']), 'yes');
  // Placement or permission is "check with the department", never "met".
  assert.equal(status('Minimum grade of C- in MATH115; or must have math eligibility of MATH140 or higher.', []), 'check');
  // "Concurrently" means the same semester is fine.
  const chem = 'Minimum grade of C- in CHEM131; and must have completed or be concurrently enrolled in CHEM132.';
  assert.equal(status(chem, ['CHEM131'], ['CHEM132']), 'yes');
  assert.equal(status('Minimum grade of C- in CHEM131.', [], ['CHEM131']), 'no');
  // Class standing isn't something a plan can miss.
  assert.equal(status('Junior standing or higher.', []), 'yes');
});
