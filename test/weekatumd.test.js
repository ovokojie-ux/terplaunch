import test from 'node:test';
import assert from 'node:assert/strict';
import { campusTime, eventWeek, fitEvents, weekFacts } from '../shared/weekAtUmd.js';

test('week at UMD: times are College Park time', () => {
  assert.deepEqual(campusTime('2026-12-07T13:00:00Z'), { day: 'M', minutes: 8 * 60, date: '2026-12-07' });
  assert.deepEqual(campusTime('2027-07-06T00:30:00Z'), { day: 'M', minutes: 20 * 60 + 30, date: '2027-07-05' }, 'summer time, and the evening before in UTC terms');
  assert.equal(campusTime('nope'), null);
});

test('week at UMD: events come from this week on a weekday, next week on a weekend', () => {
  assert.equal(eventWeek(new Date('2026-12-06T15:00:00Z')).monday, '2026-12-07', 'Sunday → next week');
  assert.equal(eventWeek(new Date('2026-12-09T15:00:00Z')).monday, '2026-12-07', 'Wednesday → this week');
  assert.equal(eventWeek(new Date('2026-12-12T15:00:00Z')).friday, '2026-12-18', 'Saturday → next week');
  assert.equal(eventWeek(new Date('2026-12-07T03:00:00Z')).monday, '2026-12-07', 'late Sunday night on campus is still Sunday');
});

test('week at UMD: events fit around classes, one day at a time', () => {
  const week = { monday: '2026-12-07', friday: '2026-12-11' };
  const blocks = [{ day: 'Tu', start: 14 * 60, end: 15 * 60 }];
  const ev = (id, start, end, extra = {}) => ({ id, name: `Event ${id}`, startsAt: start, endsAt: end, ...extra });
  const list = [
    ev('clash', '2026-12-08T19:30:00Z', '2026-12-08T20:30:00Z'),        // Tu 2:30–3:30pm: overlaps the class
    ev('ok', '2026-12-08T21:00:00Z', '2026-12-08T22:00:00Z'),           // Tu 4–5pm
    ev('cs', '2026-12-08T23:00:00Z', '2026-12-09T00:00:00Z', { organization: 'Computer Science Club' }), // Tu 6–7pm
    ev('third', '2026-12-08T13:00:00Z', '2026-12-08T14:00:00Z'),        // Tu 8–9am: a third on Tuesday
    ev('late', '2026-12-09T03:30:00Z', '2026-12-09T04:30:00Z'),         // Tu 10:30pm: too late
    ev('long', '2026-12-10T14:00:00Z', '2026-12-10T22:00:00Z'),         // 8 hours
    ev('weekend', '2026-12-12T16:00:00Z', '2026-12-12T17:00:00Z'),
    ev('nextweek', '2026-12-14T16:00:00Z', '2026-12-14T17:00:00Z'),
    ev('overlapsOk', '2026-12-08T21:30:00Z', '2026-12-08T22:30:00Z'),   // overlaps "ok"
  ];
  const got = fitEvents(list, blocks, { week, keywords: ['computer science'] });
  assert.deepEqual(got.map(e => e.id), ['third', 'cs'], 'two a day at most: the keyword match, then the earliest; no clash; shown in time order');
  assert.deepEqual(got.find(e => e.id === 'cs').match, ['computer science']);
  assert.equal(got[0].start, 8 * 60);
  assert.deepEqual(fitEvents(list.filter(e => e.id !== 'third'), blocks, { week, keywords: ['computer science'] }).map(e => e.id), ['ok', 'cs'], 'an event overlapping a chosen one is skipped');
  assert.deepEqual(fitEvents(null, blocks, { week }), []);
});

test('week at UMD: the week in numbers', () => {
  const f = weekFacts([{ day: 'M', start: 600, end: 650 }, { day: 'M', start: 780, end: 830 }, { day: 'W', start: 540, end: 615 }]);
  assert.deepEqual(f, { inClass: 175, days: 2, earliest: 540, latest: 830, longest: { day: 'M', minutes: 230 } });
  assert.deepEqual(weekFacts([]), { inClass: 0, days: 0, earliest: null, latest: null, longest: null });
});
