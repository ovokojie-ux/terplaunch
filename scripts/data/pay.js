// Pay for every job in the careers dataset, from the U.S. Bureau of Labor Statistics' Occupational
// Employment and Wage Statistics (OEWS) survey: what people in each job earn (lowest 10%, middle, top 10%)
// and how many hold it, for the whole U.S., Maryland, the Washington DC metro area and the Baltimore
// metro area. BLS data is public domain. Built into datasets/bls/pay.json; the server reads it.
//
//   npm run data:pay                 needs BLS_API_KEY (free: https://data.bls.gov/registrationEngine/)
//   npm run data:pay -- --limit 20   only the first 20 jobs (works without a key, for a quick check)
//
// Without a key BLS allows only a few small requests a day (shared by everyone on the same network), so
// a full run needs the key. With it, the whole run is about 210 requests, well under BLS's 500 a day.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../../server/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CAREERS = path.join(ROOT, 'datasets/onet/careers.json');
const OUT = path.join(ROOT, 'datasets/bls/pay.json');
const API = 'https://api.bls.gov/publicAPI/v2/timeseries/data/';

// Places, as OEWS series codes: area type (N nation, S state, M metro area) + 7-digit area code.
export const AREAS = {
  us: { label: 'United States', code: 'N0000000' },
  md: { label: 'Maryland', code: 'S2400000' },
  dc: { label: 'Washington DC metro area', code: 'M0047900' },
  baltimore: { label: 'Baltimore metro area', code: 'M0012580' },
};
// OEWS data types (checked against BLS's answers for software developers, 15-1252: the annual
// percentiles rise in order, the hourly median times 2,080 hours matches the annual median).
export const TYPES = {
  employment: '01', hourlyMedian: '08',
  p10: '11', p25: '12', median: '13', p75: '14', p90: '15',
};
// Everything for the U.S.; the middle pay and job count for the local areas.
const WANT = {
  us: ['employment', 'hourlyMedian', 'p10', 'p25', 'median', 'p75', 'p90'],
  md: ['employment', 'hourlyMedian', 'median'],
  dc: ['employment', 'hourlyMedian', 'median'],
  baltimore: ['employment', 'median'],
};

/** O*NET-SOC "15-1252.00" -> OEWS occupation "151252". */
export const socOf = onetCode => onetCode.slice(0, 7).replace('-', '');
/** OEWS series id: OEU + area + industry (000000 = all industries) + occupation + data type. */
export const seriesId = (area, soc, type) => `OEU${AREAS[area].code}000000${soc}${TYPES[type]}`;

/** One BLS data point -> { value, note }. Non-numbers ("-", "#", "*") become null with BLS's own footnote. */
export function readPoint(p) {
  if (!p) return { value: null, note: null };
  const notes = (p.footnotes || []).map(f => f?.text).filter(Boolean);
  const n = Number(String(p.value).replace(/,/g, ''));
  return { value: Number.isFinite(n) && String(p.value).trim() !== '' ? n : null, note: notes.join(' ') || null };
}

/** Turn BLS's series answers into { soc: { area: { type: value } } }, plus footnotes and the survey year. */
export function collect(series, socs) {
  const bySeries = new Map();
  for (const area of Object.keys(WANT)) for (const soc of socs) for (const type of WANT[area]) bySeries.set(seriesId(area, soc, type), { area, soc, type });
  const out = {}, years = new Map();
  for (const s of series) {
    const who = bySeries.get(s.seriesID);
    if (!who || !s.data?.length) continue;
    const latest = [...s.data].sort((a, b) => b.year.localeCompare(a.year))[0];
    years.set(latest.year, (years.get(latest.year) || 0) + 1);
    const { value, note } = readPoint(latest);
    const job = (out[who.soc] ??= {});
    const place = (job[who.area] ??= {});
    if (value != null) place[who.type] = value;
    if (note) (place.notes ??= []).includes(note) || place.notes.push(note);
  }
  return { pay: out, year: [...years].sort((a, b) => b[1] - a[1])[0]?.[0] || null };
}

async function ask(seriesid, key, year) {
  const body = { seriesid, startyear: String(year - 1), endyear: String(year), ...(key ? { registrationkey: key } : {}) };
  for (let tries = 0; ; tries++) {
    const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'TerpLaunch data import' }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => null);
    if (j?.status === 'REQUEST_SUCCEEDED') return j.Results?.series || [];
    const why = (j?.message || [res.statusText]).join(' ');
    if (/threshold|limit/i.test(why)) throw new Error(`BLS says the daily limit is used up: ${why}`);
    if (tries >= 2) throw new Error(`BLS refused the request: ${why}`);
    await new Promise(r => setTimeout(r, 3000 * (tries + 1)));
  }
}

export async function build({ key = config.keys.blsKey, limit = Infinity, log = console.log } = {}) {
  const careers = JSON.parse(fs.readFileSync(CAREERS, 'utf8')).careers;
  const socs = [...new Set(careers.map(c => socOf(c.code)))].slice(0, limit);
  const ids = [];
  for (const soc of socs) for (const [area, types] of Object.entries(WANT)) for (const t of types) ids.push(seriesId(area, soc, t));
  const per = key ? 50 : 25;
  if (!key && ids.length > per * 20) throw new Error(`That's ${Math.ceil(ids.length / per)} requests; without BLS_API_KEY, BLS allows about 25 a day. Add the key, or use --limit.`);
  const year = new Date().getFullYear();
  const series = [];
  for (let i = 0; i < ids.length; i += per) {
    series.push(...await ask(ids.slice(i, i + per), key, year));
    if ((i / per) % 20 === 0) log(`  ${Math.min(i + per, ids.length)} of ${ids.length} series`);
    await new Promise(r => setTimeout(r, 400));
  }
  const { pay, year: surveyYear } = collect(series, socs);
  const missing = socs.filter(s => !pay[s]?.us?.median && !pay[s]?.us?.hourlyMedian);
  return {
    about: {
      source: 'U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics (OEWS)',
      survey: surveyYear ? `May ${surveyYear}` : null,
      url: 'https://www.bls.gov/oes/',
      license: 'Public domain (U.S. government work)',
      areas: Object.fromEntries(Object.entries(AREAS).map(([k, a]) => [k, a.label])),
      note: 'Pay is what people in the job earn across all industries, before taxes. The middle is the median: half earn more, half less.',
      jobs: socs.length, withPay: socs.length - missing.length,
      builtAt: new Date().toISOString(),
    },
    pay,
    missing,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--limit');
  const limit = at > 0 ? parseInt(process.argv[at + 1], 10) : Infinity;
  if (!config.keys.blsKey) console.log('No BLS_API_KEY set, so BLS allows only a few small requests a day.');
  build({ limit }).then(d => {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(d, null, 1) + '\n');
    console.log(`Pay for ${d.about.withPay} of ${d.about.jobs} jobs (${d.about.survey}) -> ${path.relative(ROOT, OUT)}`);
    if (d.missing.length) console.log(`No BLS pay for ${d.missing.length} job codes (BLS groups some jobs together or doesn't publish them): ${d.missing.slice(0, 15).join(', ')}${d.missing.length > 15 ? '…' : ''}`);
  }).catch(e => { console.error(e.message); process.exit(1); });
}
