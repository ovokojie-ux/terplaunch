// Share links and calendar dates (S3). Pure functions, used by the pages and the tests.
//
// A four-year plan link holds the plan's answers (major, interests, dream job, AP/IB scores, college
// classes, swaps) after the # in the address. Browsers never send that part to a server, so the
// answers go only to whoever gets the link. Opening it shows the same plan, rebuilt from the same
// answers, without touching the viewer's own plan.
//
// A schedule link is plain: the semester, the classes and the sections (?shared=202701:CMSC131.0101,MATH140).

const COURSE = /^[A-Z]{4}\d{3}[A-Z]?$/;
const SWAP = /^[A-Z]{4}\d{3}[A-Z]?(\+[A-Z]{4}\d{3}[A-Z]?)?$/;
const SECTION = /^[A-Z0-9]{1,6}$/;
const SLUG = /^[a-z0-9-]{1,60}$/;
const ONET = /^\d{2}-\d{4}\.\d{2}$/;
const EXAM = /^(ap|ib):[a-z0-9-]{1,100}$/;
const clip = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

export function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromBase64Url(s) {
  const b64 = String(s).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
}

/** Keeps only the four-year answers we know how to read, with safe values. null when there's no major. */
export function cleanFourYear(s) {
  if (!s || typeof s !== 'object' || !SLUG.test(String(s.major || ''))) return null;
  const out = { major: s.major, option: SLUG.test(String(s.option || '')) ? s.option : '', interests: [], career: null, exams: [], college: [], swaps: {} };
  if (Array.isArray(s.interests)) out.interests = [...new Set(s.interests.map(t => clip(t, 60).toLowerCase()).filter(Boolean))].slice(0, 8);
  if (s.career && ONET.test(String(s.career.code || '')) && clip(s.career.title, 120)) out.career = { code: s.career.code, title: clip(s.career.title, 120) };
  if (Array.isArray(s.exams)) {
    out.exams = s.exams.filter(x => x && (x.kind === 'ap' || x.kind === 'ib') && EXAM.test(String(x.exam || '')) && String(x.exam).startsWith(`${x.kind}:`))
      .map(x => ({ kind: x.kind, exam: x.exam, score: [1, 2, 3, 4, 5, 6, 7].includes(+x.score) ? String(+x.score) : '', ...(x.kind === 'ib' ? { level: x.level === 'SL' ? 'SL' : 'HL' } : {}) }))
      .slice(0, 20);
  }
  if (Array.isArray(s.college)) {
    out.college = s.college.filter(x => x && (clip(x.name, 80) || COURSE.test(String(x.code || ''))))
      .map(x => ({ name: clip(x.name, 80), credits: Math.min(6, Math.max(1, Math.round(+x.credits) || 3)), code: COURSE.test(String(x.code || '')) ? x.code : '' }))
      .slice(0, 20);
  }
  if (s.swaps && typeof s.swaps === 'object') {
    for (const [k, v] of Object.entries(s.swaps).slice(0, 60)) if (/^\d{1,2}:\d{1,2}$/.test(k) && SWAP.test(String(v))) out.swaps[k] = v;
  }
  return out;
}

export const encodeFourYear = s => {
  const c = cleanFourYear(s);
  if (!c) return '';
  // Leave out what's empty, so the link stays short.
  const slim = { v: 1, major: c.major };
  for (const k of ['option', 'interests', 'career', 'exams', 'college', 'swaps']) {
    const v = c[k];
    if (v && (Array.isArray(v) ? v.length : typeof v === 'object' ? Object.keys(v).length : true)) slim[k] = v;
  }
  return toBase64Url(JSON.stringify(slim));
};
export function decodeFourYear(str) {
  try { return cleanFourYear(JSON.parse(fromBase64Url(str))); } catch { return null; }
}
/** The plan part of a #hash: '#plan=…' → answers, or null. */
export const fourYearFromHash = hash => { const m = String(hash || '').match(/(?:^#|&)plan=([A-Za-z0-9_-]+)/); return m ? decodeFourYear(m[1]) : null; };

/** One semester plan → '202701:CMSC131.0101,MATH140' (a class without a section is just its code). */
export function encodeSchedule({ term, courses = [], picks = {} }) {
  if (!/^\d{6}$/.test(String(term))) return '';
  const list = courses.filter(c => COURSE.test(c)).slice(0, 12).map(c => (SECTION.test(String(picks[c] || '')) ? `${c}.${picks[c]}` : c));
  return list.length ? `${term}:${list.join(',')}` : '';
}
export function decodeSchedule(str) {
  const m = String(str || '').toUpperCase().match(/^(\d{6}):([A-Z0-9.,]+)$/);
  if (!m) return null;
  const courses = [], picks = {};
  for (const part of m[2].split(',')) {
    const [c, sec] = part.split('.');
    if (!COURSE.test(c) || courses.includes(c) || courses.length >= 12) continue;
    courses.push(c);
    if (sec && SECTION.test(sec)) picks[c] = sec;
  }
  return courses.length ? { term: m[1], courses, picks } : null;
}

// ---------------------------------------------------------------- dates for a calendar (all-day)
const ymd = d => d.replace(/-/g, '');
const nextDay = d => new Date(Date.parse(`${d}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);

/** A Google Calendar link for an all-day date (or a run of days): { title, from, to?, details? }. */
export function googleDayUrl({ title, from, to, details = '' }) {
  const p = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${ymd(from)}/${ymd(nextDay(to || from))}`, details: String(details).slice(0, 900) });
  return `https://calendar.google.com/calendar/render?${p}`;
}

/** A Google Calendar link for a timed event: { title, startsAt, endsAt?, details? } (ISO times; an hour if no end). */
export function googleTimedUrl({ title, startsAt, endsAt, details = '' }) {
  const g = iso => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const end = endsAt || new Date(Date.parse(startsAt) + 3600000).toISOString();
  const p = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${g(startsAt)}/${g(end)}`, details: String(details).slice(0, 900) });
  return `https://calendar.google.com/calendar/render?${p}`;
}

const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fold = line => { const out = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74); } out.push(s); return out.join('\r\n'); };
const utc = iso => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
/** A calendar file of dates: [{ id, title, from, to?, details? }] (all day), or [{ id, title, startsAt, endsAt?, details? }] (a set time). */
export function datesIcs(items, { name = 'TerpLaunch dates', now = new Date() } = {}) {
  const stamp = utc(now);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TerpLaunch//Dates//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${icsText(name)}`];
  for (const it of items) {
    const timed = it.startsAt && !isNaN(Date.parse(it.startsAt));
    if (!timed && !/^\d{4}-\d{2}-\d{2}$/.test(it.from || '')) continue;
    const when = timed
      ? [`DTSTART:${utc(it.startsAt)}`, `DTEND:${utc(it.endsAt && !isNaN(Date.parse(it.endsAt)) ? it.endsAt : Date.parse(it.startsAt) + 3600000)}`]
      : [`DTSTART;VALUE=DATE:${ymd(it.from)}`, `DTEND;VALUE=DATE:${ymd(nextDay(it.to || it.from))}`];
    lines.push('BEGIN:VEVENT', `UID:${String(it.id || `${it.title}-${it.from || it.startsAt}`).replace(/[^\w.@-]/g, '-')}@terplaunch`, `DTSTAMP:${stamp}`,
      ...when, `SUMMARY:${icsText(it.title)}`, ...(it.details ? [`DESCRIPTION:${icsText(it.details)}`] : []), 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
