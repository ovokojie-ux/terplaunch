// Careers: O*NET 31.0 jobs (U.S. Department of Labor, CC BY 4.0), linked to UMD majors through
// O*NET's program-code crosswalk, with UMD's own graduate earnings from College Scorecard.
// Built by `npm run data:careers` into datasets/onet/careers.json; read-only here, loaded once.
// Pay comes from BLS (OEWS), built by `npm run data:pay` into datasets/bls/pay.json; optional.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAJOR_BY_ID, programId } from '../../shared/umd.js';
import { FIELDS, FIELDS_STATUS } from '../../shared/data/fields.js';
import { MAJOR_SUMMARIES, SUMMARIES_STATUS } from '../../shared/data/major-summaries.js';

const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/onet/careers.json');
const PAY_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/bls/pay.json');
const GRADS_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/census/grads-work.json');
const FOD_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/umd/major-fod.json');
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
  majorsFor = new Map();
  for (const [id, m] of Object.entries(data.majors)) for (const code of m.careers) {
    if (!majorsFor.has(code)) majorsFor.set(code, []);
    majorsFor.get(code).push(id);
  }
  return data;
}
const ensure = () => data || loadCareers();

export function careersAbout() { return { ...ensure().about, pay: payAbout() }; }

const summary = c => {
  const p = payFor(c.code);
  return { code: c.code, title: c.title, jobZone: c.jobZone, education: c.education?.level || null, titles: c.titles.slice(0, 3), medianPay: p ? { annual: p.us.median, hourly: p.us.hourlyMedian } : null };
};

/** Search jobs by name, other job titles, and description. Name matches first. */
export function searchCareers({ q = '', zone, limit = 30, offset = 0 } = {}) {
  ensure();
  const words = String(q).toLowerCase().replace(/[^a-z0-9+#/ -]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 8);
  const z = zone ? +zone : null;
  const scored = [];
  for (const c of data.careers) {
    if (z && c.jobZone !== z) continue;
    let score = 0;
    if (words.length) {
      const title = c.title.toLowerCase(), alt = c.titles.join(' ').toLowerCase(), desc = c.description.toLowerCase(), tech = c.hotTechnology.join(' ').toLowerCase();
      for (const w of words) {
        if (title.includes(w)) score += 10;
        else if (alt.includes(w)) score += 6;
        else if (tech.includes(w)) score += 3;
        else if (desc.includes(w)) score += 1;
        else { score = -1; break; }
      }
      if (score < 0) continue;
    }
    scored.push([score, c]);
  }
  scored.sort((a, b) => b[0] - a[0] || a[1].title.localeCompare(b[1].title));
  const lim = Math.min(Math.max(+limit || 30, 1), 100), off = Math.max(+offset || 0, 0);
  return { total: scored.length, results: scored.slice(off, off + lim).map(([, c]) => summary(c)) };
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
    careers: m.careers.map(code => summary(byCode.get(code))),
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
