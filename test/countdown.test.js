// Countdown badges on events: calendar days, not 24-hour blocks, and ongoing programs are set apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { countdown, isOngoing } from '../shared/countdown.js';

const now = new Date(2027, 0, 25, 20, 0); // Mon Jan 25, 8 p.m. local
const at = (d, h = 12) => new Date(2027, 0, d, h).toISOString();

test('countdown labels', () => {
  assert.deepEqual(countdown(at(25, 22), null, now), { text: 'Today', tone: 'soon' });
  assert.deepEqual(countdown(at(26, 9), null, now), { text: 'Tomorrow', tone: 'soon' }, 'tomorrow morning is under 24 hours away but still tomorrow');
  assert.equal(countdown(at(29), null, now).text, 'in 4 days');
  assert.equal(countdown(at(25 + 13), null, now).text, 'in 13 days');
  assert.equal(countdown(at(25 + 21), null, now).text, 'in 3 weeks');
  assert.equal(countdown(new Date(2027, 5, 1).toISOString(), null, now).text, 'in 4 months');
  assert.deepEqual(countdown(at(25, 19), at(25, 21), now), { text: 'Happening now', tone: 'now' });
  assert.equal(countdown(at(25, 10), at(25, 11), now), null, 'over');
  assert.equal(countdown(at(24), null, now), null, 'started yesterday with no end: over');
  assert.equal(countdown('not a date', null, now), null);
});

test('ongoing programs', () => {
  assert.equal(isOngoing(new Date(2026, 7, 31).toISOString(), new Date(2027, 4, 1).toISOString(), now), true);
  assert.equal(isOngoing(at(25, 9), at(25, 23), now), false, 'started today: listed under today');
  assert.equal(isOngoing(at(20), at(21), now), false, 'already over');
  assert.equal(isOngoing(at(20), null, now), false);
});
