import test from 'node:test';
import assert from 'node:assert/strict';
import { checkIn, snapshot, sinceLast, trackerCounts, closingSoon } from '../shared/checkin.js';

const job = (stage, extra = {}) => ({ title: 'Analyst', stage, updatedAt: '2026-11-20T15:00:00Z', ...extra });
const today = '2026-12-06';
const row = (r, id) => r.rows.find(x => x.id === id);

test('a brand-new visitor: everything not started, with where to go', () => {
  const r = checkIn({ today, dream: null, resume: null, readiness: [], tracker: {}, plan: null, reminders: null, contact: false });
  assert.equal(r.done, 1); // reminders: nothing to remind about is fine
  assert.equal(row(r, 'dream').status, 'todo');
  assert.equal(row(r, 'dream').href, '/plan/dream-job');
  assert.equal(row(r, 'apps').href, '/launch/jobs');
  assert.equal(r.adjust, null);
});

test('resume, readiness and deadlines say what to update and why', () => {
  const dream = { code: '15-2051.00', title: 'Data Scientists' };
  const tracker = { a: job('saved', { deadline: '2026-12-15', title: 'Data Intern' }), b: job('applied', { appliedAt: '2026-12-01T15:00:00Z' }), c: job('interviewing', { appliedAt: '2026-11-25T15:00:00Z' }) };
  const r = checkIn({ today, dream, resume: { score: 72, at: '2026-08-01T12:00:00Z', target: 'Data Scientists' }, readiness: [{ d: '2026-09-01', score: 40 }, { d: '2026-12-01', score: 55 }], tracker, plan: null, reminders: null, contact: false });
  assert.equal(row(r, 'resume').status, 'update');
  assert.match(row(r, 'resume').text, /Scored 72 out of 100 on Aug 1\. That was before the last 90 days\./);
  assert.equal(row(r, 'ready').status, 'done');
  assert.equal(row(r, 'ready').text, '55% on Dec 1, up from 40% on Sep 1.');
  assert.equal(row(r, 'apps').status, 'update');
  assert.match(row(r, 'apps').text, /^2 applications, 1 interviewing; 1 saved\. 1 saved job closes in the next 14 days: Data Intern \(Dec 15\)\.$/);
  assert.equal(row(r, 'remind').status, 'todo');
  assert.match(row(r, 'remind').text, /1 saved job has a deadline ahead/);
  // Resume checked against a different job.
  assert.match(checkIn({ today, dream, resume: { score: 90, at: '2026-12-01T12:00:00Z', target: 'Nurses' }, readiness: [], tracker: {}, plan: null }).rows.find(x => x.id === 'resume').text, /against Nurses, not your dream job/);
});

test('the plan: behind your number, and an offer to adjust it to what you keep', () => {
  const tracker = {
    a: job('applied', { appliedAt: '2026-11-17T15:00:00Z' }), b: job('applied', { appliedAt: '2026-11-18T15:00:00Z' }),
    c: job('applied', { appliedAt: '2026-11-24T15:00:00Z' }), d: job('applied', { appliedAt: '2026-12-02T15:00:00Z' }),
  };
  const r = checkIn({ today, dream: null, resume: null, readiness: [], tracker, plan: { start: '2026-11-16', goal: 5 }, reminders: 2, contact: true });
  const p = row(r, 'plan');
  assert.equal(p.status, 'update');
  assert.equal(p.text, 'Week 3 of 13: 4 of the 15 you aimed for by this week, 11 short.');
  assert.deepEqual(r.adjust, { from: 5, to: 2, weeks: 2, average: 1.5 });
  assert.equal(row(r, 'remind').text, '2 emails scheduled.');
  // On pace: no offer to change a number you're keeping.
  assert.equal(checkIn({ today, dream: null, tracker, plan: { start: '2026-11-16', goal: 2 } }).adjust, null);
});

test('saved check-ins say what changed', () => {
  const s = { today, dream: { code: 'x' }, resume: { score: 70 }, readiness: [{ d: today, score: 50 }], tracker: { a: job('applied'), b: job('interviewing'), c: job('saved') } };
  const now = snapshot(s);
  assert.deepEqual(now, { d: today, dream: 'x', readiness: 50, resume: 70, applied: 2, interviewing: 1, offer: 0, saved: 1 });
  const prev = { ...now, d: '2026-11-20', applied: 0, interviewing: 0, readiness: 40, resume: 70 };
  assert.deepEqual(sinceLast(prev, now), ['Applications: 0 → 2', 'Interviewing: 0 → 1', 'Readiness: 40% → 50%']);
  assert.deepEqual(sinceLast({ ...prev, dream: 'other' }, now), ['Applications: 0 → 2', 'Interviewing: 0 → 1']); // readiness was for another job
  assert.deepEqual(sinceLast(null, now), []);
  assert.deepEqual(trackerCounts({}), { saved: 0, applied: 0, interviewing: 0, offer: 0, total: 0 });
  assert.equal(closingSoon({ a: job('saved', { deadline: '2026-12-31' }) }, today).length, 0); // 25 days out
});
