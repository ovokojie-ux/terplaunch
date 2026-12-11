// The semester schedule builder: times, conflicts, the schedule maker, the calendar file,
// the registrar's dates, and the /api/schedule endpoints.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { toMinutes, fromMinutes, parseDays, sectionBlocks, untimed, clash, conflicts, generate, fill, rankCandidates, sectionFilteredOut, scheduleIcs, SORTS } from '../shared/schedule.js';

const T = await import('../server/data/testudo.js');
const D = await import('../server/data/termDates.js');
const { getDb } = await import('../server/db.js');
const { createApp } = await import('../server/index.js');
const fx = name => fs.readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

const sec = (section, meetings, extra = {}) => ({ section, instructors: extra.instructors || ['Pat Lee'], seats: 30, open: 10, delivery: 'f2f', meetings, ...extra });
const M = (days, start, end, type) => ({ days, start, end, building: 'IRB', room: '0324', ...(type ? { type } : {}) });

test('times and days', () => {
  assert.equal(toMinutes('10:00am'), 600);
  assert.equal(toMinutes('12:30pm'), 750);
  assert.equal(toMinutes('12:00am'), 0);
  assert.equal(toMinutes('TBA'), null);
  assert.equal(fromMinutes(810), '1:30pm');
  assert.deepEqual(parseDays('MTuWThF'), ['M', 'Tu', 'W', 'Th', 'F']);
  assert.deepEqual(parseDays('TuTh'), ['Tu', 'Th']);
  const s = sec('0101', [M('MWF', '10:00am', '10:50am'), M('Tu', '2:00pm', '3:15pm', 'Discussion'), { note: 'Class time/details on ELMS' }]);
  assert.equal(sectionBlocks(s).length, 4);
  assert.equal(sectionBlocks(s).find(b => b.day === 'Tu').type, 'Discussion');
  assert.equal(untimed(s).length, 1);
});

test('conflicts: overlapping times on the same day, not touching ones', () => {
  const a = sec('0101', [M('MWF', '10:00am', '10:50am')]);
  const b = sec('0201', [M('MW', '10:30am', '11:45am')]);
  const c = sec('0301', [M('MWF', '10:50am', '11:40am')]); // starts as a ends: fine
  assert.ok(clash(a, b));
  assert.equal(clash(a, c), null);
  const courses = [{ id: 'AAA100', sections: [a] }, { id: 'BBB200', sections: [b] }];
  const found = conflicts(courses, { AAA100: '0101', BBB200: '0201' });
  assert.equal(found.length, 2); // Monday and Wednesday
  assert.deepEqual(found[0], { a: 'AAA100', b: 'BBB200', day: 'M', start: 630, end: 650 });
});

const COURSES = [
  { id: 'MATH140', sections: [sec('0101', [M('MWF', '9:00am', '9:50am')]), sec('0201', [M('MWF', '11:00am', '11:50am')], { instructors: ['Sam Kim'] }), sec('0301', [M('TuTh', '3:30pm', '4:45pm')], { open: 0 })] },
  { id: 'ENGL101', sections: [sec('0101', [M('MWF', '9:00am', '9:50am')]), sec('0102', [M('MWF', '9:00am', '9:50am')], { open: 3 }), sec('0201', [M('TuTh', '9:30am', '10:45am')]), sec('9001', [{ building: 'ONLINE', note: 'Class time/details on ELMS' }], { delivery: 'online' })] },
  { id: 'CMSC131', sections: [sec('0101', [M('MWF', '11:00am', '11:50am'), M('TuTh', '9:30am', '10:20am', 'Discussion')]), sec('0201', [M('MWF', '1:00pm', '1:50pm'), M('TuTh', '11:00am', '11:50am', 'Discussion')])] },
];

test('the schedule maker: no conflicts, filters, pins, skipped sections', () => {
  const r = generate(COURSES);
  assert.ok(r.total > 0 && !r.capped);
  for (const s of r.schedules) assert.equal(conflicts(COURSES, s.picks).length, 0, JSON.stringify(s.picks));
  // Sections at the same times count once; the one with more open seats is picked, the other listed.
  const withMorning = r.schedules.find(s => s.picks.ENGL101 === '0101');
  assert.ok(withMorning);
  assert.deepEqual(withMorning.same.ENGL101, ['0102']);
  assert.ok(!r.schedules.some(s => s.picks.ENGL101 === '0102'));

  // Fridays off: nothing on Friday, so only the online English and Tuesday/Thursday math work.
  const noFri = generate(COURSES.slice(0, 2), { filters: { daysOff: ['F'] } });
  for (const s of noFri.schedules) assert.ok(['0301'].includes(s.picks.MATH140) && ['0201', '9001'].includes(s.picks.ENGL101));
  // ...and with "open seats only" the full math section is out, so nothing fits.
  const none = generate(COURSES.slice(0, 2), { filters: { daysOff: ['F'], openOnly: true } });
  assert.deepEqual(none.empty, ['MATH140']);
  assert.equal(sectionFilteredOut(COURSES[0].sections[2], { openOnly: true }), 'no open seats');

  // A chosen section stays; a skipped one never shows up.
  const pinned = generate(COURSES, { pins: { CMSC131: '0201' }, excludes: { MATH140: ['0101'] } });
  assert.ok(pinned.schedules.length);
  for (const s of pinned.schedules) { assert.equal(s.picks.CMSC131, '0201'); assert.notEqual(s.picks.MATH140, '0101'); }

  // Earliest start and every sort order work.
  for (const s of generate(COURSES, { filters: { earliest: 600 } }).schedules) for (const c of COURSES) for (const b of sectionBlocks(c.sections.find(x => x.section === s.picks[c.id]))) assert.ok(b.start >= 600);
  for (const sort of Object.keys(SORTS)) assert.ok(generate(COURSES, { sort }).schedules.length, sort);
  // GPA sort puts the professor with the higher average first.
  const byGpa = generate(COURSES.slice(0, 1), { sort: 'gpa', gpa: { MATH140: { 'Sam Kim': 3.6, 'Pat Lee': 2.4 } } });
  assert.equal(byGpa.schedules[0].picks.MATH140, '0201');
  assert.equal(byGpa.schedules[0].measures.gpa, 3.6);
});

test('the schedule maker stops early on huge searches instead of freezing', () => {
  const many = Array.from({ length: 6 }, (_, i) => ({ id: `BIG10${i}`, sections: Array.from({ length: 30 }, (_, j) => sec(String(1000 + j), [M(['M', 'Tu', 'W', 'Th', 'F'][j % 5], fromMinutes(480 + (j % 6) * 60 + i * 5), fromMinutes(480 + (j % 6) * 60 + i * 5 + 50))])) }));
  const t = Date.now();
  const r = generate(many, { maxVisit: 20000 });
  assert.ok(r.capped && r.schedules.length > 0);
  assert.ok(Date.now() - t < 3000);
});

test('calendar file: weekly classes from the first to the last day, skipping breaks', () => {
  const dates = { label: 'Spring 2027', firstDay: '2027-01-27', lastDay: '2027-05-11', noClasses: [{ name: 'Spring Break', from: '2027-03-14', to: '2027-03-21' }] };
  const ics = scheduleIcs(COURSES, { MATH140: '0201', ENGL101: '9001', CMSC131: '0101' }, dates, { now: new Date('2026-12-04T12:00:00Z') });
  const lines = ics.split('\r\n');
  for (const l of lines) assert.ok(Buffer.byteLength(l) <= 75, `line too long: ${l}`);
  const flat = ics.replace(/\r\n /g, '');
  assert.equal((flat.match(/BEGIN:VEVENT/g) || []).length, 3); // math, CMSC lecture, CMSC discussion; online English has no time
  // Classes start Wednesday Jan 27; the Tuesday/Thursday discussion's first meeting is Thursday Jan 28.
  assert.match(flat, /SUMMARY:MATH140\r\nDTSTART;TZID=America\/New_York:20270127T110000/);
  assert.match(flat, /SUMMARY:CMSC131 Discussion\r\nDTSTART;TZID=America\/New_York:20270128T093000/);
  assert.match(flat, /RRULE:FREQ=WEEKLY;UNTIL=20270512T035959Z;BYDAY=MO,WE,FR/);
  // Spring break: Monday, Wednesday, Friday of that week are skipped for the MWF class.
  assert.match(flat, /EXDATE;TZID=America\/New_York:20270315T110000,20270317T110000,20270319T110000/);
  assert.match(flat, /BEGIN:VTIMEZONE\r\nTZID:America\/New_York/);
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
});

test("reads the registrar's dates page", () => {
  const html = fx('registrar-dates-spring2027.html');
  const menu = D.parseTermMenu(html);
  assert.deepEqual(menu.slice(0, 2), [{ id: '447', label: 'Spring 2027', term: '202701', selected: true }, { id: '435', label: 'Fall 2026', term: '202608', selected: false }]);
  const d = D.parseTermDates(html);
  assert.equal(d.term, '202701');
  assert.equal(d.firstDay, '2027-01-27');
  assert.equal(d.lastDay, '2027-05-11');
  assert.deepEqual(d.noClasses, [{ name: 'Spring Break', from: '2027-03-14', to: '2027-03-21' }]);
  assert.deepEqual(d.finals, { from: '2027-05-13', to: '2027-05-20' });
  assert.ok(d.events.some(e => /drop a course with a W/i.test(e.name)));
  assert.equal(D.termCode('Fall 2026'), '202608');
});

test('schedule API: sections with PlanetTerp grades (no RateMyProfessors); seats checked live', async () => {
  const pages = { [`${T.SOC}/202701`]: fx('testudo-term.html'), [`${T.SOC}/202701/CMSC`]: fx('testudo-cmsc.html'), [`${T.SOC}/202701/AAST`]: fx('testudo-aast.html') };
  const fetchText = async url => {
    if (pages[url]) return pages[url];
    if (url.includes('/sections?courseIds=')) return url.includes('CMSC') ? fx('testudo-cmsc-sections.html') : fx('testudo-aast-sections.html');
    throw new Error('unexpected ' + url);
  };
  await T.importTerm('202701', { fetchText, minDepts: 2, minCourses: 3 });
  // Grades already saved, so the test never calls PlanetTerp.
  const prof = T.getCourse('CMSC131').sections[0].instructors[0];
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO pt_grades (course_id, summary_json, fetched_at) VALUES (?, ?, ?)').run('CMSC131', JSON.stringify({ from: '202208', to: '202601', professors: [{ name: prof, gpa: 3.12, students: 200 }] }), new Date().toISOString());
  db.prepare('INSERT OR REPLACE INTO pt_grades (course_id, summary_json, fetched_at) VALUES (?, ?, ?)').run('AAST378', 'null', new Date().toISOString());
  db.prepare('INSERT OR REPLACE INTO term_dates (term, label, first_day, last_day, data_json, fetched_at) VALUES (?,?,?,?,?,?)').run('202701', 'Spring 2027', '2027-01-27', '2027-05-11', JSON.stringify(D.parseTermDates(fx('registrar-dates-spring2027.html'))), new Date().toISOString());

  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    const meta = await (await fetch(`${base}/schedule/meta`)).json();
    assert.equal(meta.term, '202701');
    const t = meta.terms.find(x => x.term === '202701');
    assert.equal(t.dates.firstDay, '2027-01-27');
    assert.ok(t.dates.deadlines.some(x => /drop/i.test(x.name)));

    const r = await (await fetch(`${base}/schedule/courses?term=202701&ids=CMSC131,AAST378,ZZZZ999`)).json();
    assert.deepEqual(r.courses.map(c => c.id), ['CMSC131', 'AAST378']);
    assert.deepEqual(r.missing, ['ZZZZ999']);
    const p = r.courses[0].sections[0].people[0];
    assert.equal(p.name, prof);
    assert.equal(p.gpa, 3.12);
    assert.equal('rmp' in p, false, 'PlanetTerp only for outside ratings');
    assert.equal(p.reviews, null, 'no TerpLaunch reviews yet');
    assert.deepEqual(r.courses[0].reviews, { count: 0, rating: null, difficulty: null });
    assert.equal((await fetch(`${base}/schedule/courses?ids=hello`)).status, 400);

    const bad = await fetch(`${base}/schedule/live`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ term: '199901', ids: ['CMSC131'] }) });
    assert.equal(bad.status, 400);
  } finally { server.close(); }

  // "Check seats now" asks Testudo for just those courses, saves the answer, and reuses it for a few minutes.
  let calls = 0;
  const fresh = fx('testudo-cmsc-sections.html').replace(/class="open-seats-count">\s*\d+/, 'class="open-seats-count">0');
  const now = Date.now();
  const live = await T.liveSections('202701', ['CMSC131'], { fetchText: async url => { calls++; assert.match(url, /sections\?courseIds=CMSC131$/); return fresh; }, now });
  assert.equal(live.CMSC131.sections[0].open, 0);
  assert.equal(T.getCourse('CMSC131').sections[0].open, 0, 'saved for everyone');
  await T.liveSections('202701', ['CMSC131'], { fetchText: async () => { calls++; return fresh; }, now: now + 60_000 });
  assert.equal(calls, 1, 'cached');
  await T.liveSections('202701', ['CMSC131'], { fetchText: async () => { calls++; return fresh; }, now: now + (T.LIVE_MINUTES + 1) * 60_000 });
  assert.equal(calls, 2, 'asks again after a few minutes');

  // Seat alerts: watch a full section, get one message when a seat opens, then the alert stops.
  const rem = await import('../server/notify/reminders.js');
  const SA = await import('../server/notify/seatAlerts.js');
  const full = T.getCourse('CMSC131').sections[0].section;
  const openSec = T.getCourse('CMSC131').sections.find(s => s.open > 0);
  assert.throws(() => SA.createSeatAlert({ token: 'nope', term: '202701', courseId: 'CMSC131', section: full }), /Verify/);
  const start = await rem.startVerification({ channel: 'email', address: 'terp@example.com', consent: true });
  const code = db.prepare(`SELECT body FROM outbox ORDER BY id DESC`).get().body.match(/\d{6}/)[0];
  const { token } = rem.confirmVerification({ contactId: start.contactId, code });
  if (openSec) assert.throws(() => SA.createSeatAlert({ token, term: '202701', courseId: 'CMSC131', section: openSec.section }), /open seats right now/);
  assert.throws(() => SA.createSeatAlert({ token, term: '202701', courseId: 'CMSC131', section: '9999' }), /no section 9999/);
  SA.createSeatAlert({ token, term: '202701', courseId: 'CMSC131', section: full });
  assert.deepEqual(SA.listSeatAlerts(token).map(a => [a.course, a.section, a.status]), [['CMSC131', full, 'watching']]);
  // Still full: nothing sent.
  let r2 = await SA.checkSeatAlerts({ fetchText: async () => fresh, now: now + 20 * 60_000 });
  assert.deepEqual([r2.watching, r2.sent], [1, 0]);
  // A seat opens.
  const opened = fx('testudo-cmsc-sections.html').replace(/class="open-seats-count">\s*\d+/, 'class="open-seats-count">2');
  r2 = await SA.checkSeatAlerts({ fetchText: async () => opened, now: now + 40 * 60_000 });
  assert.equal(r2.sent, 1);
  const msg = db.prepare(`SELECT to_addr, subject, body FROM outbox ORDER BY id DESC`).get();
  assert.equal(msg.to_addr, 'terp@example.com');
  assert.match(msg.subject, new RegExp(`A seat opened: CMSC131 section ${full}`));
  assert.match(msg.body, /2 of \d+ seats? open/);
  assert.equal(SA.listSeatAlerts(token)[0].status, 'sent');
  assert.equal((await SA.checkSeatAlerts({ fetchText: async () => opened, now: now + 60 * 60_000 })).sent, 0, 'one message per alert');
  // Turning it on again, then off.
  db.prepare(`UPDATE course_sections SET open_seats = 0 WHERE term = '202701' AND course_id = 'CMSC131' AND section = ?`).run(full);
  SA.createSeatAlert({ token, term: '202701', courseId: 'CMSC131', section: full });
  assert.equal(SA.cancelSeatAlert(token, { term: '202701', course: 'CMSC131', section: full }).cancelled, 1);
  assert.equal(SA.listSeatAlerts(token).filter(a => a.status === 'watching').length, 0);

  // Over HTTP: no verified contact means 401.
  const server2 = createApp().listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server2.address().port}/api/seat-alerts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ term: '202701', course: 'CMSC131', section: full }) });
    assert.equal(res.status, 401);
    const ok = await fetch(`http://127.0.0.1:${server2.address().port}/api/seat-alerts`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Contact-Token': token }, body: JSON.stringify({ term: '202701', course: 'CMSC131', section: full }) });
    assert.equal(ok.status, 200);
    const c = await (await fetch(`http://127.0.0.1:${server2.address().port}/api/schedule/courses?term=202701&ids=CMSC131`)).json();
    assert.equal(typeof c.courses[0].description, 'string', 'class info for the About section');
  } finally { server2.close(); }
});

test('the schedule maker keeps only the professor you asked for, and can sort by rating', () => {
  const a = { id: 'AAAA101', credits: 3, sections: [
    sec('0101', [M('MW', '9:00am', '9:50am')], { instructors: ['Ann Ames'] }),
    sec('0201', [M('MW', '11:00am', '11:50am')], { instructors: ['Bo Brown'] }),
  ] };
  const b = { id: 'BBBB101', credits: 3, sections: [sec('0101', [M('TuTh', '9:30am', '10:45am')], { instructors: ['Cy Cole'] })] };
  const r = generate([a, b], { profs: { AAAA101: 'Bo Brown' } });
  assert.equal(r.schedules.length, 1);
  assert.equal(r.schedules[0].picks.AAAA101, '0201');
  // A professor with no section left says which class can't be placed.
  assert.deepEqual(generate([a, b], { profs: { AAAA101: 'Bo Brown' }, filters: { latest: 660 } }).empty, ['AAAA101']);
  // A pin beats the professor choice.
  assert.equal(generate([a, b], { profs: { AAAA101: 'Bo Brown' }, pins: { AAAA101: '0101' } }).schedules[0].picks.AAAA101, '0101');
  const rated = generate([a, b], { sort: 'rated', ratings: { 'Ann Ames': 2.1, 'Bo Brown': 4.8 } });
  assert.equal(rated.schedules[0].picks.AAAA101, '0201');
  assert.equal(rated.schedules[0].measures.rating, 4.8);
});

test('classes to add are ranked by the Gen Eds you need and your interests', () => {
  const c = (id, extra) => ({ id, title: 'A class', description: '', level: 100, credits: 3, genEd: [], reqs: {}, openSeats: 10, avgGpa: 3, ...extra });
  const rows = [
    c('HIST110', { genEd: [['DSHS', 'History']], title: 'Ancient worlds' }),
    c('MUSC130', { genEd: [['DSHU', 'Humanities']], title: 'Music of the world' }),
    c('PHYS161', { genEd: [['DSNS', 'Natural Sciences']], reqs: { Prerequisite: 'MATH140.' } }),
    c('ARTT150', { genEd: [['DSSP', 'Practice']], openSeats: 0 }),
    c('HIST420', { genEd: [['DSHS', 'History']], level: 400 }),
    c('HNUH200', { genEd: [['DSHS', 'History']] }),
    c('CMSC133', { reqs: { 'Credit only granted for': 'CMSC131, CMSC133 or CMSC141.' }, title: 'Music programming' }),
    c('JWST233', { genEd: [['DSHS', 'History']], title: 'Same class' }),
    c('HIST287', { genEd: [['DSHS', 'History']], title: 'Same class' }),
  ];
  const r = rankCandidates(rows, { need: ['DSHS', 'DSHU', 'DSNS', 'DSSP'], interests: ['music'], exclude: ['CMSC131'], maxLevel: 200 });
  const ids = r.map(x => x.id);
  assert.equal(ids[0], 'MUSC130', 'a Gen Ed you need plus an interest comes first');
  assert.ok(ids.includes('HIST110'));
  assert.ok(!ids.includes('PHYS161'), 'has a prerequisite');
  assert.ok(!ids.includes('ARTT150'), 'no open seats');
  assert.ok(!ids.includes('HIST420'), 'above the level asked for');
  assert.ok(!ids.includes('HNUH200'), 'Honors College only');
  assert.ok(!ids.includes('CMSC133'), 'only credit instead of a class you have');
  assert.equal(ids.filter(id => id === 'JWST233' || id === 'HIST287').length, 1, 'cross-listed copies appear once');
  // With prerequisites allowed, PHYS161 comes back.
  assert.ok(rankCandidates(rows, { need: ['DSNS'], skipReqs: false }).some(x => x.id === 'PHYS161'));
});

test('fill my semester keeps your classes and adds classes to reach the credit goal', () => {
  const must = [{ id: 'CMSC131', credits: 4, genEd: [], sections: [sec('0101', [M('MWF', '9:00am', '9:50am')])] }];
  const cand = (id, credits, gen, meetings) => ({ id, credits, genEd: gen.map(g => [g, g]), sections: [sec('0101', meetings)] });
  const candidates = [
    cand('CLASH101', 3, ['DSHS'], [M('MWF', '9:00am', '9:50am')]), // same time as CMSC131: never added
    cand('HIST110', 3, ['DSHS'], [M('TuTh', '9:30am', '10:45am')]),
    cand('MUSC130', 3, ['DSHU'], [M('TuTh', '11:00am', '12:15pm')]),
    cand('ARTT100', 3, [], [M('MW', '1:00pm', '2:15pm')]),
    cand('BSCI105', 4, ['DSNL'], [M('MW', '3:00pm', '4:15pm')]),
    cand('ONE101', 1, [], [M('F', '1:00pm', '1:50pm')]),
  ];
  const r = fill(must, candidates, { target: 14, needGenEd: ['DSHS', 'DSHU'] });
  assert.ok(r.schedules.length > 0);
  const best = r.schedules[0];
  assert.equal(best.picks.CMSC131, '0101', 'your class stays');
  assert.ok(!best.added.includes('CLASH101'));
  assert.ok(best.added.includes('HIST110') && best.added.includes('MUSC130'), 'covers the Gen Eds you need first');
  assert.deepEqual(best.missing, []);
  assert.equal(best.credits, 14, 'lands exactly on the goal (4 + 3 + 3 + 4)');
  for (const o of r.schedules) assert.equal(conflicts([...must, ...candidates], o.picks).length, 0, 'never a time conflict');
  // A class you must take that can't fit at all says so.
  assert.deepEqual(fill(must, candidates, { filters: { daysOff: ['M'] } }).empty, ['CMSC131']);
});

test('programs: Freshmen Connection sections are only for FC students, and program classes only for their program', async () => {
  const { sectionFilteredOut, rankCandidates } = await import('../shared/schedule.js');
  const { programsOf } = await import('../shared/data/schedule-programs.js');
  const reg = { section: '0101', open: 5, meetings: [] }, fc = { section: 'FC01', open: 5, meetings: [] };
  assert.equal(sectionFilteredOut(reg, {}), null);
  assert.match(sectionFilteredOut(fc, {}), /Freshmen Connection/, 'everyone else never gets FC sections');
  assert.equal(sectionFilteredOut(fc, { fc: true }), null);
  assert.match(sectionFilteredOut(reg, { fc: true }), /not a Freshmen Connection/);
  assert.deepEqual(programsOf({ id: 'CPSA101', reqs: { Restriction: 'Students must be matriculated into the College Park Scholars Arts (CPSA) program.' } }), ['scholars']);
  assert.deepEqual(programsOf({ id: 'ENGL370', reqs: { Restriction: 'Admission to the English Honors Program.' } }), [], 'departmental honors is not the Honors College');
  assert.deepEqual(programsOf({ id: 'HNUH218D', reqs: {} }), ['honors']);
  const c = (id, extra = {}) => ({ id, title: id, description: '', level: 100, credits: 3, genEd: [], reqs: {}, openSeats: 10, ...extra });
  const pool = [c('ARTT100'), c('CPSA101', { reqs: { Restriction: 'Must be in the College Park Scholars Arts program.' } }), c('HNUH100'), c('ARMY110', { reqs: { Prerequisite: 'ARMY105.' } })];
  assert.deepEqual(rankCandidates(pool, { maxLevel: 200 }).map(x => x.id), ['ARTT100'], 'program classes stay out for everyone else');
  assert.deepEqual(rankCandidates(pool, { maxLevel: 200, programs: ['scholars'], scholars: 'CPSA' }).map(x => x.id), ['CPSA101', 'ARTT100'], 'your program’s class comes first');
  assert.deepEqual(rankCandidates(pool, { maxLevel: 200, programs: ['rotc'] }).map(x => x.id), ['ARTT100'], 'a prerequisite still keeps it out');
});

test('programs: a Scholars student gets their own program’s classes, not every Scholars program’s', async () => {
  const { rankCandidates } = await import('../shared/schedule.js');
  const { scholarsPrograms } = await import('../shared/data/schedule-programs.js');
  const c = (id, r) => ({ id, title: id, description: '', level: 100, credits: 1, genEd: [], reqs: { Restriction: r }, openSeats: 10 });
  const pool = [c('CPSA101', 'Students must be matriculated into the College Park Scholars Arts (CPSA) program.'), c('CPDJ101', 'Must be in the College Park Scholars Data Justice (CPDJ) program.'), c('CPSP110', 'CPSP110 restricted to students in College Park Scholars.')];
  assert.deepEqual(rankCandidates(pool, { programs: ['scholars'] }).map(x => x.id), ['CPSP110']);
  assert.deepEqual(rankCandidates(pool, { programs: ['scholars'], scholars: 'CPDJ' }).map(x => x.id).sort(), ['CPDJ101', 'CPSP110']);
  assert.deepEqual(scholarsPrograms(pool), [{ code: 'CPSA', name: 'Arts' }, { code: 'CPDJ', name: 'Data Justice' }]);
});
