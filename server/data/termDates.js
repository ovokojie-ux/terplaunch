// Semester dates from the Office of the Registrar's "Standard Registration Dates & Deadlines" page
// (registrar.umd.edu/calendars/standard-registration-dates-deadlines): first and last day of classes,
// breaks and holidays with no classes, final exams, and every registration deadline. The schedule
// builder uses them for the calendar file (.ics) so weekly classes stop at breaks and at the end of term.
//   npm run data:dates          (the scheduler also refreshes them once a month)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getText } from '../http.js';
import { getDb, nowIso, parseJson } from '../db.js';
import { decodeEntities, normalizeWhitespace } from '../../shared/text.js';

export const DATES_PAGE = 'https://registrar.umd.edu/calendars/standard-registration-dates-deadlines';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const DATES_SNAPSHOT = path.join(ROOT, 'datasets/umd/term-dates.json');

const text = html => normalizeWhitespace(decodeEntities(String(html).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')));
const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const isoDate = s => {
  const m = /([A-Z][a-z]{2})\w* (\d{1,2}), (\d{4})/.exec(s);
  return m && MONTHS[m[1]] ? `${m[3]}-${String(MONTHS[m[1]]).padStart(2, '0')}-${m[2].padStart(2, '0')}` : null;
};

/** "Spring 2027" -> "202701", "Fall 2026" -> "202608". */
export function termCode(label) {
  const m = /(Spring|Fall)\s+(\d{4})/i.exec(label || '');
  return m ? m[2] + (/spring/i.test(m[1]) ? '01' : '08') : null;
}

/** The term menu: [{ id, label, term, selected }]. */
export function parseTermMenu(html) {
  const sel = html.match(/<select[^>]*name="field_academic_terms_target_id"[\s\S]*?<\/select>/)?.[0] || '';
  return [...sel.matchAll(/<option value="(\d+)"([^>]*)>([^<]+)/g)].map(m => ({ id: m[1], label: text(m[3]), term: termCode(text(m[3])), selected: /selected/.test(m[2]) }));
}

/** One term's table -> { label, term, firstDay, lastDay, finals, noClasses: [{ name, from, to }], events: [...] }. */
export function parseTermDates(html) {
  const menu = parseTermMenu(html);
  const label = menu.find(t => t.selected)?.label || null;
  const events = [];
  for (const row of html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
    const cell = row[1].match(/views-field-field-event[^>]*>([\s\S]*?)<\/td>/)?.[1];
    const when = row[1].match(/views-field-nothing-1[^>]*>([\s\S]*?)<\/td>/)?.[1];
    if (!cell || !when) continue;
    const name = text(cell.match(/<strong>([\s\S]*?)<\/strong>/)?.[1] || '').replace(/[\s-]+$/, '');
    const dates = [...text(when).matchAll(/[A-Z][a-z]{2} \d{1,2}, \d{4}/g)].map(m => isoDate(m[0]));
    if (!name || !dates.length) continue;
    const note = text(cell.replace(/<strong>[\s\S]*?<\/strong>/, '')).replace(/^[\s-]+/, '');
    events.push({ name, note, from: dates[0], to: dates[1] || dates[0] });
  }
  const find = re => events.find(e => re.test(e.name));
  // Days without classes: breaks, holidays the university closes for, and anything marked "No classes".
  const noClasses = events.filter(e => /\bbreak\b|holiday|\bday\b.*closed|labor day|juneteenth|thanksgiving|martin luther king/i.test(e.name) || /no classes|university closed/i.test(e.note))
    .filter(e => !/reading day/i.test(e.name))
    .map(e => ({ name: e.name, from: e.from, to: e.to }));
  return {
    label, term: termCode(label),
    firstDay: find(/^first day of classes/i)?.from || null,
    lastDay: find(/^last day of classes/i)?.from || null,
    finals: (e => (e ? { from: e.from, to: e.to } : null))(find(/^final exam/i)),
    noClasses, events,
  };
}

/** Fetch the current and upcoming fall/spring terms (the ones Testudo might show). */
export async function importTermDates({ fetchText = getText, log = () => {} } = {}) {
  const menu = parseTermMenu(await fetchText(DATES_PAGE));
  if (!menu.length) throw new Error('The registrar page has no term menu; it may have changed.');
  const now = new Date().getFullYear();
  const wanted = menu.filter(t => t.term && +t.term.slice(0, 4) >= now - 1);
  const out = [];
  for (const t of wanted) {
    const d = parseTermDates(await fetchText(`${DATES_PAGE}?field_academic_terms_target_id=${t.id}`));
    if (d.term !== t.term || !d.firstDay || !d.lastDay) { log(`  ${t.label}: no first/last day of classes yet, skipped`); continue; }
    out.push(d);
    log(`  ${d.label}: classes ${d.firstDay} to ${d.lastDay}, ${d.noClasses.length} breaks/holidays`);
  }
  if (!out.length) throw new Error('No term dates found on the registrar page.');
  const db = getDb(), at = nowIso();
  const up = db.prepare(`INSERT INTO term_dates (term, label, first_day, last_day, data_json, fetched_at) VALUES (?,?,?,?,?,?)
    ON CONFLICT(term) DO UPDATE SET label = excluded.label, first_day = excluded.first_day, last_day = excluded.last_day, data_json = excluded.data_json, fetched_at = excluded.fetched_at`);
  for (const d of out) up.run(d.term, d.label, d.firstDay, d.lastDay, JSON.stringify(d), at);
  db.prepare('INSERT OR REPLACE INTO data_runs (name, finished_at, detail) VALUES (?, ?, ?)').run('term-dates', at, out.map(d => d.label).join(', '));
  return out;
}

export const lastTermDatesRun = () => getDb().prepare("SELECT finished_at AS at, detail FROM data_runs WHERE name = 'term-dates'").get() || null;

let snapshot;
/** A term's dates: from the database, else the saved snapshot. null when we don't have them. */
export function termDates(term) {
  const row = getDb().prepare('SELECT data_json, fetched_at FROM term_dates WHERE term = ?').get(String(term));
  if (row) return { ...parseJson(row.data_json, {}), fetchedAt: row.fetched_at, source: DATES_PAGE };
  try { snapshot ??= JSON.parse(fs.readFileSync(DATES_SNAPSHOT, 'utf8')); } catch { snapshot = { terms: {} }; }
  const d = snapshot.terms?.[term];
  return d ? { ...d, fetchedAt: snapshot.fetchedAt, source: DATES_PAGE } : null;
}

/** Every term we have dates for (the database first, the saved snapshot otherwise). */
export function allTermDates() {
  try { snapshot ??= JSON.parse(fs.readFileSync(DATES_SNAPSHOT, 'utf8')); } catch { snapshot = { terms: {} }; }
  const out = new Map(Object.entries(snapshot.terms || {}).map(([k, v]) => [k, { ...v, term: v.term || k, fetchedAt: snapshot.fetchedAt }]));
  for (const r of getDb().prepare('SELECT term, data_json, fetched_at FROM term_dates').all()) out.set(r.term, { ...parseJson(r.data_json, {}), term: r.term, fetchedAt: r.fetched_at });
  return [...out.values()];
}

/**
 * UMD's official dates that touch [from, to] (YYYY-MM-DD), for "This week". Repeats across terms count once,
 * under the latest term that lists them: the registrar puts May's Commencement on the Fall page too, and it
 * belongs to Spring.
 */
export function datesBetween(from, to) {
  const seen = new Map(), items = [];
  let fetchedAt = null;
  for (const t of allTermDates().sort((a, b) => String(a.term).localeCompare(String(b.term)))) {
    const list = [...(t.events || []), ...(t.noClasses || []).map(n => ({ ...n, note: '' })), ...(t.finals ? [{ name: 'Final exams', from: t.finals.from, to: t.finals.to, note: '' }] : [])];
    for (const e of list) {
      if (!e.from || (e.to || e.from) < from || e.from > to) continue;
      const k = `${e.name}|${e.from}`;
      const item = { term: t.term, label: t.label, name: e.name, note: e.note || '', from: e.from, to: e.to || e.from, source: DATES_PAGE };
      if (seen.has(k)) { items[seen.get(k)] = item; continue; }
      seen.set(k, items.length);
      items.push(item);
    }
    if (t.fetchedAt && (!fetchedAt || t.fetchedAt > fetchedAt)) fetchedAt = t.fetchedAt;
  }
  return { items: items.sort((a, b) => a.from.localeCompare(b.from) || a.name.localeCompare(b.name)), source: DATES_PAGE, fetchedAt };
}
