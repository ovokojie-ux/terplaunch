import test from 'node:test';
import assert from 'node:assert/strict';
import { CAREER_FAIRS, fairFits, weekdayOf } from '../shared/data/careerFairs.js';
import { CLEARANCE_TIMES } from '../shared/data/clearanceTimes.js';
import { datesOnPage, newDates, pageLines } from '../scripts/data/fairs.js';
import { easternIso } from '../shared/time.js';

const fair = id => CAREER_FAIRS.find(f => f.id === id);

test('fairs: who each fits', () => {
  assert.equal(fairFits(fair('spring-fair'), {}), true, 'all-campus fair fits everyone');
  assert.equal(fairFits(fair('computer-science'), { majorName: 'Computer Science' }), true);
  assert.equal(fairFits(fair('computer-science'), { majorName: 'Finance', families: ['swe'] }), false, 'CS-only fair: a finance major doesn’t fit even wanting software jobs');
  assert.equal(fairFits(fair('computer-science'), { families: ['swe'] }), true, 'no major on file: the kind of job decides');
  assert.equal(fairFits(fair('education-expo'), { families: ['education'] }), true);
  assert.equal(fairFits(fair('education-expo'), { majorName: 'Physics' }), false);
  assert.equal(fairFits(fair('psychology-night'), { majorName: 'Psychology' }), true);
});

test('fairs: dates are real dates and the page’s weekday slip is caught', () => {
  for (const f of CAREER_FAIRS) {
    if (f.start) assert.match(f.start, /^\d{4}-\d{2}-\d{2}$/, f.id);
    if (f.from) assert.match(f.from, /^\d{2}:\d{2}$/, f.id);
  }
  assert.equal(weekdayOf('2027-02-25'), 'Thursday');
  assert.equal(weekdayOf('2027-04-27'), 'Tuesday', 'UMD’s page says Thursday; it’s a Tuesday');
  assert.ok(!fair('health-professions').pageSays.startsWith(weekdayOf('2027-04-27')));
  assert.equal(easternIso('2027-02-18', '12:00'), '2027-02-18T17:00:00.000Z', 'EST');
  assert.equal(easternIso('2027-04-27', '14:30'), '2027-04-27T18:30:00.000Z', 'EDT');
});

test('fair page check reads dates and lists new ones', () => {
  const lines = pageLines('<h3>Fair</h3><p>February 25&ndash;26, 2027, 11 am</p><p>Thursday,</p><p>April 27, 2027, 2:30 p.m.</p><p>Registration opens Wednesday, January 27, 2027</p>'.replace('&ndash;', '–'));
  const found = datesOnPage(lines);
  assert.deepEqual(found.map(d => d.iso), ['2027-02-25', '2027-04-27', '2027-01-27']);
  assert.deepEqual(newDates(found).map(d => d.iso), ['2027-01-27']);
});

test('clearance times are the report’s numbers', () => {
  const t = CLEARANCE_TIMES;
  assert.deepEqual([t.topSecret.allCases, t.topSecret.fastest90, t.topSecret.goal], [82, 67, 45]);
  assert.deepEqual([t.secret.allCases, t.secret.fastest90, t.secret.goal], [57, 49, 15]);
});

test('timed fairs get a timed Google Calendar link (12–6 p.m. Eastern)', async () => {
  const { googleTimedUrl } = await import('../shared/share.js');
  const { easternIso } = await import('../shared/time.js');
  const u = new URL(googleTimedUrl({ title: 'Computer Science Career & Internship Fair', startsAt: easternIso('2027-02-18', '12:00'), endsAt: easternIso('2027-02-18', '18:00') }));
  assert.equal(u.searchParams.get('dates'), '20270218T170000Z/20270218T230000Z');
  assert.equal(new URL(googleTimedUrl({ title: 'x', startsAt: '2027-02-18T17:00:00Z' })).searchParams.get('dates'), '20270218T170000Z/20270218T180000Z');
});
