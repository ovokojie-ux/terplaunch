// Check the hand-copied degree requirements (shared/data/requirements/) against our copy of Testudo and PlanetTerp,
// and save the facts for every course they name, plus every Gen Ed course (title, credits, Gen Ed, prerequisites,
// terms offered, a short description) to
// datasets/umd/requirement-courses.json, so the tests and the plan builder can use them without the database.
//   npm run data:requirements          (needs `npm run data:courses` for the terms you want, and `npm run data:grades`)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REQUIREMENTS, REQUIREMENTS_READ } from '../../shared/data/requirements/index.js';
import { parseItem, isPattern, matchesPattern, parseSlot } from '../../shared/requirements.js';
import { getDb, closeDb } from '../../server/db.js';
import { testudoRecords } from '../../server/data/catalog.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'datasets/umd/requirement-courses.json');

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
  for (const t of [...p.sample, ...(p.options || []).flatMap(o => o.sample || [])]) for (const s of t.items) { const slot = parseSlot(s); if (slot.type === 'course') slot.alts.flat().forEach(c => codes.add(c)); }
  return { codes, patterns };
}

function main() {
  const db = getDb();
  const terms = db.prepare('SELECT term, label FROM course_terms ORDER BY term').all();
  if (!terms.length) throw new Error('No Testudo terms in the database. Run `npm run data:courses` first.');
  const testudo = testudoRecords(db);
  const ptIds = new Set(db.prepare('SELECT id FROM pt_courses').all().map(r => r.id));
  if (!ptIds.size) {
    // Without PlanetTerp, keep the older courses the last build found there, so a rebuild never drops them.
    let last = null;
    try { last = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { /* no earlier build */ }
    for (const c of last?.pastOnly || []) ptIds.add(c);
    console.warn(`No PlanetTerp courses in the database (run \`npm run data:grades\` to check older courses); kept ${ptIds.size} from the last build.`);
  }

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
  // Every Gen Ed course too, so the plan builder can suggest Gen Ed courses without the database.
  for (const [id, c] of testudo) if (c.g.length) courses[id] = c;
  const sorted = Object.fromEntries(Object.keys(courses).sort().map(k => [k, courses[k]]));
  const out = {
    about: {
      builtAt: new Date().toISOString(), requirementsRead: REQUIREMENTS_READ,
      terms: terms.map(t => ({ term: t.term, label: t.label })),
      source: 'UMD Schedule of Classes (app.testudo.umd.edu) for courses offered in these terms; PlanetTerp for older courses.',
      fields: 't title, c [min, max] credits, g Gen Ed codes, p course codes named in the requirement lines, x cross-listed codes, o terms offered, r prerequisite text, z restriction text, d description (first 400 characters)',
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
