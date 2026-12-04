// Check the hand-copied degree requirements (shared/data/requirements/) against our copy of Testudo and PlanetTerp,
// and save the facts for every course they name (title, credits, Gen Ed, prerequisites, terms offered) to
// datasets/umd/requirement-courses.json, so the tests and the plan builder can use them without the database.
//   npm run data:requirements          (needs `npm run data:courses` for the terms you want, and `npm run data:grades`)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REQUIREMENTS, REQUIREMENTS_READ } from '../../shared/data/requirements/index.js';
import { parseItem, isPattern, matchesPattern, parseSlot } from '../../shared/requirements.js';
import { getDb, closeDb, parseJson } from '../../server/db.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'datasets/umd/requirement-courses.json');
const CODE = /\b[A-Z]{4}\s?\d{3}[A-Z]?\b/g;

/** Every course code and pattern a program names. */
export function namedCodes(p) {
  const codes = new Set(), patterns = new Set();
  const add = it => { for (const c of parseItem(it).flat()) (isPattern(c) ? patterns : codes).add(c); };
  for (const g of p.groups) {
    [...(g.items || []), ...(g.from || []), ...(g.exclude || []), ...(g.labs || []), ...Object.values(g.areas || {}).flat(), ...Object.values(g.concentrations || {}).flat()].forEach(add);
    for (const l of g.limits || []) l.from.forEach(add);
  }
  for (const b of p.benchmarks || []) b.items.filter(i => !i.startsWith('#')).forEach(add);
  for (const r of p.rules || []) [...(r.exclude || []), ...(Array.isArray(r.labs) ? r.labs : [])].forEach(add);
  (p.labs || []).forEach(add);
  for (const t of p.sample) for (const s of t.items) { const slot = parseSlot(s); if (slot.type === 'course') slot.alts.flat().forEach(c => codes.add(c)); }
  return { codes, patterns };
}

function main() {
  const db = getDb();
  const terms = db.prepare('SELECT term, label FROM course_terms ORDER BY term').all();
  if (!terms.length) throw new Error('No Testudo terms in the database. Run `npm run data:courses` first.');
  const rows = db.prepare('SELECT term, id, title, credits_min, credits_max, gen_ed_json, reqs_json, prereq_ids_json FROM courses ORDER BY term').all();
  const testudo = new Map();
  for (const r of rows) {
    const reqs = parseJson(r.reqs_json, {});
    const prev = testudo.get(r.id);
    testudo.set(r.id, {
      t: r.title,
      c: [r.credits_min, r.credits_max],
      g: parseJson(r.gen_ed_json, []).map(g => g[0]),
      p: parseJson(r.prereq_ids_json, []),
      x: [...String(reqs['Cross-listed with'] || '').matchAll(CODE)].map(m => m[0].replace(/\s/, '')),
      o: [...(prev?.o || []), r.term],
    });
  }
  const ptIds = new Set(db.prepare('SELECT id FROM pt_courses').all().map(r => r.id));
  if (!ptIds.size) console.warn('No PlanetTerp courses in the database; run `npm run data:grades` to check older courses too.');

  const courses = {}, pastOnly = new Set(), missing = {}, unverified = {};
  for (const p of Object.values(REQUIREMENTS)) {
    const { codes, patterns } = namedCodes(p);
    // Patterns like CMSC4xx: save every matching course Testudo has (not the any-subject ones like ****3xx).
    for (const pat of patterns) if (!pat.slice(0, 4).includes('*')) for (const id of testudo.keys()) if (matchesPattern(id, pat)) courses[id] = testudo.get(id);
    for (const c of codes) {
      if (testudo.has(c)) courses[c] = testudo.get(c);
      else if (ptIds.has(c)) pastOnly.add(c);
      else if (p.unverified?.[c]) (unverified[c] ??= []).push(p.id);
      else (missing[c] ??= []).push(p.id);
    }
  }
  const sorted = Object.fromEntries(Object.keys(courses).sort().map(k => [k, courses[k]]));
  const out = {
    about: {
      builtAt: new Date().toISOString(), requirementsRead: REQUIREMENTS_READ,
      terms: terms.map(t => ({ term: t.term, label: t.label })),
      source: 'UMD Schedule of Classes (app.testudo.umd.edu) for courses offered in these terms; PlanetTerp for older courses.',
      fields: 't title, c [min, max] credits, g Gen Ed codes, p course codes named in the requirement lines, x cross-listed codes, o terms offered',
    },
    courses: sorted,
    pastOnly: [...pastOnly].sort(),
    unverified,
    missing,
  };
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
  console.log(`${Object.keys(sorted).length} courses saved (${terms.map(t => t.label).join(', ')}).`);
  console.log(`${pastOnly.size} named courses aren't offered in those terms but PlanetTerp has them: ${[...pastOnly].sort().join(' ')}`);
  const u = Object.keys(unverified);
  if (u.length) console.log(`${u.length} named codes are marked unverified in the requirement files (not found, kept as the source wrote them): ${u.join(' ')}`);
  const m = Object.entries(missing);
  if (m.length) { console.log(`${m.length} named codes weren't found anywhere (check for typos):`); for (const [c, ps] of m) console.log(`  ${c}  (${ps.join(', ')})`); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; } finally { closeDb(); }
}
