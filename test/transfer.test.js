import test from 'node:test';
import assert from 'node:assert/strict';
import { entryTerms, termById, deadlineState, transferChecklist, cleanTransfer, campusToday, niceDay } from '../shared/transfer.js';
import { MTAP_COLLEGES } from '../shared/data/transfer.js';

const DEC6 = new Date('2026-12-06T15:00:00Z');
const item = (list, id) => list.find(x => x.id === id);

test('transfer: the next semesters, with spring deadlines in the year before', () => {
  const t = entryTerms(DEC6);
  assert.deepEqual(t.map(x => x.label), ['Spring 2027', 'Fall 2027', 'Spring 2028', 'Fall 2028']);
  assert.deepEqual([t[0].earlyAction, t[0].regular], ['2026-08-01', '2026-11-15'], 'spring: August 1 and November 15 of the year before');
  assert.deepEqual([t[1].earlyAction, t[1].regular], ['2027-03-01', '2027-06-01'], 'fall: March 1 and June 1');
  assert.equal(t[1].mtap, '2026-11-15', 'fall entry: MTAP by November 15, before your last (spring) semester');
  assert.equal(t[2].mtap, '2027-06-01', 'spring entry: MTAP by June 1, before your last (fall) semester');
  assert.equal(entryTerms(new Date('2027-01-25T15:00:00Z'))[0].label, 'Fall 2027', 'a semester that already started is not offered');
  assert.equal(termById('fall-2027').label, 'Fall 2027');
  assert.equal(termById('summer-2027'), null);
});

test('transfer: dates are College Park days', () => {
  assert.equal(campusToday(new Date('2027-03-02T03:00:00Z')), '2027-03-01', '10pm on March 1 in College Park');
  assert.equal(niceDay('2027-03-01'), 'March 1, 2027');
  const fall = termById('fall-2027');
  assert.deepEqual(deadlineState(fall, '2027-03-01'), { state: 'early', days: 0 }, 'the deadline day still counts');
  assert.deepEqual(deadlineState(fall, '2027-03-02'), { state: 'regular', days: 91 });
  assert.equal(deadlineState(fall, '2027-06-02').state, 'late');
});

test('transfer: the checklist follows your answers', () => {
  const mc = 'Montgomery College';
  let c = transferChecklist({ college: mc, credits: 20, inProgress: 12, gpa: 3.4, english: true, term: 'fall-2027' }, DEC6);
  assert.equal(item(c, 'credits').status, 'done');
  assert.equal(item(c, 'english').status, 'done');
  assert.equal(item(c, 'math').status, 'todo');
  assert.ok(item(c, 'hs'), 'under 30 credits: send the high school transcript');
  assert.match(item(c, 'deadline').title, /March 1, 2027/);
  assert.match(item(c, 'deadline').text, /85 days from now/);
  assert.equal(item(c, 'mtap').status, 'warn', 'MTAP for fall 2027 closed on November 15, 2026');
  assert.match(item(c, 'mtap').text, /soonest semester is Spring 2028: apply to MTAP by June 1, 2027/);

  c = transferChecklist({ college: mc, credits: 40, gpa: 2.8, term: 'spring-2028' }, DEC6);
  assert.equal(item(c, 'hs'), undefined);
  assert.equal(item(c, 'mtap').status, 'warn', 'a GPA under 3.0 is flagged');
  assert.match(item(c, 'mtap').text, /yours is 2\.80/);
  assert.match(item(c, 'mtap').text, /early action \(August 1, 2027\)/);

  c = transferChecklist({ college: 'four-year', credits: 8, inProgress: 3, term: 'spring-2027' }, DEC6);
  assert.equal(item(c, 'credits').status, 'warn');
  assert.match(item(c, 'credits').text, /1 more credit to apply/);
  assert.equal(item(c, 'deadline').status, 'warn');
  assert.match(item(c, 'deadline').text, /rolling, space-available/);
  assert.match(item(c, 'mtap').title, /isn’t for you/);

  c = transferChecklist({ credits: 6, inProgress: 9 }, DEC6);
  assert.equal(item(c, 'credits').status, 'todo', '12 once this term is done');
  assert.match(item(c, 'deadline').title, /Pick the semester/);
});

test('transfer: answers are cleaned', () => {
  assert.deepEqual(cleanTransfer({ college: 'Nowhere', credits: '-3', gpa: '5', english: 'yes', term: 'fall-27', major: 7 }),
    { college: '', credits: null, inProgress: null, gpa: 4, english: false, math: false, term: '', major: '' });
  assert.equal(cleanTransfer({ college: MTAP_COLLEGES[0] }).college, 'Anne Arundel Community College');
  assert.equal(cleanTransfer({ credits: '15.25' }).credits, 15.3);
  assert.equal(MTAP_COLLEGES.length, 13);
});
