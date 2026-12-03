// Minimal iCalendar (RFC 5545) parser + generator: enough for Google Calendar / Outlook / Localist
// feeds that student orgs and departments publish, including simple weekly/daily recurrences.

import { zonedToUtc } from './time.js';

function unfold(text) { return String(text).replace(/\r\n/g, '\n').replace(/\n[ \t]/g, ''); }

function unescapeText(s = '') {
  return s.replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
}

function parseDate(value, params = {}) {
  const v = value.trim();
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) { const d = new Date(v); return isNaN(d) ? null : { date: d, allDay: false }; }
  const [, y, mo, d, h, mi, s, z] = m;
  if (!h) return { date: zonedToUtc(+y, +mo, +d, 0, 0, 0, params.TZID || 'America/New_York'), allDay: true };
  if (z) return { date: new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s || 0))), allDay: false };
  return { date: zonedToUtc(+y, +mo, +d, +h, +mi, +(s || 0), params.TZID || 'America/New_York'), allDay: false };
}

export function parseIcs(text, { horizonDays = 90 } = {}) {
  const lines = unfold(text).split('\n');
  const events = [];
  let cur = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = { params: {} }; continue; }
    if (line === 'END:VEVENT') { if (cur) events.push(cur); cur = null; continue; }
    if (!cur) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const left = line.slice(0, idx), value = line.slice(idx + 1);
    const [name, ...paramParts] = left.split(';');
    const params = Object.fromEntries(paramParts.map(p => p.split('=')).map(([k, v]) => [k.toUpperCase(), (v || '').replace(/^"|"$/g, '')]));
    const key = name.toUpperCase();
    if (key === 'DTSTART' || key === 'DTEND') cur[key] = parseDate(value, params);
    else if (key === 'EXDATE') (cur.EXDATE ||= []).push(...value.split(',').map(v => parseDate(v, params)?.date?.getTime()).filter(Boolean));
    else cur[key] = unescapeText(value);
  }
  const now = Date.now(), horizon = now + horizonDays * 86400000;
  const out = [];
  for (const e of events) {
    if (!e.DTSTART?.date || /CANCELLED/i.test(e.STATUS || '')) continue;
    const start = e.DTSTART.date, end = e.DTEND?.date || new Date(start.getTime() + 3600000);
    const dur = end - start;
    const base = { uid: e.UID || `${e.SUMMARY}-${start.toISOString()}`, name: e.SUMMARY || 'Untitled event', description: e.DESCRIPTION || '', location: e.LOCATION || '', url: e.URL || null, allDay: e.DTSTART.allDay, categories: e.CATEGORIES ? e.CATEGORIES.split(',').map(s => s.trim()) : [] };
    const occurrences = e.RRULE ? expandRrule(start, e.RRULE, horizon, e.EXDATE || []) : [start];
    for (const s of occurrences) {
      if (s.getTime() + dur < now || s.getTime() > horizon) continue;
      out.push({ ...base, uid: e.RRULE ? `${base.uid}@${s.toISOString()}` : base.uid, startsAt: s.toISOString(), endsAt: new Date(s.getTime() + dur).toISOString() });
    }
  }
  return out;
}

const DAY = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
function expandRrule(start, rrule, horizon, exdates) {
  const r = Object.fromEntries(rrule.split(';').map(p => p.split('=')));
  const freq = r.FREQ, interval = +(r.INTERVAL || 1);
  const until = r.UNTIL ? parseDate(r.UNTIL)?.date?.getTime() : null;
  const count = r.COUNT ? +r.COUNT : null;
  const limit = Math.min(horizon, until || Infinity);
  const out = [];
  if (freq === 'DAILY' || (freq === 'WEEKLY' && !r.BYDAY)) {
    const step = (freq === 'DAILY' ? 1 : 7) * interval * 86400000;
    for (let t = start.getTime(), i = 0; t <= limit && (!count || i < count) && i < 500; t += step, i++) if (!exdates.includes(t)) out.push(new Date(t));
  } else if (freq === 'WEEKLY') {
    const days = r.BYDAY.split(',').map(d => DAY[d.slice(-2)]).filter(d => d != null);
    let n = 0;
    const weekStart = start.getTime() - start.getUTCDay() * 86400000;
    for (let w = 0; w < 120 && (!count || n < count); w += interval) {
      for (const d of days.sort()) {
        const t = weekStart + (w * 7 + d) * 86400000;
        if (t < start.getTime()) continue;
        if (t > limit || (count && n >= count)) return out;
        n++;
        if (!exdates.includes(t)) out.push(new Date(t));
      }
    }
  } else if (freq === 'MONTHLY') {
    for (let i = 0, d = new Date(start); d.getTime() <= limit && (!count || i < count) && i < 36; i++) {
      if (!exdates.includes(d.getTime())) out.push(new Date(d));
      d = new Date(d); d.setUTCMonth(d.getUTCMonth() + interval);
    }
  } else out.push(start);
  return out;
}

// ------------------------------------------------------------------ generator (.ics download)
function icsEscape(s = '') { return String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); }
function icsDate(iso) { return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
function fold(line) {
  const out = [];
  let s = line;
  while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74); }
  out.push(s);
  return out.join('\r\n');
}

/** items: [{ uid, title, startsAt, endsAt, location, description, url, alarms: [minutesBefore] }] */
export function buildIcs(items, { name = 'TerpLaunch' } = {}) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TerpLaunch//Unofficial UMD career hub//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${icsEscape(name)}`];
  for (const it of items) {
    lines.push('BEGIN:VEVENT', `UID:${it.uid}`, `DTSTAMP:${icsDate(new Date().toISOString())}`, `DTSTART:${icsDate(it.startsAt)}`, `DTEND:${icsDate(it.endsAt || new Date(new Date(it.startsAt).getTime() + 3600000).toISOString())}`,
      `SUMMARY:${icsEscape(it.title)}`);
    if (it.location) lines.push(`LOCATION:${icsEscape(it.location)}`);
    if (it.description || it.url) lines.push(`DESCRIPTION:${icsEscape([it.description, it.url].filter(Boolean).join('\n\n'))}`);
    if (it.url) lines.push(`URL:${it.url}`);
    for (const m of it.alarms || [1440, 60]) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(it.title)}`, `TRIGGER:-PT${m}M`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function googleCalendarUrl(it) {
  const p = new URLSearchParams({ action: 'TEMPLATE', text: it.title, dates: `${icsDate(it.startsAt)}/${icsDate(it.endsAt || new Date(new Date(it.startsAt).getTime() + 3600000).toISOString())}`, details: [it.description?.slice(0, 900), it.url].filter(Boolean).join('\n\n'), location: it.location || '' });
  return `https://calendar.google.com/calendar/render?${p}`;
}
