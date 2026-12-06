import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeFourYear, decodeFourYear, fourYearFromHash, cleanFourYear, encodeSchedule, decodeSchedule, googleDayUrl, datesIcs, toBase64Url } from '../shared/share.js';

const PLAN = {
  major: 'computer-science', option: '', majorName: 'Computer Science',
  interests: ['machine learning', 'music'], career: { code: '15-1252.00', title: 'Software Developers' },
  exams: [{ kind: 'ap', exam: 'ap:calculus-bc', score: '5' }, { kind: 'ib', exam: 'ib:physics-physics', level: 'HL', score: '6' }, { kind: 'ap', exam: '', score: '' }],
  college: [{ name: 'PSY 101, Montgomery College — “intro”', credits: 3, code: 'PSYC100' }, { name: '', credits: 3, code: '' }],
  swaps: { '2:3': 'CMSC320', '1:1': 'not a code' },
};

test('share: a four-year plan survives the link (unicode too), and only clean answers come back', () => {
  const code = encodeFourYear(PLAN);
  assert.match(code, /^[A-Za-z0-9_-]+$/, 'safe in an address');
  const back = fourYearFromHash(`#plan=${code}`);
  assert.equal(back.major, 'computer-science');
  assert.deepEqual(back.career, PLAN.career);
  assert.equal(back.exams.length, 2, 'the empty exam row is dropped');
  assert.equal(back.exams[1].level, 'HL');
  assert.equal(back.college.length, 1);
  assert.equal(back.college[0].name, 'PSY 101, Montgomery College — “intro”');
  assert.deepEqual(back.swaps, { '2:3': 'CMSC320' });
  assert.equal(back.majorName, undefined, 'names are looked up again, not trusted from the link');
});

test('share: broken or hostile links give nothing or safe values', () => {
  assert.equal(fourYearFromHash(''), null);
  assert.equal(fourYearFromHash('#plan=%%%'), null);
  assert.equal(decodeFourYear('bm90IGpzb24'), null);
  assert.equal(decodeFourYear(toBase64Url(JSON.stringify({ major: '../../etc' }))), null);
  const c = cleanFourYear({ major: 'psychology', interests: Array(20).fill('x').map((x, i) => `${x}${i}`), exams: [{ kind: 'ap', exam: 'ib:biology', score: '5' }], career: { code: 'DROP TABLE', title: 'x' }, college: [{ name: '<script>', credits: 99 }] });
  assert.equal(c.interests.length, 8);
  assert.equal(c.exams.length, 0, 'an IB exam id under AP is refused');
  assert.equal(c.career, null);
  assert.equal(c.college[0].credits, 6);
});

test('share: a schedule link holds only the term, classes and sections', () => {
  const s = encodeSchedule({ term: '202701', courses: ['CMSC131', 'MATH140', 'ENGL101'], picks: { CMSC131: '0101', MATH140: '0201' } });
  assert.equal(s, '202701:CMSC131.0101,MATH140.0201,ENGL101');
  assert.deepEqual(decodeSchedule(s), { term: '202701', courses: ['CMSC131', 'MATH140', 'ENGL101'], picks: { CMSC131: '0101', MATH140: '0201' } });
  assert.deepEqual(decodeSchedule('202701:cmsc131.fc01,CMSC131.0102,bad'), { term: '202701', courses: ['CMSC131'], picks: { CMSC131: 'FC01' } });
  assert.equal(decodeSchedule('2027:CMSC131'), null);
  assert.equal(encodeSchedule({ term: '202701', courses: [] }), '');
});

test('share: calendar entries for dates', () => {
  const url = new URL(googleDayUrl({ title: 'UMD: Last day of classes', from: '2026-12-11' }));
  assert.equal(url.searchParams.get('dates'), '20261211/20261212', 'all day: the end is the next day');
  assert.equal(new URL(googleDayUrl({ title: 'Finals', from: '2026-12-14', to: '2026-12-19' })).searchParams.get('dates'), '20261214/20261220');
  const ics = datesIcs([
    { id: 'a', title: 'Drop deadline; with W', from: '2026-12-10' },
    { id: 'b', title: 'Career fair', startsAt: '2026-12-09T20:00:00Z', endsAt: '2026-12-09T22:00:00Z' },
    { id: 'c', title: 'no date' },
  ], { now: new Date('2026-12-06T12:00:00Z') });
  assert.match(ics, /DTSTART;VALUE=DATE:20261210\r\nDTEND;VALUE=DATE:20261211/);
  assert.match(ics, /SUMMARY:Drop deadline\\; with W/);
  assert.match(ics, /DTSTART:20261209T200000Z\r\nDTEND:20261209T220000Z/);
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 2);
});
