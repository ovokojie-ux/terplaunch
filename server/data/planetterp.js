// PlanetTerp (planetterp.com): a student-run, unofficial site with UMD grade data and reviews.
// Shown in TerpLaunch with that label and a link. Free API, no key.
//  - Monthly: average GPA for every course and the average rating for every professor (bulk, 100 per request).
//  - On demand: a course's grade breakdown, fetched the first time someone opens that course, kept 30 days.
import { getJson } from '../http.js';
import { getDb, tx, nowIso, parseJson } from '../db.js';

export const PT = 'https://planetterp.com/api/v1';
export const PT_SITE = 'https://planetterp.com';
const GRADE_KEYS = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F', 'W', 'Other'];
const POINTS = { 'A+': 4, A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, 'C-': 1.7, 'D+': 1.3, D: 1, 'D-': 0.7, F: 0 };
const GRADE_DAYS = 30;

async function pages(path, fetchJson, log, label) {
  const out = [];
  for (let offset = 0; ; offset += 100) {
    const page = await fetchJson(`${PT}/${path}${path.includes('?') ? '&' : '?'}limit=100&offset=${offset}`);
    if (!Array.isArray(page)) throw new Error(`PlanetTerp ${path}: unexpected reply`);
    out.push(...page);
    if (offset % 2000 === 0 && offset) log(`  ${label}: ${out.length}`);
    if (page.length < 100) return out;
    if (offset > 100_000) throw new Error('PlanetTerp paging did not end');
  }
}

/** Bulk import of course GPAs and professor ratings. */
export async function importPlanetTerp({ fetchJson = getJson, log = () => {}, minCourses = 3000 } = {}) {
  const courses = await pages('courses', fetchJson, log, 'courses');
  const profs = await pages('professors?type=professor', fetchJson, log, 'professors');
  if (courses.length < minCourses) throw new Error(`Only ${courses.length} courses from PlanetTerp; keeping the old copy.`);
  const db = getDb(), now = nowIso();
  tx(() => {
    db.prepare('DELETE FROM pt_courses').run();
    const c = db.prepare('INSERT OR REPLACE INTO pt_courses (id, avg_gpa, fetched_at) VALUES (?, ?, ?)');
    for (const x of courses) if (/^[A-Z]{4}\d{3}[A-Z]?$/.test(x.name || '')) c.run(x.name, Number.isFinite(x.average_gpa) ? Math.round(x.average_gpa * 100) / 100 : null, now);
    db.prepare('DELETE FROM pt_professors').run();
    const p = db.prepare('INSERT OR REPLACE INTO pt_professors (name, slug, rating, fetched_at) VALUES (?, ?, ?, ?)');
    for (const x of profs) if (x.name && x.slug) p.run(x.name, x.slug, Number.isFinite(x.average_rating) ? Math.round(x.average_rating * 100) / 100 : null, now);
    db.prepare('INSERT OR REPLACE INTO data_runs (name, finished_at, detail) VALUES (?, ?, ?)').run('planetterp', now, `${courses.length} courses, ${profs.length} professors`);
  });
  return { courses: courses.length, professors: profs.length };
}

export const lastPlanetTerpRun = () => getDb().prepare("SELECT finished_at AS at, detail FROM data_runs WHERE name = 'planetterp'").get() || null;

/**
 * Turn PlanetTerp's per-section rows into a summary: overall counts and GPA, and per professor,
 * over the most recent `years` years of data.
 */
export function summarizeGrades(rows, { years = 4 } = {}) {
  const sems = [...new Set(rows.map(r => r.semester))].sort();
  if (!sems.length) return null;
  const last = sems.at(-1);
  const cutoff = String(+last.slice(0, 4) - years) + last.slice(4);
  const recent = rows.filter(r => r.semester > cutoff);
  const tally = list => {
    const counts = Object.fromEntries(GRADE_KEYS.map(k => [k, 0]));
    for (const r of list) for (const k of GRADE_KEYS) counts[k] += +r[k] || 0;
    const graded = Object.keys(POINTS).reduce((n, k) => n + counts[k], 0);
    const pts = Object.entries(POINTS).reduce((n, [k, v]) => n + counts[k] * v, 0);
    const all = Object.values(counts).reduce((a, b) => a + b, 0);
    return {
      students: all, gpa: graded ? Math.round((pts / graded) * 100) / 100 : null,
      aRate: graded ? Math.round(((counts['A+'] + counts.A + counts['A-']) / graded) * 100) : null,
      wRate: all ? Math.round((counts.W / all) * 100) : null,
      counts,
    };
  };
  const byProf = {};
  for (const r of recent) (byProf[r.professor || 'Unknown'] ??= []).push(r);
  return {
    from: recent.map(r => r.semester).sort()[0], to: last, years,
    overall: tally(recent),
    professors: Object.entries(byProf).map(([name, list]) => ({ name, sections: list.length, lastTaught: list.map(r => r.semester).sort().at(-1), ...tally(list) }))
      .sort((a, b) => b.lastTaught.localeCompare(a.lastTaught) || b.students - a.students),
  };
}

/** A course's grade breakdown, from cache or fetched now (null if PlanetTerp has none). */
export async function courseGrades(id, { fetchJson = getJson, now = Date.now() } = {}) {
  const db = getDb();
  const row = db.prepare('SELECT summary_json, fetched_at FROM pt_grades WHERE course_id = ?').get(id);
  if (row && now - Date.parse(row.fetched_at) < GRADE_DAYS * 86_400_000) return parseJson(row.summary_json, null);
  let rows;
  try { rows = await fetchJson(`${PT}/grades?course=${encodeURIComponent(id)}`); }
  catch (e) {
    if (e.status === 400 || e.status === 404) rows = []; // PlanetTerp doesn't know this course
    else if (row) return parseJson(row.summary_json, null); // keep the old copy if the site is down
    else throw e;
  }
  const summary = Array.isArray(rows) ? summarizeGrades(rows) : null;
  db.prepare('INSERT OR REPLACE INTO pt_grades (course_id, summary_json, fetched_at) VALUES (?, ?, ?)').run(id, JSON.stringify(summary), new Date(now).toISOString());
  return summary;
}

// ---- lookups used when showing courses ----
export function courseGpa(id) {
  const r = getDb().prepare('SELECT avg_gpa FROM pt_courses WHERE id = ?').get(id);
  return r?.avg_gpa ?? null;
}
export function professor(name) {
  const r = getDb().prepare('SELECT name, slug, rating FROM pt_professors WHERE name = ?').get(name);
  return r ? { name: r.name, rating: r.rating, url: `${PT_SITE}/professor/${r.slug}` } : null;
}
export const courseUrl = id => `${PT_SITE}/course/${id}`;
