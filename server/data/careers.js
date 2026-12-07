// Careers: O*NET 31.0 jobs (U.S. Department of Labor, CC BY 4.0), linked to UMD majors through
// O*NET's program-code crosswalk, with UMD's own graduate earnings from College Scorecard.
// Built by `npm run data:careers` into datasets/onet/careers.json; read-only here, loaded once.
// Pay comes from BLS (OEWS), built by `npm run data:pay` into datasets/bls/pay.json; optional.
// Outlook (projected jobs over ten years) comes from Projections Central, built by `npm run data:outlook`; optional.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAJOR_BY_ID, programId } from '../../shared/umd.js';
import { careerPhrases, titleMatches } from '../../shared/careerTitles.js';
import { FIELDS, FIELDS_STATUS } from '../../shared/data/fields.js';
import { MAJOR_SUMMARIES, SUMMARIES_STATUS } from '../../shared/data/major-summaries.js';
import { planB } from '../../shared/careerPaths.js';
import { extractSkills } from '../../shared/skills.js';

const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/onet/careers.json');
const PAY_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/bls/pay.json');
const OUTLOOK_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/projections/outlook.json');
const GRADS_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/census/grads-work.json');
const FOD_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/umd/major-fod.json');
const JOB_TITLES_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/onet/job-titles.json');
const ONET_PAGE = code => `https://www.onetonline.org/link/summary/${code}`;
const BLS_PAGE = soc => `https://www.bls.gov/oes/current/oes${soc}.htm`;

let data = null, byCode = null, majorsFor = null, pay;

/** Load (or swap in, for tests; null for none) BLS pay. Missing file: no pay shown, nothing made up. */
export function loadPay(d) {
  if (d !== undefined) return (pay = d);
  try { pay = JSON.parse(fs.readFileSync(PAY_FILE, 'utf8')); } catch { pay = null; }
  return pay;
}
const ensurePay = () => (pay === undefined ? loadPay() : pay);

/** BLS pay for an O*NET job: U.S. range plus Maryland and DC-area middles, or null. */
export function payFor(code) {
  const p = ensurePay();
  const soc = code.slice(0, 7).replace('-', '');
  const j = p?.pay?.[soc];
  if (!j?.us || (j.us.median == null && j.us.hourlyMedian == null)) return null;
  const place = x => (x && (x.median != null || x.hourlyMedian != null) ? { median: x.median ?? null, hourlyMedian: x.hourlyMedian ?? null, employment: x.employment ?? null } : null);
  return {
    us: { ...place(j.us), p10: j.us.p10 ?? null, p25: j.us.p25 ?? null, p75: j.us.p75 ?? null, p90: j.us.p90 ?? null },
    md: place(j.md), dc: place(j.dc), baltimore: place(j.baltimore),
    notes: [...new Set(['us', 'md', 'dc', 'baltimore'].flatMap(a => j[a]?.notes || []))],
    // O*NET splits some jobs more finely than BLS; then the pay is for BLS's wider group.
    shared: code.slice(8) !== '00',
    survey: p.about?.survey || null,
    source: p.about?.source || null,
    url: BLS_PAGE(soc),
  };
}
export function payAbout() { return ensurePay()?.about || null; }

let outlook;
/** Load (or swap in, for tests; null for none) the job outlook. Missing file: no outlook shown. */
export function loadOutlook(d) {
  if (d !== undefined) return (outlook = d);
  try { outlook = JSON.parse(fs.readFileSync(OUTLOOK_FILE, 'utf8')); } catch { outlook = null; }
  return outlook;
}
/** Projected change in jobs for an O*NET job, U.S. and Maryland, next to all jobs; or null. */
export function outlookFor(code) {
  if (outlook === undefined) loadOutlook();
  const j = outlook?.outlook?.[code.slice(0, 7).replace('-', '')];
  if (!j?.us && !j?.md) return null;
  const a = outlook.about.areas;
  const place = k => (j[k]?.percent != null ? { ...j[k], label: a[k].label, by: a[k].by, url: a[k].url } : null);
  return {
    us: place('us'), md: place('md'),
    allJobs: { us: outlook.allJobs?.us?.percent ?? null, md: outlook.allJobs?.md?.percent ?? null },
    from: a.us?.base ?? a.md?.base ?? null, to: a.us?.projected ?? a.md?.projected ?? null,
    shared: code.slice(8) !== '00',
    source: outlook.about.source, url: outlook.about.url,
  };
}
export function outlookAbout() { if (outlook === undefined) loadOutlook(); return outlook?.about || null; }

// Where graduates of a field actually work (Census ACS; built by `npm run data:grads`). Optional.
let grads, majorFod;
/** Load (or swap in, for tests; null for none) the Census data. */
export function loadGrads(d) {
  if (d !== undefined) return (grads = d);
  try { grads = JSON.parse(fs.readFileSync(GRADS_FILE, 'utf8')); } catch { grads = null; }
  return grads;
}
/** A UMD major's Census field and the jobs its graduates hold, or null when there's no data. */
export function whereGradsWork(majorId) {
  if (grads === undefined) loadGrads();
  majorFod ??= JSON.parse(fs.readFileSync(FOD_FILE, 'utf8'));
  const [code, match] = majorFod.majors[majorId] || [];
  const f = code && grads?.fields?.[code];
  if (!f) return null;
  return {
    censusField: f.label, match, matchNote: majorFod.about.match[match] || null,
    tooSmall: !!f.tooSmall, gradDegree: f.gradDegree ?? null, jobs: f.jobs || [],
    source: grads.about?.source || null, who: grads.about?.who || null, note: grads.about?.note || null, url: grads.about?.url || null,
  };
}

/** Load (or swap in, for tests) the built dataset. */
export function loadCareers(d) {
  data = d ?? JSON.parse(fs.readFileSync(FILE, 'utf8'));
  byCode = new Map(data.careers.map(c => [c.code, c]));
  phraseCache = null;
  majorsFor = new Map();
  for (const [id, m] of Object.entries(data.majors)) for (const code of m.careers) {
    if (!majorsFor.has(code)) majorsFor.set(code, []);
    majorsFor.get(code).push(id);
  }
  return data;
}
const ensure = () => data || loadCareers();
const commonRank = c => (/, All Other$/.test(c.title) ? -1 : c.code.endsWith('.00') ? payFor(c.code)?.us?.employment || 0 : 0);

export function careersAbout() { return { ...ensure().about, pay: payAbout(), outlook: outlookAbout() }; }

const summary = c => {
  const p = payFor(c.code);
  return { code: c.code, title: c.title, jobZone: c.jobZone, education: c.education?.level || null, educationPercent: c.education?.percent ?? null, titles: c.titles.slice(0, 3), medianPay: p ? { annual: p.us.median, hourly: p.us.hourlyMedian } : null, growth: outlookFor(c.code)?.us?.percent ?? null };
};

/** Search jobs by name, other job titles, and description. Name matches first. */
// O*NET's full list of the names people use for each job (about 58,000: "Cop", "Auto Mechanic", "Vet").
// Only the search reads it. Missing file: search uses the few names in careers.json.
let jobTitles;
/** Load (or swap in, for tests; null for none) { code: [job title, …] }. */
export function loadJobTitles(d) {
  if (d === undefined) { try { d = JSON.parse(fs.readFileSync(JOB_TITLES_FILE, 'utf8')); } catch { d = null; } }
  jobTitles = d ? new Map(Object.entries(d).map(([code, list]) => [code, list.join(' | ').toLowerCase()])) : null;
  return d;
}
const jobTitlesFor = code => { if (jobTitles === undefined) loadJobTitles(); return jobTitles?.get(code) || ''; };

/** Every name O*NET gives a job, lowercased: its title (without "Except …"), the short list, and the full list. */
export function jobNames(code) {
  ensure();
  const c = byCode.get(code);
  if (!c) return [];
  return [c.title.replace(/,? except\b.*$/i, ''), ...c.titles, ...jobTitlesFor(code).split(' | ')].map(s => s.toLowerCase().trim()).filter(Boolean);
}

// Little words that don't say anything about the job ("I want a job in finance").
const FILLER = new Set('a an the and or to of in for with on at as i me my im want wanna would like love be become becoming being am is are get go going into do doing job jobs career careers something someone work working'.split(' '));
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Dots stay inside words so ".NET" and "Node.js" still mean themselves; a sentence's last period doesn't.
const splitWords = q => String(q).toLowerCase().replace(/[^a-z0-9+#./ -]/g, ' ').split(/[\s/]+/).map(w => w.replace(/\.+$/, '')).filter(w => /[a-z0-9]/.test(w)).slice(0, 8);

/**
 * What to ask O*NET's search: the words that say something about the job ("I want to be a nurse" → "nurse"),
 * keeping "work" after a real word ("social work"). '' when nothing is left.
 */
export function onetKeyword(q) {
  const all = splitWords(q);
  return all.filter((w, i) => !FILLER.has(w) || (/^work(ing)?$/.test(w) && i > 0 && !FILLER.has(all[i - 1]))).join(' ');
}

// Everyday words and the words job names use for the same thing ("kids" → Childcare Workers, "fix cars" →
// Automotive Service Technicians … Repair). A match on one of these counts a little less than the word typed.
const SAME = {
  kid: ['child', 'children', 'youth'], kids: ['child', 'children', 'youth'],
  fix: ['repair', 'repairer'], fixing: ['repair', 'repairer'],
  car: ['automotive', 'auto'], cars: ['automotive', 'auto'],
  cop: ['police'], cops: ['police'],
  doctor: ['physician'], doctors: ['physician'],
  coding: ['programmer', 'developer'], coder: ['programmer', 'developer'], code: ['programmer', 'developer'],
};

/**
 * One search word -> how to find it. Whole words only ("cop" isn't "copilots"; plurals count: "nurse" finds
 * "Nurses"); words of 5+ letters also find words they start ("finance" finds "Financial", "design" finds
 * "Designers"), which counts a little less.
 */
function wordMatcher(w, { prefix = false, helpers = true } = {}) {
  const sing = w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
  // "Doctor's Assistant" is an assistant: a word followed by 's only counts as part of a word.
  const whole = new RegExp(`(^|[^a-z0-9+#])${escRe(sing)}(s|es)?(?![a-z0-9+#]|['’]s\\b)`);
  // "Physician Assistants" helps a physician, so it counts less for "doctor" than Family Medicine Physicians.
  const helper = new RegExp(`(^|[^a-z0-9+#])${escRe(sing)}(s|es)? (assistants?|aides?|helpers?)\\b`);
  // "writing" finds "Writers", "teaching" finds "Teachers"; "finance" finds "Financial".
  // "biology" finds "Biologists".
  const root = /ing$/.test(sing) && sing.length >= 7 ? sing.slice(0, -3) : sing.length >= 5 ? sing.replace(/e$/, '').replace(/ogy$/, 'og') : null;
  // While typing, the last word may be unfinished ("nurs" → Nurses).
  // "police" without its e isn't "policy".
  const start = root || prefix ? new RegExp(`(^|[^a-z0-9])${escRe(root || w)}${root && root !== sing ? '(?!(y|ies)\\b)' : ''}`) : null;
  const own = text => (whole.test(text) ? (helpers && helper.test(text) && !whole.test(text.replace(helper, ' '))) ? 0.6 : 1 : start?.test(text) ? 0.7 : 0);
  const same = (SAME[w] || []).map(x => wordMatcher(x, { helpers }));
  return same.length ? text => Math.max(own(text), 0.9 * Math.max(...same.map(m => m(text)))) : own;
}

/**
 * Search careers. `onet` (optional) is O*NET's own keyword search for the same words, best first
 * (server/data/onetSearch.js). With it, the order is: careers named with every word typed; O*NET's picks
 * that also match here (it knows which matter most); everything else that matches here; then O*NET's other
 * picks that share at least one word with the search. O*NET's loosest picks ("actor" → Models) share none.
 */
export function searchCareers({ q = '', zone, limit = 30, offset = 0, onet = null } = {}) {
  ensure();
  const all = splitWords(q);
  // Keep the little words only when that's all there is.
  const words = all.filter(w => !FILLER.has(w)).length ? all.filter(w => !FILLER.has(w)) : all;
  // Someone who typed "assistant" means the assistant job.
  const helpers = !words.some(w => /^(assistants?|aides?|helpers?)$/.test(w));
  // Two or more words typed together ("teacher assistant") beat the same words apart ("Assistant Professor" of teachers).
  const phrase = words.length > 1 ? new RegExp(`(^|[^a-z0-9+#])${words.map(w => escRe(w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w) + '(s|es)?').join('[\\s-]+')}(?![a-z0-9+#])`) : null;
  const r = rank(words.map(w => wordMatcher(w, { helpers })), { zone, onet, phrase });
  // Nothing yet, maybe because the last word is still being typed: let it match the start of a word.
  const last = words[words.length - 1];
  const r2 = !r.list.length && last && last.length >= 3 && /[a-z]$/.test(String(q)) ? rank(words.map((w, i) => wordMatcher(w, { helpers, prefix: i === words.length - 1 })), { zone, onet, phrase }) : r;
  const lim = Math.min(Math.max(+limit || 30, 1), 100), off = Math.max(+offset || 0, 0);
  return { total: r2.list.length, results: r2.list.slice(off, off + lim).map(summary), ...(r2.onet ? { onet: true } : {}) };
}

function rank(matchers, { zone, onet, phrase }) {
  const z = zone ? +zone : null;
  const scored = [], partly = new Set();
  for (const c of data.careers) {
    if (z && c.jobZone !== z) continue;
    let score = 0, named = matchers.length > 0, titled = named, some = false;
    if (matchers.length) {
      // "Sales Representatives …, Except … Financial Services" isn't a finance job: what follows "Except" doesn't count.
      const title = c.title.toLowerCase().replace(/,? except\b.*$/, ''), alts = c.titles.map(t => t.toLowerCase()), desc = c.description.toLowerCase(), tech = c.hotTechnology.join(' · ').toLowerCase(), more = jobTitlesFor(c.code);
      for (const m of matchers) {
        const name = Math.max(10 * m(title), 6 * Math.max(0, ...alts.map(m)));
        const alias = Math.max(name, 4 * m(more));
        const s = Math.max(alias, 3 * m(tech), 1 * m(desc));
        if (!name) named = false;
        if (!alias) titled = false;
        if (s) some = true;
        if (!s) score = -1;
        else if (score >= 0) score += s;
      }
      if (score < 0) { if (some && onet) partly.add(c.code); continue; }
      if (phrase && (phrase.test(title) || alts.some(t => phrase.test(t)))) score += 6;
    }
    scored.push([score, c, named, titled]);
  }
  // Best match first; among equal matches, jobs more people do (BLS employment) before rare ones.
  scored.sort((a, b) => b[0] - a[0] || commonRank(b[1]) - commonRank(a[1]) || a[1].title.localeCompare(b[1].title));
  let list = scored.map(x => x[1]);
  const useOnet = Array.isArray(onet) && onet.length > 0 && matchers.length > 0;
  if (useOnet) {
    // O*NET's order wins only among jobs known by the words typed (not ones that just use Python, say).
    const here = new Set(list.map(c => c.code)), titledHere = new Set(scored.filter(x => x[3]).map(x => x[1].code));
    const first = scored.filter(x => x[2]).map(x => x[1]);
    const seen = new Set(first.map(c => c.code));
    const picks = onet.map(code => byCode.get(code)).filter(c => c && !seen.has(c.code));
    const agreed = picks.filter(c => titledHere.has(c.code));
    agreed.forEach(c => seen.add(c.code));
    const rest = list.filter(c => !seen.has(c.code));
    const loose = picks.filter(c => !here.has(c.code) && partly.has(c.code));
    list = [...first, ...agreed, ...rest, ...loose];
  }
  return { list, onet: useOnet };
}

/** One job, with its related jobs and the UMD majors that lead to it. */
export function getCareer(code) {
  ensure();
  const c = byCode.get(code);
  if (!c) return null;
  return {
    ...c,
    related: c.related.map(r => byCode.get(r)).filter(Boolean).map(summary),
    majors: (majorsFor.get(code) || []).map(id => ({ id, name: MAJOR_BY_ID[id]?.name || id })),
    onetUrl: ONET_PAGE(code),
    pay: payFor(code),
    outlook: outlookFor(code),
  };
}

/** UMD earnings for a major's field, and the jobs O*NET links to its program code. */
export function careersForMajor(id) {
  ensure();
  const mid = programId(id);
  const m = data.majors[mid];
  if (!m) return null;
  const field = m.family ? data.umdFields[m.family] : null;
  return {
    major: { id: mid, name: MAJOR_BY_ID[mid]?.name || mid, summary: MAJOR_SUMMARIES[mid] || null },
    cip: m.cip, cipTitle: m.cipTitle,
    umd: field ? {
      field: field.title, graduates: field.graduates,
      earnings1yr: field.earnings1yr, earnings4yr: field.earnings4yr, nationalEarnings1yr: field.nationalEarnings1yr,
      // Scorecard reports by field family, so several UMD majors can share one set of numbers.
      sharedWith: field.majors.filter(x => x !== mid).map(x => ({ id: x, name: MAJOR_BY_ID[x]?.name || x })),
    } : null,
    // Most common jobs first (BLS), as in Compare majors; catch-all groups and O*NET detail codes last.
    careers: m.careers.map(code => byCode.get(code)).sort((a, b) => commonRank(b) - commonRank(a)).map(summary),
    whereGradsWork: whereGradsWork(mid),
  };
}

/** For major matches (E3): each major's UMD earnings one year out (College Scorecard, by field). */
export function majorFacts() {
  ensure();
  const out = {};
  for (const [id, m] of Object.entries(data.majors)) {
    const f = m.family ? data.umdFields[m.family] : null;
    if (f?.earnings1yr) out[id] = { earnings1yr: f.earnings1yr, field: f.title };
  }
  return out;
}

// ---------------------------------------------------------------- fields map (0.7)

const brief = code => { const c = byCode.get(code); return c ? summary(c) : null; };
const majorBrief = id => { const m = MAJOR_BY_ID[id]; return m ? { id, name: m.name, college: m.college, lep: !!m.lep, url: m.url || null, summary: MAJOR_SUMMARIES[id] || null } : null; };
const subfieldOut = s => ({ id: s.id, name: s.name, study: s.study, work: s.work, majors: s.majors.map(majorBrief).filter(Boolean), careers: s.careers.map(brief).filter(Boolean) });

/** The whole map: fields, their subfields, majors and careers (with BLS pay where there is some). */
export function fieldsMap() {
  ensure();
  return { status: FIELDS_STATUS, summariesStatus: SUMMARIES_STATUS, fields: FIELDS.map(f => ({ id: f.id, name: f.name, study: f.study, work: f.work, subfields: f.subfields.map(subfieldOut) })) };
}
export function getField(id) {
  ensure();
  const f = FIELDS.find(x => x.id === id);
  return f ? { status: FIELDS_STATUS, summariesStatus: SUMMARIES_STATUS, id: f.id, name: f.name, study: f.study, work: f.work, subfields: f.subfields.map(subfieldOut) } : null;
}

// ---------------------------------------------------------------- dream job from a listing (P1)

let phraseCache = null;
// Words in a listing title that say the level or schedule, not the kind of job.
const LEVEL_WORDS = /\b(senior|sr|junior|jr|lead|principal|staff|associate|assistant|entry[- ]level|entry|early[- ]career|new grad(uate)?|graduate|intern(ship)?|co-?op|trainee|apprentice|fellow(ship)?|part[- ]time|full[- ]time|temporary|contract|remote|hybrid|i{1,3}|iv|level \d|\d)\b/gi;

/**
 * Which careers a job-board title is (E2's phrase matching, run the other way round).
 * Longer matching phrases are more specific, so they come first; ties go to the more common job (BLS).
 * When no career's titles appear in it, falls back to a word search and says so (how: 'words').
 */
export function careersForTitle(title, limit = 5) {
  ensure();
  phraseCache ??= data.careers.map(c => [c, careerPhrases(c)]);
  const emp = c => payFor(c.code)?.us?.employment || 0;
  const catchAll = c => /, all other$/i.test(c.title);
  const hits = [];
  for (const [c, phrases] of phraseCache) {
    const m = phrases.filter(p => titleMatches(title, [p]));
    if (!m.length) continue;
    const best = m.sort((a, b) => b.length - a.length)[0];
    // phrases[0] is the career's own name ("software developer"); the rest are O*NET's other titles.
    hits.push({ c, best, words: best.split(' ').length, own: titleMatches(title, [phrases[0]]) });
  }
  hits.sort((a, b) => catchAll(a.c) - catchAll(b.c) || b.words - a.words || b.own - a.own || emp(b.c) - emp(a.c));
  if (hits.length) return { how: 'title', careers: hits.slice(0, limit).map(h => ({ ...summary(h.c), matched: h.best })) };
  // No career's titles are in it. Every remaining word has to be in a career's name or other titles.
  const words = String(title).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\s[-–—|:]\s.*$|[,/].*$/, ' ').replace(LEVEL_WORDS, ' ')
    .replace(/[^a-z0-9+# ]/g, ' ').split(/\s+/).filter(w => w.length > 2).slice(0, 6);
  if (!words.length) return { how: 'none', careers: [] };
  const found = [];
  for (const c of data.careers) {
    const name = c.title.toLowerCase(), alt = c.titles.join(' | ').toLowerCase();
    let score = 0;
    for (const w of words) { const re = new RegExp(`\\b${w.replace(/[+#]/g, '\\$&')}(s|es)?\\b`); if (re.test(name)) score += 3; else if (re.test(alt)) score += 2; else { score = -1; break; } }
    if (score > 0) found.push([score, c]);
  }
  found.sort((a, b) => catchAll(a[1]) - catchAll(b[1]) || b[0] - a[0] || emp(b[1]) - emp(a[1]));
  return { how: found.length ? 'words' : 'none', careers: found.slice(0, limit).map(([, c]) => summary(c)) };
}

// ---------------------------------------------------------------- route map (S1)
/**
 * Majors as subway lines and the careers they lead to as stations (O*NET's program-to-job crosswalk).
 * Careers two or more of the chosen majors lead to are transfer stations; they always show. Each line also
 * shows its `per` most common other careers (BLS employment). `neighbors`: other majors that share the most
 * careers with the first line, to add next.
 */
export function routeMapData(ids = [], { per = 6, shared: maxShared = 8 } = {}) {
  ensure();
  const lines = [];
  for (const raw of ids.slice(0, 3)) {
    const id = programId(raw);
    const m = data.majors[id];
    if (!m || lines.some(l => l.id === id)) continue;
    lines.push({ id, name: MAJOR_BY_ID[id]?.name || id, all: m.careers.filter(c => byCode.has(c)) });
  }
  const count = new Map();
  for (const l of lines) for (const c of l.all) count.set(c, (count.get(c) || 0) + 1);
  const rank = code => commonRank(byCode.get(code));
  // Common jobs (with BLS employment) before narrow O*NET detail jobs and "All Other" catch-alls; then by how many lines share it.
  const tier = c => (rank(c) > 0 ? 1 : 0);
  const shared = [...count.keys()].filter(c => count.get(c) > 1 && rank(c) >= 0).sort((a, b) => tier(b) - tier(a) || count.get(b) - count.get(a) || rank(b) - rank(a) || a.localeCompare(b));
  const sharedShown = new Set(shared.slice(0, maxShared));
  const stations = {};
  const station = code => (stations[code] ||= { ...summary(byCode.get(code)), lines: lines.filter(l => l.all.includes(code)).map(l => l.id) });
  const out = lines.map(l => {
    const own = l.all.filter(c => count.get(c) === 1 && rank(c) >= 0).sort((a, b) => rank(b) - rank(a) || a.localeCompare(b));
    const stops = [...l.all.filter(c => sharedShown.has(c)), ...own.slice(0, per)];
    stops.forEach(station);
    return { id: l.id, name: l.name, total: l.all.length, stops, more: l.all.filter(c => !stops.includes(c)).sort((a, b) => rank(b) - rank(a)).map(c => station(c)).map(({ code, title }) => ({ code, title })) };
  });
  let neighbors = [];
  if (lines[0]) {
    const n = new Map();
    for (const c of lines[0].all) for (const other of majorsFor.get(c) || []) if (!lines.some(l => l.id === other)) n.set(other, (n.get(other) || 0) + 1);
    neighbors = [...n.entries()].filter(([id]) => MAJOR_BY_ID[id]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6).map(([id, k]) => ({ id, name: MAJOR_BY_ID[id].name, shared: k }));
  }
  return { lines: out, stations, sharedTotal: shared.length, neighbors, about: { crosswalk: data.about?.crosswalk || null, onet: data.about?.onet || null } };
}

// ---------------------------------------------------------------- Plan B paths (P8)
// An O*NET tool in our skill names ("Microsoft Excel" → "Excel"), so it can be checked against your skills.
const toolSkill = t => extractSkills(t, { includeSoft: false })[0]?.name || null;
const skillNames = list => [...new Set(list.map(toolSkill).filter(Boolean))];

/** O*NET's related jobs and the jobs that use the most of the same tools, skills and knowledge. */
export function planBFor(code) {
  ensure();
  const c = byCode.get(code);
  if (!c) return null;
  const r = planB(c, data.careers);
  const mine = skillNames(c.hotTechnology || []);
  // Several O*NET tools can be one skill of ours ("AWS"): new ones are only those the dream job doesn't use.
  const out = x => ({
    ...summary(byCode.get(x.code)), share: x.share, tools: x.tools, skills: x.skills, knowledge: x.knowledge,
    toolSkills: { both: skillNames(x.tools.both), add: skillNames(x.tools.add).filter(n => !mine.includes(n)) },
    majors: (majorsFor.get(x.code) || []).map(id => ({ id, name: MAJOR_BY_ID[id]?.name || id })),
  });
  return { ...summary(c), toolSkills: mine, related: r.related.map(out), similar: r.similar.map(out), onetUrl: ONET_PAGE(code), outlookTo: outlookAbout()?.areas?.us?.projected ?? null };
}
