import test from 'node:test';
import assert from 'node:assert/strict';
import { planWeeks, mondayOf, weekOf, appliedDay, appliedByWeek, planProgress, placeItems, jobSearchDate, WEEKS } from '../shared/searchPlan.js';

const t = (stage, appliedAt, updatedAt = appliedAt || '2026-11-20T15:00:00Z') => ({ stage, appliedAt, updatedAt });

test('13 weeks, Monday to Sunday, from the week you start', () => {
  assert.equal(mondayOf('2026-12-06'), '2026-11-30'); // a Sunday
  assert.equal(mondayOf('2026-11-30'), '2026-11-30');
  const w = planWeeks('2026-12-03');
  assert.equal(w.length, WEEKS);
  assert.deepEqual(w[0], { n: 1, from: '2026-11-30', to: '2026-12-06' });
  assert.deepEqual(w[12], { n: 13, from: '2027-02-22', to: '2027-02-28' });
  assert.equal(weekOf(w, '2026-12-07'), 2);
  assert.equal(weekOf(w, '2027-03-01'), null);
});

test('when you applied: the Applied date, else the last change once past Applied', () => {
  assert.equal(appliedDay(t('saved', null)), null);
  assert.equal(appliedDay(t('applied', '2026-12-02T15:00:00Z')), '2026-12-02');
  assert.equal(appliedDay(t('interviewing', null, '2026-12-03T15:00:00Z')), '2026-12-03');
  assert.equal(appliedDay(t('closed', null)), null);
});

test('progress against your own weekly number', () => {
  const weeks = planWeeks('2026-11-23');
  const tracker = { a: t('applied', '2026-11-24T15:00:00Z'), b: t('interviewing', '2026-11-25T15:00:00Z'), c: t('applied', '2026-12-03T15:00:00Z'), d: t('saved', null), e: t('applied', '2026-11-10T15:00:00Z') };
  assert.deepEqual(appliedByWeek(weeks, tracker).counts.slice(0, 3), [2, 1, 0]);
  const p = planProgress(weeks, '2026-12-06', tracker, 3);
  assert.equal(p.week, 2);
  assert.equal(p.thisWeek, 1);
  assert.equal(p.total, 3);
  assert.equal(p.before, 1);
  assert.equal(p.aim, 6);
  assert.equal(p.short, 3);
  assert.equal(p.weeksMet, 0);
  const none = planProgress(weeks, '2026-12-06', tracker, null);
  assert.equal(none.aim, null);
  assert.equal(none.short, null);
  assert.equal(planProgress(weeks, '2026-11-01', tracker, 3).week, 0); // not started yet
  assert.equal(planProgress(weeks, '2027-04-01', tracker, 3).week, WEEKS + 1); // over
});

test('dates land in their weeks; only job-search registrar dates', () => {
  const weeks = planWeeks('2026-11-30');
  const placed = placeItems(weeks, [{ date: '2026-12-11', title: 'B', order: 2 }, { date: '2026-12-11', title: 'A', order: 1 }, { date: '2026-12-01', title: 'C' }, { date: '2027-06-01', title: 'late' }]);
  assert.deepEqual(placed[0].items.map(i => i.title), ['C']);
  assert.deepEqual(placed[1].items.map(i => i.title), ['A', 'B']);
  assert.equal(placed.flatMap(w => w.items).length, 3);
  assert.equal(jobSearchDate({ name: 'Last day of classes' }), true);
  assert.equal(jobSearchDate({ name: 'Last day to apply for May 2027 graduation' }), true);
  assert.equal(jobSearchDate({ name: 'Last day to withdraw from all courses with 0% refund' }), false);
  assert.equal(jobSearchDate({ name: 'General registration' }), false);
});
