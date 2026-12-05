// Major matches (E3): UMD majors ranked from "About you" answers, with the reasons.
//   field     how well the major's field fits (shared/aboutYou.js rankFields), counts most
//   interests UMD Admissions' interest tags for the major vs. your favorite subjects and values
//   pay       only if you said a high salary matters: UMD graduates' earnings in the major's field
//             (College Scorecard; passed in as `facts`, since that data lives on the server)
//   credit    your AP/IB scores could count for courses this major requires (only the majors whose
//             requirements we have as data)
// Nothing here says you'll get in or do well; it only decides which majors to show you first.
import { rankFields, sanitizeFind } from './aboutYou.js';
import { SUBJECTS, VALUES, SUBJECT_INTERESTS, VALUE_INTERESTS } from './data/about-you.js';
import { FIELDS } from './data/fields.js';
import { MAJORS } from './umd.js';
import { estimate } from './examCredit.js';
import { REQUIREMENTS } from './data/requirements/index.js';

export const MATCH_WEIGHTS = { field: 0.65, interests: 0.25, pay: 0.1 };
const SUBJECT = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
const VALUE = Object.fromEntries(VALUES.map(v => [v.id, v]));
// Where each major sits in the fields map (a major can sit in more than one subfield).
const PLACES = {};
for (const f of FIELDS) for (const s of f.subfields) for (const m of s.majors) (PLACES[m] ??= []).push({ field: f.id, fieldName: f.name, subfield: s.id, subfieldName: s.name });
// Every course code a major's requirements name.
const REQ_CODES = Object.fromEntries(Object.entries(REQUIREMENTS).map(([id, r]) => [id, new Set(JSON.stringify(r.groups).match(/[A-Z]{4}\d{3}[A-Z]?/g) || [])]));
const money = n => `$${Math.round(n).toLocaleString('en-US')}`;
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
const and = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

/** Where a major sits in the fields map: [{ field, fieldName, subfield, subfieldName }]. */
export const majorPlaces = id => PLACES[id] || [];

/**
 * facts: { [majorId]: { earnings1yr, field } } from GET /api/majors/facts (optional).
 * Returns [{ id, name, college, lep, url, score (0 to 1), level, places, reasons: [text] }], best first,
 * or [] when there are no answers yet.
 */
export function matchMajors(findInput, facts = {}) {
  const find = sanitizeFind(findInput);
  const fields = Object.fromEntries(rankFields(find).map(r => [r.id, r]));
  if (!Object.keys(fields).length) return [];

  // How much each admissions interest tag counts for you, and why.
  const want = {}, because = {};
  const addTag = (tags, why) => tags.forEach(t => { want[t] = (want[t] || 0) + 1; (because[t] ??= []).push(why); });
  find.subjects.forEach(id => addTag(SUBJECT_INTERESTS[id] || [], `you like ${lower(SUBJECT[id].name)}`));
  find.values.forEach(id => addTag(VALUE_INTERESTS[id] || [], `${lower(VALUE[id].name)} matters to you`));
  const wantTotal = Object.values(want).reduce((a, b) => a + b, 0);

  const wantsPay = find.values.includes('pay');
  const earnings = MAJORS.map(m => facts[m.id]?.earnings1yr).filter(Boolean).sort((a, b) => a - b);
  const payRank = n => (earnings.length > 1 ? earnings.filter(x => x < n).length / (earnings.length - 1) : 0);

  const credit = estimate(find.exams.filter(x => x.score != null).map(x => ({ ...x, score: String(x.score) })));

  const rows = MAJORS.filter(m => PLACES[m.id]).map(m => {
    const reasons = [];
    const places = PLACES[m.id];
    const best = places.map(p => ({ ...p, fit: fields[p.field] })).filter(p => p.fit).sort((a, b) => b.fit.score - a.fit.score)[0];
    const field = best ? best.fit.score : 0;
    if (best) reasons.push(`It’s in ${best.fieldName} (${best.subfieldName}), ${best.fit.level === 'strong' ? 'one of your strongest fields' : best.fit.level === 'good' ? 'a good fit for you' : 'a field with some fit for you'}${best.fit.reasons[0] ? `: ${lower(best.fit.reasons[0])}` : ''}.`);

    const tags = m.interests.filter(t => want[t]);
    const interests = wantTotal ? Math.min(1, tags.reduce((n, t) => n + want[t], 0) / Math.min(wantTotal, 3)) : 0;
    if (tags.length) reasons.push(`UMD lists it under ${and(tags.map(t => `“${t}”`))}, and ${and([...new Set(tags.flatMap(t => because[t]))].slice(0, 2))}.`);

    let pay = 0;
    const e = facts[m.id]?.earnings1yr;
    if (wantsPay && e) {
      pay = payRank(e);
      if (pay >= 0.5) reasons.push(`UMD graduates in ${facts[m.id].field || 'this field'} earn about ${money(e)} a year after graduating (College Scorecard), more than most UMD majors.`);
    }

    const parts = { field, interests, ...(wantsPay ? { pay } : {}) };
    const total = Object.keys(parts).reduce((n, k) => n + MATCH_WEIGHTS[k], 0);
    let score = Object.entries(parts).reduce((n, [k, v]) => n + MATCH_WEIGHTS[k] * v, 0) / total;

    const codes = REQ_CODES[m.id];
    const counted = codes ? credit.courses.filter(c => codes.has(c)) : [];
    if (counted.length) {
      score = Math.min(1, score + 0.03 * counted.length);
      reasons.push(`Your AP/IB scores could count for ${counted.join(', ')}, which this major requires (from UMD’s credit charts; check with an advisor).`);
    }
    score = Math.round(score * 1000) / 1000;
    return { id: m.id, name: m.name, college: m.college, lep: !!m.lep, url: m.url || null, score, level: score >= 0.6 ? 'strong' : score >= 0.35 ? 'good' : 'some', places, reasons };
  });
  return rows.filter(r => r.score > 0).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}
