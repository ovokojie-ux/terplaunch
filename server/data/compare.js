// Compare majors (E4): everything we can back up about 2 or 3 UMD majors, side by side, plus what they share.
// Math load and sample classes come only from the majors whose requirements we have as data
// (shared/data/requirements); for the others we say so and link the department's own plan.
import fs from 'node:fs';
import { MAJOR_BY_ID, programId } from '../../shared/umd.js';
import { REQUIREMENTS } from '../../shared/data/requirements/index.js';
import { FOUR_YEAR_PLANS, COLLEGE_PLAN_PAGES } from '../../shared/data/four-year-plans.js';
import { MAJOR_SUMMARIES } from '../../shared/data/major-summaries.js';
import { majorPlaces } from '../../shared/majorMatch.js';
import { careersForMajor, payFor } from './careers.js';
import { SNAPSHOT } from './catalog.js';

const MATH = /^(MATH|STAT|AMSC)\d{3}/;
let titles;
const title = code => {
  titles ??= JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8')).courses || {};
  return titles[code]?.t || null;
};

// 'CMSC131|CMSC133' -> "CMSC131 (or CMSC133)"; 'MATH135+MATH136|MATH140+MATH141' -> "MATH135 + MATH136 (or MATH140 + MATH141)"
const alts = item => item.split('|').map(a => a.split('+'));
const itemText = item => { const [first, ...rest] = alts(item).map(a => a.join(' + ')); return rest.length ? `${first} (or ${rest.join(', ')})` : first; };
const firstCodes = item => alts(item)[0].filter(c => /^[A-Z]{4}\d{3}[A-Z]?$/.test(c));
const isMathItem = item => alts(item).every(a => a.every(c => MATH.test(c)));
const isMathPattern = p => /^(MATH|STAT|AMSC)/.test(p);

/** Math and sample classes from a major's requirements, or null when we don't have them as data. */
export function requirementFacts(id) {
  const r = REQUIREMENTS[id];
  if (!r) return null;
  const math = [];
  const sample = [];
  let mathCount = 0;
  for (const g of r.groups) {
    const only = g.option ? ` (${[].concat(g.option).map(id => (r.options || []).find(o => o.id === id)?.name || id).join(", ")} only)` : '';
    if (g.kind === 'all') {
      for (const item of g.items || []) {
        if (isMathItem(item)) {
          math.push({ text: itemText(item) + only, title: firstCodes(item).map(title).filter(Boolean).join(' + ') || null });
          if (!g.option) mathCount += alts(item)[0].length;
        } else if (!item.startsWith('@') && !item.startsWith('#') && sample.length < 6) {
          const code = firstCodes(item)[0];
          if (code) sample.push({ code, alts: itemText(item), title: title(code) });
        }
      }
    } else if ((g.from || []).length && g.from.every(isMathPattern)) {
      math.push({ text: g.title + only, title: null });
      if (!g.option) mathCount += g.count || 1;
    }
  }
  // Majors made mostly of choices (English, History) name few set courses: add the first course of each choice that is
  // one named course, even a lettered topic (HIST208* is HIST208, any topic).
  for (const g of r.groups) {
    if (sample.length >= 3) break;
    if (g.kind === 'all' || (g.from || []).every(isMathPattern)) continue;
    const first = (g.from || [])[0] || '';
    const m = first.match(/^([A-Z]{4}\d{3})\*?$/);
    if (!m || sample.some(s => s.code === m[1])) continue;
    const name = title(m[1]) || g.title.replace(/^[A-Z]{4}\d{3}[A-Z]?,\s*/, '');
    sample.push({ code: m[1], alts: g.title, title: name });
  }
  const gateway = (r.benchmarks || [])[0];
  return {
    math, mathCount,
    // Our rough label from the count of required math and stats courses (shown with the list it came from).
    mathLoad: mathCount >= 3 ? 'heavy' : mathCount === 2 ? 'medium' : mathCount === 1 ? 'light' : 'none listed',
    sample,
    gateway: gateway ? { by: gateway.by, items: gateway.items.filter(i => !i.startsWith('#')).map(itemText), minGrade: gateway.minGrade || null, note: gateway.note || null } : null,
    totalCredits: r.totalCredits || null,
    source: r.sources?.[0] || null,
    // Courses every student in the major takes ("all" groups, any listed alternative), for overlap.
    codes: [...new Set(r.groups.filter(g => g.kind === 'all' && !g.option).flatMap(g => g.items || []).flatMap(i => alts(i).flat()).filter(c => /^[A-Z]{4}\d{3}[A-Z]?$/.test(c)))],
  };
}

// Most common jobs first (how many people do it in the U.S., BLS), so the list leads with likely paths.
// O*NET jobs that BLS counts inside a wider group (codes not ending in .00) would borrow the group's
// count, so they go after the jobs BLS counts on their own.
const employed = code => (code.endsWith('.00') ? payFor(code)?.us?.employment || 0 : 0);
// Catch-all groups ("Managers, All Other") say little about the job, so they go last.
const rank = c => (/, All Other$/.test(c.title) ? -1 : employed(c.code));
const byCommon = list => [...list].sort((a, b) => rank(b) - rank(a) || a.title.localeCompare(b.title));

function oneMajor(id) {
  const m = MAJOR_BY_ID[id];
  const c = careersForMajor(id);
  const req = requirementFacts(id);
  const plans = FOUR_YEAR_PLANS[id] || [];
  const college = m.colleges[0];
  return {
    id, name: m.name, college: m.college, lep: !!m.lep, shadyGrove: !!m.shadyGrove, url: m.url || null,
    interests: m.interests, summary: MAJOR_SUMMARIES[id] || null,
    places: majorPlaces(id),
    plans: plans.length ? plans : (COLLEGE_PLAN_PAGES[college] ? [{ label: 'The college’s 4-year plans', url: COLLEGE_PLAN_PAGES[college], kind: 'page' }] : []),
    requirements: req ? { ...req, codes: undefined } : null,
    earnings: c?.umd ? { field: c.umd.field, oneYear: c.umd.earnings1yr || null, fourYears: c.umd.earnings4yr || null, sharedWith: c.umd.sharedWith.map(x => x.name) } : null,
    gradsWork: c?.whereGradsWork && !c.whereGradsWork.tooSmall ? { censusField: c.whereGradsWork.censusField, match: c.whereGradsWork.match, jobs: c.whereGradsWork.jobs.slice(0, 4), gradDegree: c.whereGradsWork.gradDegree } : null,
    careers: byCommon((c?.careers || []).filter(Boolean)).slice(0, 5),
    _careerCodes: new Set((c?.careers || []).filter(Boolean).map(x => x.code)),
    _careers: (c?.careers || []).filter(Boolean),
    careerCount: (c?.careers || []).filter(Boolean).length,
    _courseCodes: new Set(req?.codes || []),
  };
}

/** ids: 2 or 3 major ids. Returns { majors: [...], pairs: [{ a, b, fields, subfields, interests, careers, courses }] }. */
export function compareMajors(ids) {
  const list = [...new Set(ids.map(programId))].filter(id => MAJOR_BY_ID[id]).slice(0, 3);
  if (list.length < 2) return null;
  const majors = list.map(oneMajor);
  const both = (x, y, get) => { const b = get(y); return [...get(x)].filter(v => b.has(v)); };
  const pairs = [];
  for (let i = 0; i < majors.length; i++) for (let j = i + 1; j < majors.length; j++) {
    const [x, y] = [majors[i], majors[j]];
    pairs.push({
      a: x.id, b: y.id,
      fields: both(x, y, m => new Set(m.places.map(p => p.fieldName))),
      subfields: both(x, y, m => new Set(m.places.map(p => p.subfieldName))),
      interests: both(x, y, m => new Set(m.interests)),
      careers: byCommon(both(x, y, m => m._careerCodes).map(code => ({ code, title: x._careers.find(c => c.code === code)?.title || code }))),
      // Only when both majors have their requirements as data; otherwise we can't say.
      courses: x.requirements && y.requirements ? both(x, y, m => m._courseCodes).map(code => ({ code, title: title(code) })) : null,
    });
  }
  for (const m of majors) { delete m._careerCodes; delete m._courseCodes; delete m._careers; }
  return { majors, pairs };
}
