// UMD Schedule of Classes (app.testudo.umd.edu/soc): every course offered in a term, and its sections
// with open seats. Public pages; fetched politely through server/http.js (2 at a time, spaced out).
//   npm run data:courses                 the term Testudo shows by default
//   npm run data:courses -- --term 202708
//   npm run data:courses -- --seats-only refresh open seats for terms already imported
import { getText } from '../http.js';
import { getDb, tx, nowIso, parseJson } from '../db.js';
import { decodeEntities, normalizeWhitespace } from '../../shared/text.js';

export const SOC = 'https://app.testudo.umd.edu/soc';
const text = html => normalizeWhitespace(decodeEntities(String(html).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')));
const COURSE_ID = /\b[A-Z]{4}\d{3}[A-Z]?\b/g;

/** Terms in the term menu, and the one Testudo selects by default. */
export function parseTerms(html) {
  const terms = [...html.matchAll(/<option[^>]*value="(\d{6})"([^>]*)>([^<]+)</g)].map(m => ({ term: m[1], label: text(m[3]), selected: /selected/.test(m[2]) }));
  return { terms, current: terms.find(t => t.selected)?.term || terms[0]?.term || null };
}

/** Department prefixes on a term's front page: [{ code, name }]. */
export function parseDepartments(html) {
  return [...html.matchAll(/<span class="prefix-abbrev[^"]*">([A-Z]{4})<\/span>\s*<span class="prefix-name[^"]*">([^<]+)</g)]
    .map(m => ({ code: m[1], name: text(m[2]) }));
}

/** Courses on a department page. */
export function parseCourses(html) {
  const out = [];
  const starts = [...html.matchAll(/<div id="([A-Z]{4}\d{3}[A-Z]?)" class="course">/g)];
  starts.forEach((m, i) => {
    const block = html.slice(m.index, starts[i + 1]?.index ?? html.length);
    const id = m[1];
    const pick = cls => block.match(new RegExp(`class="${cls}">([^<]*)<`))?.[1];
    const min = parseFloat(pick('course-min-credits')), max = parseFloat(pick('course-max-credits'));
    const genEd = [...block.matchAll(/class="course-subcategory">\s*<a[^>]*title="([^"]*)"[^>]*>([A-Z]{4})<\/a>/g)].map(g => [g[2], text(g[1])]);
    const grading = [...(block.match(/<span class="grading-method">([\s\S]*?)<\/span>\s*<\/div>/)?.[1] || '').matchAll(/<abbr title="([^"]+)"/g)].map(g => g[1]);
    // Requirement lines look like <strong>Prerequisite:</strong> MATH140. Everything else is the description.
    const texts = [...block.matchAll(/<div class="(?:approved-)?course-text">([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/g)].map(t => t[1]);
    const reqs = {}; const desc = [];
    for (const t of texts) {
      const parts = [...t.matchAll(/<strong>([^<:]+):?<\/strong>([\s\S]*?)(?=<strong>|$)/g)];
      if (parts.length) for (const p of parts) reqs[text(p[1]).replace(/:$/, '')] = text(p[2]);
      else if (text(t)) desc.push(text(t));
    }
    const prereqIds = [...new Set(((reqs.Prerequisite || '') + ' ' + (reqs.Corequisite || '')).match(COURSE_ID) || [])].filter(x => x !== id);
    out.push({
      id, dept: id.slice(0, 4), level: Math.floor(parseInt(id.slice(4, 7), 10) / 100) * 100,
      title: text(pick('course-title') || ''),
      credits_min: Number.isFinite(min) ? min : null, credits_max: Number.isFinite(max) ? max : (Number.isFinite(min) ? min : null),
      genEd, grading, reqs, prereqIds, description: desc.join(' '),
    });
  });
  return out;
}

/** Sections from the sections endpoint: { CMSC131: [{ section, instructors, seats, open, waitlist, holdfile, delivery, meetings }] }. */
export function parseSections(html) {
  const out = {};
  const courses = [...html.matchAll(/<div id="([A-Z]{4}\d{3}[A-Z]?)" class="course-sections">/g)];
  courses.forEach((c, ci) => {
    const cblock = html.slice(c.index, courses[ci + 1]?.index ?? html.length);
    const secs = [...cblock.matchAll(/<div class="section( [^"]*)?">/g)];
    out[c[1]] = secs.map((s, si) => {
      const b = cblock.slice(s.index, secs[si + 1]?.index ?? cblock.length);
      const num = cls => { const v = b.match(new RegExp(`class="${cls}">\\s*(\\d+)`))?.[1]; return v == null ? null : +v; };
      // Each row under class-days-container is one meeting (lecture, discussion, lab) or a note
      // such as "Class time/details on ELMS" or "Contact department or instructor for details."
      const days = b.slice(b.indexOf('class-days-container'));
      const meetings = b.includes('class-days-container') ? days.split('<div class="row">').slice(1).map(r => {
        const g = cls => text(r.match(new RegExp(`class="${cls}"[^>]*>([\\s\\S]*?)</span>`))?.[1] || '');
        const m = { days: g('section-days'), start: g('class-start-time'), end: g('class-end-time'), building: g('building-code'), room: g('class-room'), type: g('class-type'),
          note: text(r.match(/class="[^"]*\b(?:elms-)?class-message"[^>]*>([\s\S]*?)<\/(?:span|div)>/)?.[1] || '') };
        if (!m.building) m.building = g('class-building').toUpperCase() === 'ONLINE' ? 'ONLINE' : '';
        return Object.fromEntries(Object.entries(m).filter(([, v]) => v));
      }).filter(m => Object.keys(m).length) : [];
      const cls = s[1] || '';
      return {
        section: text(b.match(/class="section-id">([\s\S]*?)<\/span>/)?.[1] || ''),
        instructors: [...b.matchAll(/class="section-instructor">([^<]*)</g)].map(x => text(x[1])).filter(Boolean),
        seats: num('total-seats-count'), open: num('open-seats-count'), waitlist: num('waitlist-count'), holdfile: num('holdfile-count'),
        delivery: /delivery-online/.test(cls) ? 'online' : /delivery-blended/.test(cls) ? 'blended' : 'f2f',
        meetings,
      };
    }).filter(x => x.section);
  });
  return out;
}

export async function fetchSections(term, ids, fetchText = getText) {
  const out = {};
  // Keep each request's address short: about 60 courses per request.
  for (let i = 0; i < ids.length; i += 60) Object.assign(out, parseSections(await fetchText(`${SOC}/${term}/sections?courseIds=${ids.slice(i, i + 60).join(',')}`)));
  return out;
}

function saveSections(db, term, sections) {
  const ins = db.prepare(`INSERT OR REPLACE INTO course_sections (term, course_id, section, instructors_json, seats, open_seats, waitlist, holdfile, delivery, meetings_json) VALUES (?,?,?,?,?,?,?,?,?,?)`);
  for (const [cid, list] of Object.entries(sections)) {
    db.prepare('DELETE FROM course_sections WHERE term = ? AND course_id = ?').run(term, cid);
    for (const s of list) ins.run(term, cid, s.section, JSON.stringify(s.instructors), s.seats, s.open, s.waitlist, s.holdfile, s.delivery, JSON.stringify(s.meetings));
  }
}

/** Import every course and section for a term. Replaces that term's earlier copy only when the new one looks complete. */
export async function importTerm(term, { log = () => {}, fetchText = getText, minDepts = 100, minCourses = 1000 } = {}) {
  const root = await fetchText(`${SOC}/${term}`);
  const { terms } = parseTerms(root);
  const label = terms.find(t => t.term === term)?.label || term;
  const depts = parseDepartments(root);
  if (depts.length < minDepts) throw new Error(`Testudo listed only ${depts.length} departments for ${term}; not importing.`);
  const all = [], sections = {};
  for (const [i, d] of depts.entries()) {
    const courses = parseCourses(await fetchText(`${SOC}/${term}/${d.code}`));
    all.push(...courses);
    if (courses.length) Object.assign(sections, await fetchSections(term, courses.map(c => c.id), fetchText));
    if ((i + 1) % 20 === 0 || i === depts.length - 1) log(`  ${i + 1}/${depts.length} departments, ${all.length} courses`);
  }
  if (all.length < minCourses) throw new Error(`Only ${all.length} courses found for ${term}; Testudo may have changed. Keeping the old copy.`);
  const db = getDb();
  tx(() => {
    const upDept = db.prepare('INSERT INTO course_depts (code, name) VALUES (?, ?) ON CONFLICT(code) DO UPDATE SET name = excluded.name');
    for (const d of depts) upDept.run(d.code, d.name);
    db.prepare('DELETE FROM courses WHERE term = ?').run(term);
    db.prepare('DELETE FROM course_sections WHERE term = ?').run(term);
    const ins = db.prepare(`INSERT INTO courses (term, id, dept, level, title, credits_min, credits_max, gen_ed_json, grading_json, reqs_json, prereq_ids_json, description) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
    for (const c of all) ins.run(term, c.id, c.dept, c.level, c.title, c.credits_min, c.credits_max, JSON.stringify(c.genEd), JSON.stringify(c.grading), JSON.stringify(c.reqs), JSON.stringify(c.prereqIds), c.description);
    saveSections(db, term, sections);
    const now = nowIso();
    db.prepare(`INSERT INTO course_terms (term, label, fetched_at, seats_at, course_count) VALUES (?,?,?,?,?)
      ON CONFLICT(term) DO UPDATE SET label = excluded.label, fetched_at = excluded.fetched_at, seats_at = excluded.seats_at, course_count = excluded.course_count`).run(term, label, now, now, all.length);
  });
  return { term, label, departments: depts.length, courses: all.length, sections: Object.values(sections).reduce((n, l) => n + l.length, 0) };
}

/** Refresh open seats for a term already imported (sections only). */
export async function refreshSeats(term, { log = () => {} } = {}) {
  const db = getDb();
  const byDept = {};
  for (const r of db.prepare('SELECT id, dept FROM courses WHERE term = ?').all(term)) (byDept[r.dept] ??= []).push(r.id);
  const depts = Object.keys(byDept);
  for (const [i, d] of depts.entries()) {
    const s = await fetchSections(term, byDept[d]);
    tx(() => saveSections(db, term, s));
    if ((i + 1) % 40 === 0) log(`  ${i + 1}/${depts.length} departments`);
  }
  db.prepare('UPDATE course_terms SET seats_at = ? WHERE term = ?').run(nowIso(), term);
}

/**
 * Seats right now for a few courses (the schedule builder's "check seats now"). Asks Testudo for
 * just these courses, saves the answer, and remembers it a few minutes so repeated clicks don't
 * hit Testudo again. -> { CMSC131: { at, sections } } (only courses Testudo still lists).
 */
const live = new Map();
export const LIVE_MINUTES = 4;
export async function liveSections(term, ids, { fetchText = getText, now = Date.now() } = {}) {
  const out = {}, need = [];
  for (const id of ids) {
    const hit = live.get(`${term}:${id}`);
    if (hit && now - hit.t < LIVE_MINUTES * 60_000) out[id] = { at: new Date(hit.t).toISOString(), sections: hit.sections };
    else need.push(id);
  }
  if (need.length) {
    const fresh = await fetchSections(term, need, fetchText);
    const db = getDb();
    tx(() => saveSections(db, term, Object.fromEntries(Object.entries(fresh).filter(([, list]) => list.length))));
    for (const [id, sections] of Object.entries(fresh)) {
      live.set(`${term}:${id}`, { t: now, sections });
      out[id] = { at: new Date(now).toISOString(), sections };
    }
    if (live.size > 5000) live.clear();
  }
  return out;
}

/** The term Testudo shows by default (usually the next one students register for). */
export async function currentTerm() {
  return parseTerms(await getText(`${SOC}/`)).current;
}

// ---- reading (used by the API) ----
const rowToCourse = r => r && ({
  id: r.id, term: r.term, dept: r.dept, level: r.level, title: r.title,
  credits: r.credits_min === r.credits_max || r.credits_max == null ? r.credits_min : `${r.credits_min}–${r.credits_max}`,
  genEd: parseJson(r.gen_ed_json, []), grading: parseJson(r.grading_json, []), reqs: parseJson(r.reqs_json, {}),
  prereqIds: parseJson(r.prereq_ids_json, []), description: r.description,
  testudo: `${SOC}/${r.term}/${r.dept}/${r.id}`,
});
const rowToSection = r => ({ section: r.section, instructors: parseJson(r.instructors_json, []), seats: r.seats, open: r.open_seats, waitlist: r.waitlist, holdfile: r.holdfile, delivery: r.delivery, meetings: parseJson(r.meetings_json, []) });

export function courseTerms() {
  return getDb().prepare('SELECT term, label, fetched_at AS fetchedAt, seats_at AS seatsAt, course_count AS courses FROM course_terms ORDER BY term DESC').all();
}
export const latestTerm = () => courseTerms()[0]?.term || null;

export function getCourse(id, term = latestTerm()) {
  const db = getDb();
  const c = rowToCourse(db.prepare('SELECT * FROM courses WHERE term = ? AND id = ?').get(term, String(id).toUpperCase()));
  if (!c) return null;
  c.sections = db.prepare('SELECT * FROM course_sections WHERE term = ? AND course_id = ? ORDER BY section').all(term, c.id).map(rowToSection);
  c.openSeats = c.sections.reduce((n, s) => n + (s.open || 0), 0);
  // Courses that list this one as a prerequisite (what it unlocks).
  c.unlocks = db.prepare(`SELECT c.id, c.title FROM courses c, json_each(c.prereq_ids_json) j WHERE c.term = ? AND j.value = ? ORDER BY c.id LIMIT 40`).all(term, c.id);
  return c;
}

/** Every undergraduate course in a term at or under a level, with open seats, for the schedule maker to rank. */
export function courseRows(term, maxLevel = 499) {
  return getDb().prepare(`SELECT c.*, (SELECT COALESCE(SUM(open_seats), 0) FROM course_sections s WHERE s.term = c.term AND s.course_id = c.id) AS open_seats
    FROM courses c WHERE c.term = ? AND c.level <= ? AND c.level < 500`).all(term, maxLevel).map(r => ({ ...rowToCourse(r), openSeats: r.open_seats }));
}

/** Search courses. q matches id or title or description; filters: dept, genEd code, level, open (has open seats). */
export function searchCourses({ q = '', term = latestTerm(), dept = '', genEd = '', level = 0, open = false, grad = false, limit = 30, offset = 0 } = {}) {
  if (!term) return { term: null, total: 0, results: [] };
  const where = ['c.term = ?'], args = [term];
  const qq = String(q).trim().slice(0, 80);
  let order = 'c.id', orderArgs = [];
  if (!grad && !+level) where.push('c.level < 500'); // undergraduate courses unless asked
  if (qq) {
    const asId = qq.replace(/\s+/g, '').toUpperCase();
    if (/^[A-Z]{4}\d{0,3}[A-Z]?$/.test(asId)) { where.push('c.id LIKE ?'); args.push(asId + '%'); }
    else {
      where.push('(c.title LIKE ? OR c.description LIKE ?)'); args.push(`%${qq}%`, `%${qq}%`);
      order = 'CASE WHEN c.title LIKE ? THEN 0 ELSE 1 END, c.level, c.id'; orderArgs = [`%${qq}%`]; // title matches first
    }
  }
  if (dept) { where.push('c.dept = ?'); args.push(String(dept).toUpperCase()); }
  if (genEd) { where.push(`EXISTS (SELECT 1 FROM json_each(c.gen_ed_json) g WHERE json_extract(g.value, '$[0]') = ?)`); args.push(String(genEd).toUpperCase()); }
  if (+level) { where.push('c.level = ?'); args.push(+level); }
  const seats = '(SELECT COALESCE(SUM(open_seats), 0) FROM course_sections s WHERE s.term = c.term AND s.course_id = c.id)';
  if (open) where.push(`${seats} > 0`);
  const db = getDb();
  const total = db.prepare(`SELECT COUNT(*) n FROM courses c WHERE ${where.join(' AND ')}`).get(...args).n;
  const rows = db.prepare(`SELECT c.*, ${seats} AS open_total, p.avg_gpa FROM courses c LEFT JOIN pt_courses p ON p.id = c.id WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`).all(...args, ...orderArgs, Math.min(+limit || 30, 100), Math.max(+offset || 0, 0));
  return { term, total, results: rows.map(r => ({ ...rowToCourse(r), openSeats: r.open_total, avgGpa: r.avg_gpa ?? null })) };
}
