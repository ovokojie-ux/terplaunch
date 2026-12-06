// What to take next in high school (E6): UMD's minimum coursework by graduation, and the AP/IB exams whose
// scores cover classes the majors you like require. Data: shared/data/hs-prep.js (UMD Admissions),
// shared/data/exam-credit.js (the registrar's charts), shared/data/requirements (department requirements).
import { HS_MINIMUM } from './data/hs-prep.js';
import { AP_CHART, IB_CHART } from './data/exam-credit.js';
import { REQUIREMENTS } from './data/requirements/index.js';
import { examId, parseAward, lookup } from './examCredit.js';

export const COURSE_KEYS = HS_MINIMUM.map(r => r.id);
export const MATH_STEPS = [['alg1', 'Algebra I'], ['geo', 'Geometry'], ['alg2', 'Algebra II']];
export const SCIENCE_CHECKS = [['labs', 'At least 2 lab experiences'], ['areas', 'At least 2 different sciences']];
const TOP = { ap: 5, ib: 7 };

/** School years left after this one, from the grade ('9'–'12'); null when we don't know the grade. */
export function yearsAfterThis(grade) {
  const g = +grade;
  return g >= 9 && g <= 12 ? 12 - g : null;
}

/** A stored answer, cleaned: years 0–4 per subject (counting this year) and yes/no checks. */
export function cleanCourses(x) {
  const o = x && typeof x === 'object' ? x : {};
  const out = {};
  for (const k of COURSE_KEYS) { const n = Math.round(+o[k]); out[k] = Number.isFinite(n) ? Math.min(4, Math.max(0, n)) : 0; }
  for (const [k] of [...MATH_STEPS, ...SCIENCE_CHECKS]) out[k] = o[k] === true;
  return out;
}

/**
 * Check the answers against UMD's minimum. Each row: { id, label, years, done, need, missing: [text],
 * status } where status is
 *   'done'     nothing left
 *   'ontrack'  something left, and there are enough school years for it
 *   'every'    take it every year from now on (no room to spare)
 *   'short'    more than the years left: talk to a counselor
 *   'need'     something left, but we don't know the grade
 */
export function minimumCheck(coursesIn, grade) {
  const c = cleanCourses(coursesIn);
  const left = yearsAfterThis(grade);
  return HS_MINIMUM.map(r => {
    const done = c[r.id];
    const need = Math.max(0, r.years - done);
    const missing = [];
    if (r.id === 'math') for (const [k, name] of MATH_STEPS) if (!c[k]) missing.push(name);
    if (r.id === 'science') for (const [k, name] of SCIENCE_CHECKS) if (!c[k]) missing.push(name.replace(/^At least/, 'at least'));
    let status;
    if (!need && !missing.length) status = 'done';
    else if (left == null) status = 'need';
    else if (need > left || (!need && missing.length && left === 0)) status = 'short';
    else if (need && need === left) status = 'every';
    else status = 'ontrack';
    return { id: r.id, label: r.label, years: r.years, detail: r.detail || '', done, need, missing, status };
  });
}

const COURSE = /^[A-Z]{4}\d{3}[A-Z]?$/;
/** "MATH120|MATH136|MATH140" → "one of MATH120, MATH136 or MATH140"; "BSCI180|BSCI161+BSCI171" → "BSCI180, or BSCI161 and BSCI171". */
export function itemText(item) {
  const opts = String(item).split('|').map(o => o.split('+'));
  if (opts.length === 1) return opts[0].join(' and ');
  if (opts.every(o => o.length === 1)) return `one of ${opts.slice(0, -1).map(o => o[0]).join(', ')} or ${opts.at(-1)[0]}`;
  return opts.map(o => o.join(' and ')).join(', or ');
}

/**
 * A major's "everyone takes these" requirements, from the data we have:
 * { id, name, codes: { code: { group, item } } }. `item` is the requirement in words when the code is one
 * choice among several ("one of MATH120, MATH136 or MATH140"), else ''. Option-only groups (B.S. extras) are left out.
 */
export function requiredFor(majorId) {
  const m = REQUIREMENTS[majorId];
  if (!m) return null;
  const codes = {};
  for (const g of m.groups) if (g.kind === 'all') for (const it of g.items || []) {
    const alone = !/[|+]/.test(String(it));
    for (const c of String(it).split(/[|+]/)) if (COURSE.test(c)) codes[c] ??= { group: g.title, item: alone ? '' : itemText(it) };
  }
  return { id: majorId, name: m.name, codes };
}

/** "a 4 or 5", "a 3 or higher", "a 5"; IB adds the level: "Higher Level 6 or 7". */
export function scoreText(kind, scores, level) {
  const s = [...scores].sort((a, b) => a - b);
  const top = TOP[kind];
  const run = s.length > 1 && s.at(-1) === top && s.every((v, i) => !i || v === s[i - 1] + 1);
  const words = s.length === 1 ? `${s[0]}` : run && s.length > 2 ? `${s[0]} or higher` : `${s.slice(0, -1).join(', ')} or ${s.at(-1)}`;
  return kind === 'ib' ? `${level === 'SL' ? 'Standard' : 'Higher'} Level ${words}` : `a ${words}`;
}

/**
 * AP and IB exams whose scores cover a class one of these majors requires. `taken` is the student's exams
 * ([{ kind, exam, score, level }], score may be blank for one they're taking now).
 * Returns { exams: [{ kind, id, name, oneOf, rows: [{ scores, level, credits, codes, text }], majors: [{ id, name, codes, groups, hits: [{ code, group, item }] }], taken, covers, best }],
 *           noData: [majorId] } sorted: most majors helped, then most credits, then name.
 *   taken   the student's entry for this exam, or null
 *   covers  for a taken exam with a score: the required classes that score covers ([] when none)
 */
export function examsForMajors(majorIds, taken = []) {
  const reqs = majorIds.map(requiredFor).filter(Boolean);
  const noData = majorIds.filter(id => !REQUIREMENTS[id]);
  const want = new Map(); // code -> [{ id, name, group, item }]
  for (const r of reqs) for (const [code, w] of Object.entries(r.codes)) (want.get(code) || want.set(code, []).get(code)).push({ id: r.id, name: r.name, ...w });
  const out = [];
  for (const [kind, chart] of [['ap', AP_CHART], ['ib', IB_CHART]]) {
    for (const e of chart.exams) {
      if (/AB Subscore/i.test(e.exam)) continue; // part of the BC exam, not one you sign up for
      const id = examId(kind, e);
      const rows = [];
      for (const row of e.rows) {
        const [level, scores, credits, award] = kind === 'ib' ? row : [null, row[0], row[1], row[2]];
        if (!credits || !scores.length) continue;
        const p = parseAward(award);
        const codes = [...p.courses, ...p.choices.flat()].filter(c => want.has(c));
        if (codes.length) rows.push({ scores, level, credits, codes: [...new Set(codes)], text: scoreText(kind, scores, level), choice: p.choices.length > 0 });
      }
      if (!rows.length) continue;
      const majors = new Map();
      for (const c of new Set(rows.flatMap(r => r.codes))) for (const w of want.get(c)) {
        const m = majors.get(w.id) || majors.set(w.id, { id: w.id, name: w.name, codes: [], groups: [], hits: [] }).get(w.id);
        m.codes.push(c); if (!m.groups.includes(w.group)) m.groups.push(w.group);
        m.hits.push({ code: c, group: w.group, item: w.item });
      }
      const mine = taken.find(t => t && t.kind === kind && t.exam === id) || null;
      let covers = null;
      if (mine && mine.score !== '' && mine.score != null) {
        const r = lookup({ kind, exam: id, score: mine.score, level: mine.level || 'HL' });
        covers = r?.credits ? [...r.courses, ...(r.choices || []).flat()].filter(c => want.has(c)) : [];
      }
      out.push({
        kind, id, name: kind === 'ib' ? `IB ${e.subject && e.subject !== e.exam ? `${e.subject}: ` : ''}${e.exam}` : `AP ${e.exam}`, oneOf: e.oneOf || null,
        rows, majors: [...majors.values()], taken: mine, covers,
        best: Math.max(...rows.map(r => r.credits)),
      });
    }
  }
  out.sort((a, b) => b.majors.length - a.majors.length || b.best - a.best || a.name.localeCompare(b.name));
  return { exams: out, noData };
}

/** Required classes the student's exams already cover or could cover: { code: exam name }. A scored exam counts for what that score earns. */
export function coveredByTaken(exams) {
  const out = {};
  for (const x of exams) if (x.taken) for (const c of x.covers ?? x.rows.flatMap(r => r.codes)) out[c] ??= x.name;
  return out;
}

/**
 * The next few exams worth suggesting: not taken, not the other half of an "AB or BC" pair already taken,
 * the same kind (AP or IB) the student takes when they take only one, and covering a class nothing else does.
 */
export function pickNext(exams, n = 3) {
  const taken = exams.filter(x => x.taken);
  const kinds = new Set(taken.map(x => x.kind));
  const covered = new Set(Object.keys(coveredByTaken(exams)));
  const groups = new Set(taken.map(x => x.oneOf).filter(Boolean));
  const out = [];
  for (const x of exams) {
    if (out.length >= n) break;
    if (x.taken || (x.oneOf && groups.has(x.oneOf)) || (kinds.size === 1 && !kinds.has(x.kind))) continue;
    const codes = x.rows.flatMap(r => r.codes);
    if (codes.every(c => covered.has(c))) continue;
    out.push(x);
    codes.forEach(c => covered.add(c));
    if (x.oneOf) groups.add(x.oneOf);
  }
  return out;
}

/** One exam in a sentence: "a 4 covers CHEM131 and CHEM132; a 5 adds CHEM271". */
export function examSummary(x) {
  const seen = new Set();
  const and = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
  const parts = [];
  for (const r of x.rows) {
    const extra = r.codes.filter(c => !seen.has(c));
    if (!extra.length) continue;
    parts.push(`${r.text} ${seen.size ? 'adds' : 'covers'} ${and(extra)}`);
    extra.forEach(c => seen.add(c));
  }
  return parts.join('; ');
}

/** A major's hits in words, one requirement at a time: ["MATH140", "BSCI170 and BSCI171 (needed: one of BSCI170 or BSCI171)"]. */
export function hitText(hits) {
  const by = new Map();
  for (const h of hits) { const k = h.item || h.code; (by.get(k) || by.set(k, { item: h.item, codes: [] }).get(k)).codes.push(h.code); }
  return [...by.values()].map(g => `${g.codes.join(' and ')}${g.item ? ` (needed: ${g.item})` : ''}`);
}
