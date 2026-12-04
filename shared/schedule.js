// Semester schedule logic, shared by the page and the server (no DOM, no network).
//   meetings: Testudo's { days: 'MWF', start: '10:00am', end: '10:50am', building, room, type, note }
//   sections: { section: '0101', instructors, seats, open, waitlist, delivery: 'f2f'|'blended'|'online', meetings }
//   courses:  { id, title, credits, sections }
// A schedule is { picks: { CMSC131: '0101', ... } } plus the measures it was ranked by.

export const DAYS = ['M', 'Tu', 'W', 'Th', 'F', 'Sa', 'Su'];
export const DAY_NAMES = { M: 'Monday', Tu: 'Tuesday', W: 'Wednesday', Th: 'Thursday', F: 'Friday', Sa: 'Saturday', Su: 'Sunday' };
const ICS_DAY = { M: 'MO', Tu: 'TU', W: 'WE', Th: 'TH', F: 'FR', Sa: 'SA', Su: 'SU' };

/** '10:00am' -> 600 (minutes after midnight); null if it isn't a time. */
export function toMinutes(t) {
  const m = /^(\d{1,2}):(\d{2})\s*([ap])m$/i.exec(String(t || '').trim());
  if (!m) return null;
  let h = +m[1] % 12;
  if (m[3].toLowerCase() === 'p') h += 12;
  return h * 60 + +m[2];
}
/** 600 -> '10:00am'. */
export function fromMinutes(n) {
  const h = Math.floor(n / 60), m = n % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
}
/** 'MTuWThF' -> ['M', 'Tu', 'W', 'Th', 'F']. */
export const parseDays = s => String(s || '').match(/Tu|Th|Sa|Su|M|W|F/g) || [];

/** The timed blocks a section puts on the week: [{ day, start, end, type, where }]. */
export function sectionBlocks(section) {
  const out = [];
  for (const m of section?.meetings || []) {
    const start = toMinutes(m.start), end = toMinutes(m.end);
    if (start == null || end == null) continue;
    for (const day of parseDays(m.days)) out.push({ day, start, end, type: m.type || 'Lecture', where: [m.building, m.room].filter(Boolean).join(' ') || null });
  }
  return out;
}
/** Meetings with no set time (online on your own schedule, "contact the department", TBA). */
export const untimed = section => (section?.meetings || []).filter(m => toMinutes(m.start) == null);

const overlap = (a, b) => a.day === b.day && a.start < b.end && b.start < a.end;
/** Do two sections meet at the same time? Returns the clashing pair of blocks, or null. */
export function clash(a, b) {
  const A = Array.isArray(a) ? a : sectionBlocks(a), B = Array.isArray(b) ? b : sectionBlocks(b);
  for (const x of A) for (const y of B) if (overlap(x, y)) return [x, y];
  return null;
}

/** Every overlap between picked sections, one per day: [{ a: 'CMSC131', b: 'MATH141', day, start, end }]. */
export function conflicts(courses, picks) {
  const chosen = courses.map(c => [c.id, c.sections.find(s => s.section === picks[c.id])]).filter(([, s]) => s).map(([id, s]) => [id, sectionBlocks(s)]);
  const out = [];
  for (let i = 0; i < chosen.length; i++) for (let j = i + 1; j < chosen.length; j++) {
    for (const x of chosen[i][1]) for (const y of chosen[j][1]) {
      if (!overlap(x, y)) continue;
      const hit = { a: chosen[i][0], b: chosen[j][0], day: x.day, start: Math.max(x.start, y.start), end: Math.min(x.end, y.end) };
      if (!out.some(o => o.a === hit.a && o.b === hit.b && o.day === hit.day && o.start === hit.start)) out.push(hit);
    }
  }
  return out;
}

// ---------------------------------------------------------------- filters and measures

/**
 * Why a section is left out of generated schedules, or null if it's fine.
 * filters: { openOnly, earliest (minutes), latest (minutes), daysOff: ['F'], delivery: ['f2f','blended','online'] }
 */
export function sectionFilteredOut(section, filters = {}) {
  if (filters.openOnly && !(section.open > 0)) return 'no open seats';
  if (filters.delivery?.length && !filters.delivery.includes(section.delivery || 'f2f')) return 'not the way you want to take it';
  for (const b of sectionBlocks(section)) {
    if (filters.earliest != null && b.start < filters.earliest) return `starts before ${fromMinutes(filters.earliest)}`;
    if (filters.latest != null && b.end > filters.latest) return `ends after ${fromMinutes(filters.latest)}`;
    if (filters.daysOff?.includes(b.day)) return `meets on ${DAY_NAMES[b.day]}`;
  }
  return null;
}

/**
 * How a set of picks looks across the week.
 * gpa: { CMSC131: { 'Fawzi Emad': 3.1 } } (PlanetTerp, the professor's average in that course)
 */
export function measure(courses, picks, { gpa = {} } = {}) {
  const parts = [];
  for (const c of courses) {
    const s = c.sections.find(x => x.section === picks[c.id]);
    if (s) parts.push({ blocks: sectionBlocks(s), section: s, gpa: bestGpa(gpa, c.id, s) });
  }
  return measureParts(parts);
}
const bestGpa = (gpa, id, s) => { const g = s.instructors.map(n => gpa[id]?.[n]).filter(x => x != null); return g.length ? Math.max(...g) : null; };

function measureParts(parts) {
  const byDay = {};
  let open = Infinity, waitlisted = 0, gpaSum = 0, gpaN = 0, early = 0, earliest = Infinity, latest = -Infinity;
  for (const p of parts) {
    for (const b of p.blocks) {
      (byDay[b.day] ??= []).push(b);
      if (b.start < 600) early++;
      if (b.start < earliest) earliest = b.start;
      if (b.end > latest) latest = b.end;
    }
    open = Math.min(open, p.section.open ?? 0);
    if (!(p.section.open > 0)) waitlisted++;
    if (p.gpa != null) { gpaSum += p.gpa; gpaN++; }
  }
  let gaps = 0, days = 0;
  for (const list of Object.values(byDay)) {
    days++;
    list.sort((a, b) => a.start - b.start);
    let end = list[0].end;
    for (let i = 1; i < list.length; i++) { gaps += Math.max(0, list[i].start - end); end = Math.max(end, list[i].end); }
  }
  return {
    days,
    earliest: earliest === Infinity ? null : earliest,
    latest: latest === -Infinity ? null : latest,
    early,                     // classes that start before 10am
    gaps,                      // minutes between classes, summed over the week
    minOpen: open === Infinity ? 0 : open,
    waitlisted,                // picks with no open seat
    gpa: gpaN ? Math.round((gpaSum / gpaN) * 100) / 100 : null,
  };
}

export const SORTS = {
  balanced: { label: 'A good mix', key: m => m.waitlisted * 50 + m.early * 4 + m.gaps / 30 + m.days * 3 - (m.gpa || 0) * 4 },
  late: { label: 'Fewest early mornings', key: m => m.early * 100 - (m.earliest ?? 0) / 10 + m.waitlisted * 60 + m.gaps / 60 },
  compact: { label: 'Least time between classes', key: m => m.gaps + m.waitlisted * 120 },
  days: { label: 'Fewest days on campus', key: m => m.days * 1000 + m.waitlisted * 200 + m.gaps / 10 },
  gpa: { label: 'Highest average GPA', key: m => -(m.gpa ?? 0) * 100 + m.waitlisted * 50 },
  seats: { label: 'Most open seats', key: m => m.waitlisted * 1000 - m.minOpen },
};

/**
 * Every combination of one section per course with no time conflicts, best first.
 * Sections of a course that meet at exactly the same times count as one choice (ENGL101 has
 * 90 sections but far fewer time slots); the best of them is picked (open seats, then GPA) and
 * the rest are listed in `same` so the student can take any of them.
 * pins: { CMSC131: '0101' } keeps that section; excludes: { CMSC131: ['0201'] } leaves sections out.
 * -> { schedules: [{ picks, same, measures }], total, capped, empty: [course ids with no usable section] }
 */
export function generate(courses, { filters = {}, pins = {}, excludes = {}, sort = 'balanced', gpa = {}, limit = 60, maxVisit = 150000 } = {}) {
  const keyOf = (SORTS[sort] || SORTS.balanced).key;
  const profGpa = (c, s) => Math.max(-1, ...s.instructors.map(n => gpa[c.id]?.[n] ?? -1));
  const better = sort === 'gpa'
    ? (c, a, b) => profGpa(c, b) - profGpa(c, a) || (b.open > 0) - (a.open > 0) || (b.open || 0) - (a.open || 0)
    : (c, a, b) => (b.open > 0) - (a.open > 0) || profGpa(c, b) - profGpa(c, a) || (b.open || 0) - (a.open || 0);
  const pools = courses.map(c => {
    const ok = c.sections.filter(s => {
      if (pins[c.id]) return s.section === pins[c.id];
      if ((excludes[c.id] || []).includes(s.section)) return false;
      return !sectionFilteredOut(s, filters);
    });
    const groups = new Map();
    for (const s of ok) {
      const blocks = sectionBlocks(s);
      const key = blocks.map(b => `${b.day}${b.start}-${b.end}`).sort().join(' ');
      if (!groups.has(key)) groups.set(key, { blocks, members: [] });
      groups.get(key).members.push(s);
    }
    const list = [...groups.values()].map(g => {
      g.members.sort((a, b) => better(c, a, b) || a.section.localeCompare(b.section));
      // Try the most promising time slots first, so a capped search still finds good ones.
      g.part = { blocks: g.blocks, section: g.members[0], gpa: bestGpa(gpa, c.id, g.members[0]) };
      g.rank = keyOf(measureParts([g.part]));
      return g;
    }).sort((a, b) => a.rank - b.rank);
    return { c, list };
  });
  const empty = pools.filter(p => !p.list.length).map(p => p.c.id);
  if (empty.length) return { schedules: [], total: 0, capped: false, empty };
  // Courses with the fewest choices first, so dead ends are found early.
  pools.sort((a, b) => a.list.length - b.list.length);
  const found = [];
  let total = 0, visits = 0, capped = false;
  const picked = [];
  (function walk(i) {
    if (capped) return;
    if (i === pools.length) {
      total++;
      const measures = measureParts(picked.map(([, g]) => g.part));
      found.push({ picked: picked.slice(), measures, rank: keyOf(measures) });
      // Keep memory small: trim to the best few hundred as we go.
      if (found.length > limit * 6) { found.sort((a, b) => a.rank - b.rank); found.length = limit * 3; }
      return;
    }
    for (const g of pools[i].list) {
      if (++visits > maxVisit) { capped = true; return; }
      if (picked.some(([, y]) => clash(g.blocks, y.blocks))) continue;
      picked.push([pools[i].c.id, g]);
      walk(i + 1);
      picked.pop();
    }
  })(0);
  const order = Object.fromEntries(courses.map((c, i) => [c.id, i]));
  found.sort((a, b) => a.rank - b.rank);
  return {
    schedules: found.slice(0, limit).map(({ picked: p, measures }) => {
      p = p.slice().sort((a, b) => order[a[0]] - order[b[0]]);
      return {
        picks: Object.fromEntries(p.map(([id, g]) => [id, g.members[0].section])),
        same: Object.fromEntries(p.filter(([, g]) => g.members.length > 1).map(([id, g]) => [id, g.members.slice(1).map(s => s.section)])),
        measures,
      };
    }),
    total, capped, empty: [],
  };
}

// ---------------------------------------------------------------- calendar file

const pad = n => String(n).padStart(2, '0');
const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fold = line => { const out = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74); } out.push(s); return out.join('\r\n'); };
const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const weekday = iso => ['Su', 'M', 'Tu', 'W', 'Th', 'F', 'Sa'][new Date(`${iso}T12:00:00Z`).getUTCDay()];

/**
 * A calendar file with each class as a weekly event from the first to the last day of classes,
 * skipping breaks and holidays. dates: { label, firstDay, lastDay, noClasses: [{ from, to }] } (from the registrar).
 */
export function scheduleIcs(courses, picks, dates, { now = new Date() } = {}) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const off = new Set();
  for (const b of dates.noClasses || []) for (let d = b.from; d <= b.to; d = addDays(d, 1)) off.add(d);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TerpLaunch//Semester schedule//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${icsText(`${dates.label} classes`)}`,
    'BEGIN:VTIMEZONE', 'TZID:America/New_York',
    'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0400', 'TZNAME:EDT', 'DTSTART:19700308T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'TZOFFSETFROM:-0400', 'TZOFFSETTO:-0500', 'TZNAME:EST', 'DTSTART:19701101T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD',
    'END:VTIMEZONE'];
  // UNTIL is in UTC when the start has a time zone: 11:59pm Eastern on the last day of classes.
  const until = `${addDays(dates.lastDay, 1).replace(/-/g, '')}T035959Z`;
  for (const c of courses) {
    const s = c.sections.find(x => x.section === picks[c.id]);
    if (!s) continue;
    // One event per meeting row (lecture MWF, discussion F...): same time on each of its days.
    s.meetings.forEach((m, mi) => {
      const start = toMinutes(m.start), end = toMinutes(m.end), days = parseDays(m.days);
      if (start == null || end == null || !days.length) return;
      // The first class day on or after the first day of classes that this meeting falls on.
      let first = dates.firstDay;
      while (!days.includes(weekday(first)) || off.has(first)) first = addDays(first, 1);
      const t = n => `${pad(Math.floor(n / 60))}${pad(n % 60)}00`;
      const skip = [];
      for (let d = dates.firstDay; d <= dates.lastDay; d = addDays(d, 1)) if (off.has(d) && days.includes(weekday(d)) && d > first) skip.push(`${d.replace(/-/g, '')}T${t(start)}`);
      const where = [m.building, m.room].filter(Boolean).join(' ');
      lines.push('BEGIN:VEVENT',
        `UID:${c.id}-${s.section}-${mi}-${dates.firstDay}@terplaunch`,
        `DTSTAMP:${stamp}`,
        `SUMMARY:${icsText(`${c.id} ${m.type && m.type !== 'Lecture' ? m.type : ''}`.trim())}`,
        `DTSTART;TZID=America/New_York:${first.replace(/-/g, '')}T${t(start)}`,
        `DTEND;TZID=America/New_York:${first.replace(/-/g, '')}T${t(end)}`,
        `RRULE:FREQ=WEEKLY;UNTIL=${until};BYDAY=${days.map(d => ICS_DAY[d]).join(',')}`,
        ...(skip.length ? [`EXDATE;TZID=America/New_York:${skip.join(',')}`] : []),
        ...(where ? [`LOCATION:${icsText(where)}`] : []),
        `DESCRIPTION:${icsText(`${c.title || c.id}, section ${s.section}${s.instructors?.length ? ` with ${s.instructors.join(', ')}` : ''}. From TerpLaunch (unofficial); check Testudo for changes.`)}`,
        'END:VEVENT');
    });
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
