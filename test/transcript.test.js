import test from 'node:test';
import assert from 'node:assert/strict';
import { readTranscript } from '../shared/transcript.js';
import { lookup } from '../shared/examCredit.js';

const exams = r => r.exams.map(e => [e.exam, e.score, e.level].filter(v => v !== undefined));

test('AP score report: scores, several exams on one row, dates ignored, best retake kept', () => {
  const r = readTranscript(`College Board AP Scores
2023 | Biology 4 | Human Geography 5
05/2024 | Calculus BC 5 | Calculus AB Subscore 5 | English Language and Composition 3
2024 | United States History 2
2025 | United States History 4
AP Scholar with Distinction`);
  assert.deepEqual(exams(r), [
    ['ap:biology', 4], ['ap:geography-human', 5], ['ap:math-calculus-bc', 5],
    ['ap:math-calculus-bc-w-ab-subscore', 5], ['ap:english-language-and-composition', 3], ['ap:history-united-states', 4],
  ]);
  assert.equal(r.grades.length, 0);
  assert.equal(r.classes.length, 0);
  // Every exam it finds is one UMD's chart knows.
  for (const e of r.exams) assert.ok(lookup(e), e.exam);
});

test('IB results: level read from the line, core (TOK, EE) and totals skipped', () => {
  const r = readTranscript(`International Baccalaureate Diploma Programme
Results, May 2024 session
BIOLOGY HL 6
ENGLISH A: Literature HL 5
Mathematics: analysis and approaches SL 7
SPANISH B SL 6
History of the Americas HL 5
THEORY OF KNOWLEDGE B
EXTENDED ESSAY A
Total points 38`);
  assert.deepEqual(exams(r), [
    ['ib:biology', 6, 'HL'], ['ib:english-a-literature-english', 5, 'HL'], ['ib:analysis-approaches-mathematics', 7, 'SL'],
    ['ib:spanish-all-exam-types-spanish', 6, 'SL'], ['ib:history-americas-history', 5, 'HL'],
  ]);
  assert.ok(r.exams.every(e => e.levelGuessed === false));
  assert.equal(r.grades.length, 0);
});

test('high school transcript: AP class grades are told apart from exam scores', () => {
  const r = readTranscript(`Springfield High School Official Transcript
Grade Level 11
AP Biology A 1.0
AP Calculus BC 98 1.00
AP English Lang & Comp A- 1.0
Honors Chemistry B+ 1.0
Pre-AP Biology A 1.0
English 11 A 1.0
AP Statistics 4`);
  assert.deepEqual(r.grades.map(g => [g.exam, g.grade]), [
    ['ap:biology', 'A'], ['ap:math-calculus-bc', '98'], ['ap:english-language-and-composition', 'A-'],
  ]);
  // A real score on the same transcript is still a score.
  assert.deepEqual(exams(r), [['ap:statistics', 4]]);
  // Ordinary and honors classes aren't AP anything, and high school course credit isn't college credit.
  assert.equal(r.classes.length, 0);
});

test('a class grade for an exam that also has a score is dropped (the score is what counts)', () => {
  const r = readTranscript('AP Biology A 1.0\nAP Biology 5');
  assert.deepEqual(exams(r), [['ap:biology', 5]]);
  assert.equal(r.grades.length, 0);
});

test('college transcript: classes, credits, grades, and which grades earn credit', () => {
  const r = readTranscript(`MONTGOMERY COLLEGE
Unofficial Transcript
Fall 2023
PSY 101 INTRO TO PSYCHOLOGY 3.00 3.00 A 12.00
MATH 181 CALCULUS I 4.00 4.00 B+ 13.20
ENGL 101 3.0 D
HIST 201 A History of Things 3.00 W
CHEM 132 Principles of Chemistry I 4.00 F
SP 2024 Term GPA 3.5`);
  assert.equal(r.school, 'Montgomery College');
  assert.deepEqual(r.classes.map(c => [c.name, c.credits, c.grade, c.earns]), [
    ['PSY 101 Intro to Psychology, Montgomery College', 3, 'A', true],
    ['MATH 181 Calculus I, Montgomery College', 4, 'B+', true],
    ['ENGL 101, Montgomery College', 3, 'D', true],
    ['HIST 201 A History of Things, Montgomery College', 3, 'W', false],
    ['CHEM 132 Principles of Chemistry I, Montgomery College', 4, 'F', false],
  ]);
  assert.match(r.classes[2].note, /Maryland public college/);
  assert.equal(r.exams.length, 0);
});

test('dual enrollment on a high school transcript: kept, with college credits guessed', () => {
  const r = readTranscript(`Springfield High School
DE PSY 101 Intro to Psychology A 1.0 Montgomery College
ENG 1234 English 10 A 1.0`);
  assert.equal(r.classes.length, 1);
  assert.equal(r.classes[0].grade, 'A');
  assert.equal(r.classes[0].credits, 3);
  assert.equal(r.classes[0].creditsGuessed, true);
  assert.equal(r.classes[0].name, 'PSY 101 Intro to Psychology, Montgomery College');
  // "College Board" on a score report is not a college.
  assert.equal(readTranscript('College Board AP Scores\nBiology 4').school, '');
});

test('typed shorthand: nicknames, punctuation, IB guessed from the score', () => {
  const r = readTranscript('Calc BC 5\nAPUSH 4\nLang 3\nPsych - 5\nstats: 4\nBio HL 7\nChemistry 6');
  assert.deepEqual(exams(r), [
    ['ap:math-calculus-bc', 5], ['ap:history-united-states', 4], ['ap:english-language-and-composition', 3],
    ['ap:psychology', 5], ['ap:statistics', 4], ['ib:biology', 7, 'HL'], ['ib:chemistry', 6, 'HL'],
  ]);
  assert.equal(r.exams.at(-1).levelGuessed, true);
});

test('noise: random text, years and grade levels never become scores', () => {
  const r = readTranscript('Biology club president 2023\nI got a 5 on the test\nGrade 9 Chemistry\nWorld History notes page 3 of 4');
  assert.deepEqual(r.exams, []);
  assert.deepEqual(r.classes, []);
  assert.deepEqual(readTranscript('').exams, []);
  assert.deepEqual(readTranscript(null).classes, []);
});
