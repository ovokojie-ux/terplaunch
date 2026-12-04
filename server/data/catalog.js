// The course catalog the plan builder works from.
// With Testudo terms in the database: every undergraduate course offered in them (title, credits, Gen Ed,
// prerequisites, cross-listings, terms offered, a short description). Without them (a fresh copy of the project):
// the saved snapshot in datasets/umd/requirement-courses.json, which covers every course the degree requirements
// name plus every Gen Ed course. Either way it's the compact form shared/courseFacts.js reads.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, parseJson } from '../db.js';
import { catalogFrom } from '../../shared/courseFacts.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SNAPSHOT = path.join(ROOT, 'datasets/umd/requirement-courses.json');
const CODE = /\b[A-Z]{4}\s?\d{3}[A-Z]?\b/g;

/** Testudo courses in the database, merged across terms: Map(id -> compact record). */
export function testudoRecords(db = getDb(), { undergradOnly = false } = {}) {
  const rows = db.prepare(`SELECT term, id, title, credits_min, credits_max, gen_ed_json, reqs_json, prereq_ids_json, description
    FROM courses ${undergradOnly ? 'WHERE level < 500' : ''} ORDER BY term`).all();
  const out = new Map();
  for (const r of rows) {
    const reqs = parseJson(r.reqs_json, {});
    const prev = out.get(r.id);
    // The newest term wins for everything except the list of terms offered.
    out.set(r.id, {
      t: r.title,
      c: [r.credits_min, r.credits_max],
      g: parseJson(r.gen_ed_json, []).map(g => g[0]),
      p: parseJson(r.prereq_ids_json, []),
      x: [...String(reqs['Cross-listed with'] || '').matchAll(CODE)].map(m => m[0].replace(/\s/, '')),
      o: [...(prev?.o || []), r.term],
      r: reqs.Prerequisite || undefined,
      z: reqs.Restriction || undefined,
      d: r.description ? String(r.description).slice(0, 400) : undefined,
    });
  }
  return out;
}

let cached = null;
let snapshotCache = null;
const readSnapshot = () => (snapshotCache ??= JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8')));

/** The catalog (rebuilt when a new Testudo import lands). -> { ...catalogFrom(), source } */
export function planCatalog() {
  const db = getDb();
  const terms = db.prepare('SELECT term, label, fetched_at FROM course_terms ORDER BY term').all();
  const stamp = terms.map(t => `${t.term}@${t.fetched_at}`).join(',');
  if (cached?.stamp === stamp) return cached.catalog;
  let catalog;
  if (terms.length) {
    const snap = readSnapshot();
    const courses = Object.fromEntries(testudoRecords(db, { undergradOnly: true }));
    // Courses the requirements name that aren't on these schedules still count when a plan lists them.
    const pt = new Set(db.prepare('SELECT id FROM pt_courses').all().map(r => r.id));
    const pastOnly = [...new Set([...(snap.pastOnly || []), ...Object.keys(snap.courses).filter(id => !courses[id] && pt.has(id))])];
    catalog = catalogFrom({ about: { terms: terms.map(t => ({ term: t.term, label: t.label })) }, courses, pastOnly });
    catalog.source = 'database';
  } else {
    catalog = catalogFrom(readSnapshot());
    catalog.source = 'snapshot';
  }
  cached = { stamp, catalog };
  return catalog;
}
