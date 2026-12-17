import test from 'node:test';
import assert from 'node:assert/strict';
import { HS_MINIMUM, HS_PREP_SOURCE } from '../shared/data/hs-prep.js';
import { minimumCheck, cleanCourses, yearsAfterThis, requiredFor, itemText, scoreText, examsForMajors, pickNext, coveredByTaken, examSummary, hitText } from '../shared/hsPrep.js';

test('hs prep: UMD’s minimum is the Admissions list, with its source', () => {
  assert.deepEqual(HS_MINIMUM.map(r => [r.id, r.years]), [['english', 4], ['language', 2], ['social', 3], ['science', 3], ['math', 4]]);
  assert.match(HS_PREP_SOURCE.url, /^https:\/\/admissions\.umd\.edu\//);
});

test('hs prep: what’s left depends on the years done and the years left', () => {
  assert.equal(yearsAfterThis('9'), 3);
  assert.equal(yearsAfterThis('12'), 0);
  assert.equal(yearsAfterThis('transfer'), null);
  assert.deepEqual(cleanCourses({ english: 9, math: -2, alg2: 'yes', labs: true }), { english: 4, language: 0, social: 0, science: 0, math: 0, alg1: false, geo: false, alg2: false, labs: true, areas: false });
  const full = { english: 4, language: 2, social: 3, science: 3, math: 4, alg1: true, geo: true, alg2: true, labs: true, areas: true };
  assert.ok(minimumCheck(full, '12').every(r => r.status === 'done'));
  const by = (c, g) => Object.fromEntries(minimumCheck(c, g).map(r => [r.id, r]));
  const junior = by({ ...full, english: 3, language: 1, social: 2 }, '11');
  assert.equal(junior.english.status, 'every', 'one year left, one year needed');
  assert.equal(junior.social.need, 1);
  const soph = by({ ...full, english: 2, language: 0 }, '10');
  assert.equal(soph.english.status, 'every', 'two left, two needed');
  assert.equal(soph.language.status, 'every');
  const fresh = by({ ...full, language: 0, social: 1 }, '9');
  assert.equal(fresh.language.status, 'ontrack', 'two needed, three years left');
  const senior = by({ ...full, english: 3 }, '12');
  assert.equal(senior.english.status, 'short');
  const noAlg2 = by({ ...full, alg2: false }, '11');
  assert.deepEqual(noAlg2.math.missing, ['Algebra II']);
  assert.equal(noAlg2.math.status, 'ontrack', 'years are met but Algebra II is still needed, with a year left');
  assert.equal(by({ ...full, alg2: false }, '12').math.status, 'short');
  assert.deepEqual(by({ ...full, labs: false }, '11').science.missing, ['at least 2 lab experiences']);
  assert.equal(by({ ...full, english: 1 }, '').english.status, 'need', 'no grade, no guess about time');
});

test('hs prep: a major’s required classes keep their alternatives', () => {
  assert.equal(itemText('MATH120|MATH136|MATH140'), 'one of MATH120, MATH136 or MATH140');
  assert.equal(itemText('CHEM135|CHEM131+CHEM134'), 'CHEM135, or CHEM131 and CHEM134');
  const psyc = requiredFor('psychology');
  assert.deepEqual(psyc.codes.PSYC100, { group: 'Gateway courses', item: '' });
  assert.equal(psyc.codes.MATH140.item, 'one of MATH120, MATH136 or MATH140');
  const me = requiredFor('mechanical-engineering');
  assert.ok(me.codes.CHEM131, 'a class inside a pair (CHEM131 + CHEM134) is not dropped');
  assert.equal(requiredFor('individual-studies-program'), null, 'students design their own: no fixed requirements');
});

test('hs prep: score words', () => {
  assert.equal(scoreText('ap', [4, 5]), 'a 4 or 5');
  assert.equal(scoreText('ap', [3, 4, 5]), 'a 3 or higher');
  assert.equal(scoreText('ap', [5]), 'a 5');
  assert.equal(scoreText('ib', [6, 7], 'SL'), 'Standard Level 6 or 7');
  assert.equal(scoreText('ib', [5, 6, 7], 'HL'), 'Higher Level 5 or higher');
});

test('hs prep: AP and IB exams that cover the liked majors’ required classes, from the charts', () => {
  const { exams, noData } = examsForMajors(['computer-science', 'individual-studies-program'], []);
  assert.deepEqual(noData, ['individual-studies-program']);
  const bc = exams.find(x => x.id === 'ap:math-calculus-bc');
  assert.deepEqual(bc.rows.map(r => [r.text, r.codes]), [['a 4 or 5', ['MATH140', 'MATH141']]]);
  assert.equal(bc.oneOf, 'calculus');
  assert.ok(exams.some(x => x.id === 'ap:computer-science-a'));
  assert.ok(!exams.some(x => /subscore/i.test(x.name)), 'the AB subscore is part of the BC exam');
  for (const x of exams) for (const r of x.rows) assert.ok(r.codes.every(c => requiredFor('computer-science').codes[c]), `${x.name} only lists required classes`);
  const chem = examsForMajors(['biological-sciences'], []).exams.find(x => x.id === 'ap:chemistry');
  assert.equal(examSummary(chem), 'a 4 covers CHEM131 and CHEM132; a 5 adds CHEM271');
  const bio = examsForMajors(['psychology'], []).exams.find(x => x.id === 'ap:biology');
  assert.deepEqual(hitText(bio.majors[0].hits), ['BSCI170 and BSCI171 (needed: one of BSCI170 or BSCI171)']);
});

test('hs prep: suggestions skip what you take, its AB/BC twin, and repeats; and stay AP or IB like you', () => {
  const taken = [{ kind: 'ap', exam: 'ap:math-calculus-bc', score: '' }];
  const { exams } = examsForMajors(['computer-science', 'psychology'], taken);
  assert.equal(exams.find(x => x.id === 'ap:math-calculus-bc').taken.exam, 'ap:math-calculus-bc');
  assert.deepEqual(Object.keys(coveredByTaken(exams)).sort(), ['MATH140', 'MATH141']);
  const next = pickNext(exams).map(x => x.id);
  assert.ok(!next.includes('ap:math-calculus-ab'), 'AB or BC, not both');
  assert.ok(next.every(id => id.startsWith('ap:')), 'only AP for an AP student');
  assert.ok(next.includes('ap:computer-science-a'));
  // A low score covers nothing, so the class is still open.
  const low = examsForMajors(['computer-science'], [{ kind: 'ap', exam: 'ap:computer-science-a', score: '3' }]).exams.find(x => x.id === 'ap:computer-science-a');
  assert.deepEqual(low.covers, []);
  const five = examsForMajors(['computer-science'], [{ kind: 'ap', exam: 'ap:computer-science-a', score: '5' }]).exams.find(x => x.id === 'ap:computer-science-a');
  assert.deepEqual(five.covers, ['CMSC131']);
});
