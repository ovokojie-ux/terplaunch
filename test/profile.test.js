import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeProfile, mergeProfile, fromClassic, toClassic, gradTerms, emptyProfile, PROFILE_VERSION } from '../shared/profile.js';

test('profile: sanitize drops unknown ids, junk fields, and bad values', () => {
  const p = sanitizeProfile({
    stage: 'umd', name: '  Testudo  ', evil: '<script>',
    school: { majorIds: ['bioengineering', 'not-a-major', 'bioengineering', 'civil-engineering', 'chemical-engineering'], hsGrade: '13' },
    goals: { families: ['swe', 'astronaut'], cities: ['college-park', 'atlantis'], minSalary: '-5', remoteOk: false },
    eligibility: { citizen: 'maybe', clearance: 'ts-sci' },
  });
  assert.equal(p.v, PROFILE_VERSION);
  assert.equal(p.name, 'Testudo');
  assert.equal(p.evil, undefined);
  assert.deepEqual(p.school.majorIds, ['bioengineering', 'civil-engineering']); // deduped, capped at 2
  assert.equal(p.school.hsGrade, '');
  assert.deepEqual(p.goals.families, ['swe']);
  assert.deepEqual(p.goals.cities, ['college-park']);
  assert.equal(p.goals.minSalary, null);
  assert.equal(p.goals.remoteOk, false);
  assert.equal(p.eligibility.citizen, '');
  assert.equal(p.eligibility.clearance, 'ts-sci');
});

test('profile: sanitize tolerates garbage input', () => {
  for (const bad of [null, undefined, 42, 'x', [], { school: 'nope', goals: 7 }]) {
    const p = sanitizeProfile(bad);
    assert.deepEqual({ ...p, createdAt: null, updatedAt: null }, emptyProfile());
  }
});

test('profile: merge keeps untouched nested fields', () => {
  const base = sanitizeProfile({ stage: 'umd', school: { majorIds: ['bioengineering'], gradTerm: 'May 2028' }, goals: { cities: ['baltimore'] } });
  const out = mergeProfile(base, { school: { gradTerm: 'December 2027' } });
  assert.deepEqual(out.school.majorIds, ['bioengineering']);
  assert.equal(out.school.gradTerm, 'December 2027');
  assert.deepEqual(out.goals.cities, ['baltimore']);
  assert.equal(out.stage, 'umd');
});

test('profile: classic round trip keeps the answers the older pages use', () => {
  const classic = { name: 'Sam', stage: 'umd', gpa: 3.45, majorId: 'civil-engineering', minorIds: ['statistics'], grad: 'May 2027', cities: ['washington-dc'], families: ['data'], remoteOk: true, minSalary: 65000, wantInternships: true, citizen: 'yes', needsSponsorship: false, clearance: 'secret' };
  const p = fromClassic(classic);
  assert.deepEqual(p.school.majorIds, ['civil-engineering']);
  assert.equal(p.school.gradTerm, 'May 2027');
  assert.deepEqual(toClassic(p), classic);
});

test('profile: graduation terms start at the current semester', () => {
  const terms = gradTerms(new Date(2026, 11, 3)); // Dec 3, 2026
  assert.equal(terms[0], 'December 2026');
  assert.ok(terms.includes('May 2031'));
  assert.equal(terms.at(-2), 'Graduated 2026');
  const june = gradTerms(new Date(2027, 5, 1));
  assert.equal(june[0], 'August 2027');
});
