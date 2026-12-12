// A week at UMD (E8): real class sections on a week grid, plus real campus events from a real week that
// fit around them. Times are College Park time (America/New_York).
import { DAYS } from './schedule.js';
import { dateFormat } from './text.js';

const TZ = 'America/New_York';
const WEEKDAYS = ['M', 'Tu', 'W', 'Th', 'F'];
const SHORT = { Mon: 'M', Tue: 'Tu', Wed: 'W', Thu: 'Th', Fri: 'F', Sat: 'Sa', Sun: 'Su' };

/** Day code ('M'…'Su') and minutes after midnight of an instant, in College Park time. */
export function campusTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(+d)) return null;
  const parts = Object.fromEntries(dateFormat({ timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map(p => [p.type, p.value]));
  return { day: SHORT[parts.weekday], minutes: +parts.hour * 60 + +parts.minute, date: `${parts.year}-${parts.month}-${parts.day}` };
}

/**
 * The Monday-to-Friday week to show events from: this week on a weekday, next week on a weekend.
 * Returns { monday: 'YYYY-MM-DD', friday, from: ISO, to: ISO } (from/to padded a day for time zones).
 */
export function eventWeek(now = new Date()) {
  const t = campusTime(now);
  const [y, m, d] = t.date.split('-').map(Number);
  const back = { M: 0, Tu: 1, W: 2, Th: 3, F: 4, Sa: -2, Su: -1 }[t.day];
  const mon = new Date(Date.UTC(y, m - 1, d - back));
  const fri = new Date(+mon + 4 * 86400000);
  const ymd = x => x.toISOString().slice(0, 10);
  return { monday: ymd(mon), friday: ymd(fri), from: new Date(+mon - 86400000).toISOString(), to: new Date(+fri + 2 * 86400000).toISOString() };
}

/**
 * Events that fit the week: on a weekday of that week, between 8am and 10pm, at most 4 hours, not
 * overlapping a class (blocks: [{ day, start, end }]). Events that mention a keyword come first, then by
 * start time; at most `perDay` a day, and they don't overlap each other.
 * Returns [{ id, day, start, end, name, organization, location, url, match }].
 */
export function fitEvents(events, blocks, { week, keywords = [], perDay = 2 } = {}) {
  const words = keywords.map(k => String(k).toLowerCase().trim()).filter(k => k.length >= 3);
  const inWeek = date => !week || (date >= week.monday && date <= week.friday);
  const out = [];
  const list = [];
  for (const e of events || []) {
    const a = campusTime(e.startsAt), b = campusTime(e.endsAt || e.startsAt);
    if (!a || !b || a.date !== b.date || !inWeek(a.date) || !WEEKDAYS.includes(a.day)) continue;
    const end = e.endsAt ? b.minutes : a.minutes + 60;
    if (a.minutes < 8 * 60 || end > 22 * 60 || end <= a.minutes || end - a.minutes > 240) continue;
    if (blocks.some(x => x.day === a.day && x.start < end && a.minutes < x.end)) continue;
    const text = `${e.name} ${e.organization || ''} ${e.description || ''}`.toLowerCase();
    list.push({ id: e.id, day: a.day, start: a.minutes, end, name: e.name, organization: e.organization || '', location: e.location || '', url: e.url || '', match: words.filter(w => text.includes(w)) });
  }
  list.sort((x, y) => y.match.length - x.match.length || x.start - y.start);
  for (const ev of list) {
    const same = out.filter(o => o.day === ev.day);
    if (same.length >= perDay || same.some(o => o.start < ev.end && ev.start < o.end)) continue;
    out.push(ev);
  }
  return out.sort((x, y) => DAYS.indexOf(x.day) - DAYS.indexOf(y.day) || x.start - y.start);
}

/** The week in numbers, from class blocks: minutes in class, days on campus, earliest start, latest end, the longest day. */
export function weekFacts(blocks) {
  const byDay = {};
  for (const b of blocks) (byDay[b.day] ??= []).push(b);
  let longest = null;
  for (const [day, list] of Object.entries(byDay)) {
    const span = Math.max(...list.map(b => b.end)) - Math.min(...list.map(b => b.start));
    if (!longest || span > longest.minutes) longest = { day, minutes: span };
  }
  return {
    inClass: blocks.reduce((n, b) => n + (b.end - b.start), 0),
    days: Object.keys(byDay).length,
    earliest: blocks.length ? Math.min(...blocks.map(b => b.start)) : null,
    latest: blocks.length ? Math.max(...blocks.map(b => b.end)) : null,
    longest,
  };
}
