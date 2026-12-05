// Turn "About you" answers (shared/data/about-you.js) into fields ranked for you, with the reasons.
// Used by the About you page now, and by major matches (E3) next.
import { GAME, SUBJECTS, VALUES, EXAM_FIELDS, MAX_SUBJECTS, MAX_VALUES } from './data/about-you.js';
import { FIELDS } from './data/fields.js';
import { examList } from './examCredit.js';

export { GAME, SUBJECTS, VALUES, MAX_SUBJECTS, MAX_VALUES };

const PAIR = Object.fromEntries(GAME.map(p => [p.id, p]));
const SUBJECT = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
const VALUE = Object.fromEntries(VALUES.map(v => [v.id, v]));
const EXAMS = { ap: new Map(examList('ap').map(e => [e.id, e])), ib: new Map(examList('ib').map(e => [e.id, e])) };
const CHOICES = ['a', 'b', 'both', 'neither'];
// How much each part counts. The game asks the most, so it counts the most.
export const WEIGHTS = { game: 0.55, subjects: 0.25, values: 0.1, exams: 0.1 };

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** A clean copy of the "find" part of a profile, keeping only known answers. */
export function sanitizeFind(input) {
  const f = input && typeof input === 'object' ? input : {};
  const game = {};
  for (const [k, v] of Object.entries(f.game || {})) if (PAIR[k] && CHOICES.includes(v)) game[k] = v;
  const pick = (list, valid, max) => [...new Set((Array.isArray(list) ? list : []).filter(x => valid[x]))].slice(0, max);
  const exams = (Array.isArray(f.exams) ? f.exams : []).filter(x => x && EXAMS[x.kind]?.has(x.exam)).slice(0, 20).map(x => {
    const e = EXAMS[x.kind].get(x.exam);
    const score = e.scores.map(String).includes(String(x.score)) ? +x.score : null;
    const out = { kind: x.kind, exam: x.exam, score };
    if (x.kind === 'ib') out.level = (e.levels || []).includes(x.level) ? x.level : (e.levels?.[0] || 'HL');
    return out;
  });
  const college = (Array.isArray(f.college) ? f.college : []).slice(0, 12).map(x => ({
    name: str(x?.name, 80), credits: Math.min(6, Math.max(1, Math.round(+x?.credits) || 3)), code: /^[A-Z]{4}\d{3}[A-Z]?$/.test(str(x?.code, 8)) ? str(x.code, 8) : '',
  })).filter(x => x.name || x.code);
  return {
    game, subjects: pick(f.subjects, SUBJECT, MAX_SUBJECTS), values: pick(f.values, VALUE, MAX_VALUES), exams, college,
    doneAt: typeof f.doneAt === 'string' ? f.doneAt.slice(0, 30) : null,
  };
}

export const emptyFind = () => sanitizeFind({});
export const examFields = id => EXAM_FIELDS.find(([re]) => re.test(id))?.[1] || [];
export const examName = x => (EXAMS[x.kind]?.get(x.exam)?.name || '').replace(/ \(\d+\)$/, '');

const add = (bucket, fields, amount, reason, reasons) => fields.forEach((f, i) => {
  const w = (i === 0 ? 1 : 0.5) * amount;
  bucket[f] = (bucket[f] || 0) + w;
  if (reason && w > 0) (reasons[f] ??= []).push({ text: reason, w });
});
const normalize = bucket => { const max = Math.max(0, ...Object.values(bucket)); return max ? Object.fromEntries(Object.entries(bucket).map(([k, v]) => [k, v / max])) : {}; };

/**
 * Fields ranked for these answers: [{ id, name, score (0 to 1), level, reasons }], best first.
 * The game is scored as a share: picks for a field divided by how often the field was on offer,
 * so a field that appears in more pairs doesn't win just by appearing more.
 */
export function rankFields(findInput) {
  const find = sanitizeFind(findInput);
  const reasons = {};
  const parts = {};

  const picked = {}, offered = {};
  for (const [id, choice] of Object.entries(find.game)) {
    const p = PAIR[id];
    const seen = {};
    for (const side of [p.a, p.b]) side.fields.forEach((f, i) => { seen[f] = Math.max(seen[f] || 0, i === 0 ? 1 : 0.5); });
    for (const [f, w] of Object.entries(seen)) offered[f] = (offered[f] || 0) + w;
    if (choice === 'a' || choice === 'both') add(picked, p.a.fields, choice === 'both' ? 0.5 : 1, `You’d rather “${p.a.text.toLowerCase()}”`, reasons);
    if (choice === 'b' || choice === 'both') add(picked, p.b.fields, choice === 'both' ? 0.5 : 1, `You’d rather “${p.b.text.toLowerCase()}”`, reasons);
  }
  if (Object.keys(find.game).length) parts.game = Object.fromEntries(Object.entries(offered).map(([f, n]) => [f, Math.min(1, (picked[f] || 0) / n)]));

  const subj = {};
  for (const id of find.subjects) add(subj, SUBJECT[id].fields, 1, `You like ${SUBJECT[id].name.toLowerCase().replace(/^a /, '')}`, reasons);
  if (find.subjects.length) parts.subjects = normalize(subj);

  const vals = {};
  for (const id of find.values) add(vals, VALUE[id].fields, 1, `You care about ${VALUE[id].name.toLowerCase()}`, reasons);
  if (Object.keys(vals).length) parts.values = normalize(vals);

  const ex = {};
  for (const x of find.exams) add(ex, examFields(x.exam), 1, `${x.kind.toUpperCase()} ${examName(x)}`, reasons);
  if (Object.keys(ex).length) parts.exams = normalize(ex);

  const used = Object.keys(parts);
  const total = used.reduce((n, k) => n + WEIGHTS[k], 0);
  if (!total) return [];
  return FIELDS.filter(f => f.id !== 'own-path').map(f => {
    const score = used.reduce((n, k) => n + WEIGHTS[k] * (parts[k][f.id] || 0), 0) / total;
    const why = (reasons[f.id] || []).sort((a, b) => b.w - a.w).map(r => r.text);
    return { id: f.id, name: f.name, score: Math.round(score * 1000) / 1000, level: score >= 0.6 ? 'strong' : score >= 0.35 ? 'good' : 'some', reasons: [...new Set(why)].slice(0, 4) };
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

/** How far along the answers are: the game (all pairs), then the three short lists. */
export function progress(findInput) {
  const f = sanitizeFind(findInput);
  return { answered: Object.keys(f.game).length, of: GAME.length, subjects: f.subjects.length, values: f.values.length, exams: f.exams.length + f.college.length, done: !!f.doneAt };
}
