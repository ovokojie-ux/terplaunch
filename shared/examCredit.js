// Look up UMD credit for AP and IB scores, and add up an estimate for a list of exams.
// Data: shared/data/exam-credit.js (copied from the registrar's charts).
import { AP_CHART, IB_CHART, EXAM_CREDIT_SOURCE } from './data/exam-credit.js';

export { AP_CHART, IB_CHART, EXAM_CREDIT_SOURCE };
export const PLC_MAX_CREDITS = 60;

export const GEN_ED = {
  FSAW: 'Academic Writing', FSPW: 'Professional Writing', FSMA: 'Math', FSAR: 'Analytic Reasoning',
  DSHU: 'Humanities', DSHS: 'History and Social Sciences', DSNS: 'Natural Science (no lab)', DSNL: 'Natural Science with lab',
  DSSP: 'Scholarship in Practice', DVUP: 'Understanding Plural Societies', DVCC: 'Cultural Competency',
};

/** Pull UMD course codes and General Education codes out of an award's wording. */
export function parseAward(text) {
  const courses = [...new Set([...String(text).matchAll(/\b([A-Z]{4}) ?(\d{3}[A-Z]?)\b/g)].map(m => m[1] + m[2]))];
  const genEd = [...new Set([...String(text).matchAll(/\b(FSAW|FSPW|FSMA|FSAR|DSHU|DSHS|DSNS|DSNL|DSSP|DVUP|DVCC)\b/g)].map(m => m[1]))];
  return { courses, genEd, elective: /Lower Level Elective/.test(text) };
}

const chart = kind => (kind === 'ib' ? IB_CHART : kind === 'ap' ? AP_CHART : null);

/** Every exam on a chart, for pickers: [{ id, name, levels? }]. */
export function examList(kind) {
  const c = chart(kind);
  if (!c) return [];
  return c.exams.map((e, i) => ({
    id: examId(kind, e), index: i,
    name: kind === 'ib' ? e.exam : `${e.exam}${e.code ? ` (${e.code})` : ''}`,
    subject: e.subject,
    levels: kind === 'ib' ? [...new Set(e.rows.map(r => r[0]))] : undefined,
    scores: [...new Set(e.rows.flatMap(r => (kind === 'ib' ? r[1] : r[0])))].sort(),
  }));
}

export function examId(kind, e) {
  return `${kind}:` + (e.exam + (e.subject && e.subject !== e.exam ? '-' + e.subject : '')).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const findExam = (kind, id) => chart(kind)?.exams.find(e => examId(kind, e) === id) || null;

/**
 * What one score earns. Returns { credits, award, courses, genEd, elective } (credits 0 when the chart
 * gives nothing for that score), or null for an exam that isn't on the chart.
 */
export function lookup({ kind, exam, score, level }) {
  const e = findExam(kind, exam);
  if (!e) return null;
  const s = +score;
  const row = kind === 'ib'
    ? e.rows.find(r => r[0] === level && r[1].includes(s))
    : e.rows.find(r => r[0].includes(s));
  if (!row) return { exam: e, credits: 0, award: noCredit(kind, e, level), courses: [], genEd: [], elective: false };
  const [, credits, award] = kind === 'ib' ? row.slice(1) : [null, row[1], row[2]];
  return { exam: e, credits, award, ...parseAward(credits ? award : '') };
}

function noCredit(kind, e, level) {
  if (kind === 'ib' && !e.rows.some(r => r[0] === level)) return `UMD's chart has no ${level === 'SL' ? 'Standard' : 'Higher'} Level row for this exam.`;
  const rows = kind === 'ib' ? e.rows.filter(r => r[0] === level) : e.rows;
  const min = Math.min(...rows.flatMap(r => (kind === 'ib' ? r[1] : r[0])));
  return Number.isFinite(min) ? `No credit below a ${min}.` : 'Credit is not awarded for this exam.';
}

/**
 * Add up a list of exams: [{ kind: 'ap'|'ib', exam: id, score, level? }].
 * Applies the chart's own rules: Calculus AB/BC count once (the higher award), and the 60-credit cap.
 * Flags UMD courses that two exams both award, since you can't get credit for a course twice.
 */
export function estimate(list) {
  const items = list.map(x => ({ ...x, result: lookup(x) }));
  // AB or BC, not both: keep the one worth the most.
  const groups = {};
  for (const it of items) { const g = it.result?.exam.oneOf; if (g && it.result.credits) (groups[g] ??= []).push(it); }
  for (const g of Object.values(groups)) {
    g.sort((a, b) => b.result.credits - a.result.credits);
    for (const it of g.slice(1)) it.skipped = 'Credit is granted for Calculus AB or BC, not both.';
  }
  const seen = new Map(), overlaps = [];
  for (const it of items) if (!it.skipped) for (const c of it.result?.courses || []) {
    if (seen.has(c)) overlaps.push(c); else seen.set(c, it);
  }
  const raw = items.reduce((n, it) => n + (it.skipped ? 0 : it.result?.credits || 0), 0);
  const genEd = [...new Set(items.filter(it => !it.skipped).flatMap(it => it.result?.genEd || []))];
  return {
    items: items.map(it => ({ kind: it.kind, exam: it.exam, score: it.score, level: it.level, known: !!it.result, credits: it.skipped ? 0 : it.result?.credits || 0, award: it.result?.award || null, courses: it.result?.courses || [], genEd: it.result?.genEd || [], skipped: it.skipped || null })),
    total: Math.min(raw, PLC_MAX_CREDITS), uncapped: raw, capped: raw > PLC_MAX_CREDITS,
    courses: [...seen.keys()], genEd, overlaps: [...new Set(overlaps)],
  };
}
