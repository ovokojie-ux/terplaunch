// Semester schedule logic, shared by the page and the server (no DOM, no network).
//   meetings: Testudo's { days: 'MWF', start: '10:00am', end: '10:50am', building, room, type, note }
//   sections: { section: '0101', instructors, seats, open, waitlist, delivery: 'f2f'|'blended'|'online', meetings }
//   courses:  { id, title, credits, sections }
// A schedule is { picks: { CMSC131: '0101', ... } } plus the measures it was ranked by.

import { programsOf, fcSection, scholarsCode } from './data/schedule-programs.js';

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
 * filters: { openOnly, earliest (minutes), latest (minutes), daysOff: ['F'], delivery: ['f2f','blended','online'], fc }
 * Freshmen Connection sections (FC01, FCW1…) are only for FC students: with `fc` they're the only ones used,
 * without it they're never used.
 */
export function sectionFilteredOut(section, filters = {}) {
  const fc = fcSection(section);
  if (filters.fc && !fc) return 'not a Freshmen Connection section';
  if (!filters.fc && fc) return 'only for Freshmen Connection students';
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
// ratings: { 'Fawzi Emad': 4.4 } (PlanetTerp, 1-5). A section's rating is its best-rated instructor's.
const bestRating = (ratings, s) => { const r = s.instructors.map(n => ratings[n]).filter(x => x != null); return r.length ? Math.max(...r) : null; };

function measureParts(parts) {
  const byDay = {};
  let open = Infinity, waitlisted = 0, gpaSum = 0, gpaN = 0, rateSum = 0, rateN = 0, early = 0, earliest = Infinity, latest = -Infinity;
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
    if (p.rating != null) { rateSum += p.rating; rateN++; }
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
    rating: rateN ? Math.round((rateSum / rateN) * 100) / 100 : null, // average professor rating (PlanetTerp)
  };
}

export const SORTS = {
  balanced: { label: 'A good mix', key: m => m.waitlisted * 50 + m.early * 4 + m.gaps / 30 + m.days * 3 - (m.gpa || 0) * 4 },
  late: { label: 'Fewest early mornings', key: m => m.early * 100 - (m.earliest ?? 0) / 10 + m.waitlisted * 60 + m.gaps / 60 },
  compact: { label: 'Least time between classes', key: m => m.gaps + m.waitlisted * 120 },
  days: { label: 'Fewest days on campus', key: m => m.days * 1000 + m.waitlisted * 200 + m.gaps / 10 },
  gpa: { label: 'Highest average GPA', key: m => -(m.gpa ?? 0) * 100 + m.waitlisted * 50 },
  seats: { label: 'Most open seats', key: m => m.waitlisted * 1000 - m.minOpen },
  rated: { label: 'Best-rated professors', key: m => -(m.rating ?? 0) * 100 + m.waitlisted * 50 + m.gaps / 60 },
};

const creditsOf = c => (typeof c.credits === 'number' ? c.credits : parseInt(c.credits, 10) || 0);
export const genEdCodes = c => (c.genEd || []).map(g => (Array.isArray(g) ? g[0] : g));

/**
 * One course's usable sections, grouped by meeting times and ranked best first.
 * profs: { CMSC131: 'Nora Burkhauser' } keeps only that professor's sections (a pin wins over it).
 */
function timeGroups(c, { filters = {}, pins = {}, excludes = {}, profs = {}, sort = 'balanced', gpa = {}, ratings = {} } = {}) {
  const keyOf = (SORTS[sort] || SORTS.balanced).key;
  const profGpa = s => Math.max(-1, ...s.instructors.map(n => gpa[c.id]?.[n] ?? -1));
  const rate = s => bestRating(ratings, s) ?? -1;
  const better = sort === 'gpa'
    ? (a, b) => profGpa(b) - profGpa(a) || (b.open > 0) - (a.open > 0) || (b.open || 0) - (a.open || 0)
    : sort === 'rated'
      ? (a, b) => rate(b) - rate(a) || (b.open > 0) - (a.open > 0) || (b.open || 0) - (a.open || 0)
      : (a, b) => (b.open > 0) - (a.open > 0) || profGpa(b) - profGpa(a) || (b.open || 0) - (a.open || 0);
  const ok = c.sections.filter(s => {
    if (pins[c.id]) return s.section === pins[c.id];
    if ((excludes[c.id] || []).includes(s.section)) return false;
    if (profs[c.id] && !s.instructors.includes(profs[c.id])) return false;
    return !sectionFilteredOut(s, filters);
  });
  const groups = new Map();
  for (const s of ok) {
    const blocks = sectionBlocks(s);
    const key = blocks.map(b => `${b.day}${b.start}-${b.end}`).sort().join(' ');
    if (!groups.has(key)) groups.set(key, { blocks, members: [] });
    groups.get(key).members.push(s);
  }
  return [...groups.values()].map(g => {
    g.members.sort((a, b) => better(a, b) || a.section.localeCompare(b.section));
    // Try the most promising time slots first, so a capped search still finds good ones.
    g.part = { blocks: g.blocks, section: g.members[0], gpa: bestGpa(gpa, c.id, g.members[0]), rating: bestRating(ratings, g.members[0]) };
    g.rank = keyOf(measureParts([g.part]));
    return g;
  }).sort((a, b) => a.rank - b.rank);
}

/**
 * Every combination of one section per course with no time conflicts, best first.
 * Sections of a course that meet at exactly the same times count as one choice (ENGL101 has
 * 90 sections but far fewer time slots); the best of them is picked (open seats, then GPA) and
 * the rest are listed in `same` so the student can take any of them.
 * pins: { CMSC131: '0101' } keeps that section; excludes: { CMSC131: ['0201'] } leaves sections out;
 * profs: { CMSC131: 'Nora Burkhauser' } uses only that professor's sections; ratings: { name: 1-5 } for the 'rated' sort.
 * -> { schedules: [{ picks, same, measures }], total, capped, empty: [course ids with no usable section] }
 */
export function generate(courses, { filters = {}, pins = {}, excludes = {}, profs = {}, sort = 'balanced', gpa = {}, ratings = {}, limit = 60, maxVisit = 150000 } = {}) {
  const keyOf = (SORTS[sort] || SORTS.balanced).key;
  const pools = courses.map(c => ({ c, list: timeGroups(c, { filters, pins, excludes, profs, sort, gpa, ratings }) }));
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

// ---------------------------------------------------------------- fill a semester

const REQ_KEYS = ['Prerequisite', 'Restriction', 'Corequisite'];
const words = s => String(s || '').toLowerCase();

/**
 * Rank classes the schedule maker could add. courses: [{ id, title, description, level, credits, genEd, reqs, openSeats, avgGpa }].
 * Keeps classes that cover a needed Gen Ed or match an interest (any class when neither is given), at or under
 * maxLevel, worth a whole number of credits, with an open seat when openOnly. skipReqs leaves out classes with a
 * prerequisite, restriction or corequisite, since we can't tell whether you've met them. Classes that only give
 * credit instead of one in `exclude` ("Credit only granted for CMSC131 or CMSC133") are left out too.
 */
export function rankCandidates(courses, { need = [], interests = [], exclude = [], maxLevel = 200, skipReqs = true, openOnly = true, limit = 40, programs = [], scholars = null } = {}) {
  const ex = new Set(exclude);
  const keys = interests.map(words).map(s => s.trim()).filter(s => s.length > 1);
  const out = [];
  const titles = new Set(); // cross-listed copies (HIST287 = JWST233) share a title: keep one
  for (const c of [...courses].sort((a, b) => a.id.localeCompare(b.id))) {
    if (ex.has(c.id) || c.level > maxLevel || c.level >= 500 || typeof c.credits !== 'number' || c.credits < 1) continue;
    if (openOnly && !(c.openSeats > 0)) continue;
    const reqs = c.reqs || {};
    // A class only for some programs (Honors, Scholars, FIRE, ROTC…): never for people outside them; for people
    // in them, its restriction is one they meet, so only a prerequisite or corequisite still leaves it out.
    const only = programsOf(c);
    const code = scholarsCode(c.id);
    const mine = only.length > 0 && only.some(p => programs.includes(p)) && (!code || code === scholars); // another Scholars program's class isn't yours
    if (only.length && !mine) continue;
    if (skipReqs && (mine ? ['Prerequisite', 'Corequisite'] : REQ_KEYS).some(k => reqs[k])) continue;
    const creditOnly = reqs['Credit only granted for'] || '';
    if ([...ex].some(id => creditOnly.includes(id))) continue;
    const gen = genEdCodes(c);
    const covers = gen.filter(g => need.includes(g));
    const title = words(c.title), desc = words(c.description);
    const hits = keys.filter(k => title.includes(k) || desc.includes(k));
    const titleHits = keys.filter(k => title.includes(k)).length;
    if ((need.length || keys.length) && !covers.length && !hits.length && !mine) continue;
    // One class counts for one Gen Ed, so covering two only helps a little (it gives the plan room to move).
    const score = (covers.length ? 10 + covers.length - 1 : 0) + titleHits * 6 + hits.length * 3 + (gen.length ? 2 : 0)
      + (c.avgGpa ? (c.avgGpa - 2.8) * 2 : 0) + Math.min(c.openSeats || 0, 60) / 30 - (c.level >= 300 ? 1 : 0) + (mine ? 8 : 0);
    if (titles.has(title)) continue;
    titles.add(title);
    out.push({ id: c.id, score, covers, interests: hits });
  }
  return out.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, limit);
}

/**
 * Pick classes as well as sections. Keeps every course in `must` (with its pins, skips and professor
 * choices), then adds courses from `candidates` (already ranked best first) until the credits reach
 * `target`, covering the Gen Eds in `needGenEd` first where it can. Different starting choices give
 * different options; each is a full, conflict-free set of picks.
 * -> { schedules: [{ picks, same, added: [ids], credits, covers: [Gen Ed codes], missing: [Gen Ed codes], measures }], empty }
 */
export function fill(must, candidates, { target = 15, needGenEd = [], filters = {}, pins = {}, excludes = {}, profs = {}, sort = 'balanced', gpa = {}, ratings = {}, limit = 12, starts = 8 } = {}) {
  const keyOf = (SORTS[sort] || SORTS.balanced).key;
  const opts = { filters, pins, excludes, profs, sort, gpa, ratings };
  const mustCredits = must.reduce((n, c) => n + creditsOf(c), 0);
  const base = must.length ? generate(must, { ...opts, limit: 6 }) : { schedules: [{ picks: {}, same: {} }], empty: [] };
  if (!base.schedules.length) return { schedules: [], empty: base.empty };
  const mustIds = new Set(must.map(c => c.id));
  const need = [...new Set(needGenEd)];
  const pool = candidates
    .filter(c => !mustIds.has(c.id) && creditsOf(c) > 0)
    .map(c => ({ c, credits: creditsOf(c), gen: genEdCodes(c), list: timeGroups(c, { ...opts, pins: {}, profs: {} }) }))
    .filter(x => x.list.length);
  const cap = target + 2; // when nothing lands exactly on the goal, going a little over beats falling short
  const results = new Map();
  for (const b of base.schedules) {
    const baseParts = must.map(c => {
      const s = c.sections.find(x => x.section === b.picks[c.id]);
      return s && { blocks: sectionBlocks(s), section: s, gpa: bestGpa(gpa, c.id, s), rating: bestRating(ratings, s) };
    }).filter(Boolean);
    const baseCovers = new Set();
    for (const c of must) { const code = genEdCodes(c).find(g => need.includes(g) && !baseCovers.has(g)); if (code) baseCovers.add(code); }
    for (let start = 0; start < Math.min(starts, Math.max(1, pool.length)); start++) {
      const parts = baseParts.slice();
      const covered = new Set(baseCovers);
      const picks = { ...b.picks }, same = { ...b.same };
      const added = [];
      let credits = mustCredits;
      const order = [pool[start], ...pool.filter((_, i) => i !== start)].filter(Boolean);
      // Each step tries, in order: a class that covers a Gen Ed you still need and lands exactly on the goal,
      // one that covers a needed Gen Ed, then any class that lands exactly, then any class at all.
      while (credits < target) {
        let best = null;
        const left = target - credits;
        const open = need.filter(g => !covered.has(g));
        for (const [needed, exact] of [[true, true], [true, false], [false, true], [false, false]]) {
          if (needed && !open.length) continue;
          if (exact && left > 4) continue;
          for (const x of order) {
            if (picks[x.c.id] || credits + x.credits > cap) continue;
            if (exact && x.credits !== left) continue;
            if (needed && !x.gen.some(g => open.includes(g))) continue;
            const g = x.list.find(gr => !parts.some(p => clash(gr.blocks, p.blocks))); // groups are ranked: first that fits
            if (g) { best = { x, g }; break; } // classes are ranked too: take the first one that fits
          }
          if (best) break;
        }
        if (!best) break;
        const { x, g } = best;
        parts.push(g.part);
        picks[x.c.id] = g.members[0].section;
        if (g.members.length > 1) same[x.c.id] = g.members.slice(1).map(s => s.section);
        added.push(x.c.id);
        credits += x.credits;
        const code = x.gen.find(g => need.includes(g) && !covered.has(g)); // one class counts for one Gen Ed
        if (code) covered.add(code);
      }
      const key = Object.entries(picks).map(([k, v]) => `${k}${v}`).sort().join(' ');
      if (results.has(key)) continue;
      const measures = measureParts(parts);
      const missing = need.filter(g => !covered.has(g));
      results.set(key, { picks, same, added, credits, covers: need.filter(g => covered.has(g)), missing, measures,
        score: Math.max(0, target - credits) * 100 + Math.max(0, credits - target) * 30 + missing.length * 40 + keyOf(measures) });
    }
  }
  const schedules = [...results.values()].sort((a, b) => a.score - b.score).slice(0, limit).map(({ score, ...r }) => r);
  return { schedules, empty: [] };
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
