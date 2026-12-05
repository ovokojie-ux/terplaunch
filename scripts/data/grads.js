// Where graduates actually work, by college major, from the Census Bureau's American Community Survey
// (ACS) Public Use Microdata Sample: 2020-2024, 5-year. For every person aged 25 to 64 with a bachelor's
// degree in a field (FOD1P) who has a job, it counts their occupation (OCCP), using the Census weights.
// UMD majors are matched to Census fields in datasets/umd/major-fod.json. Public data, no names.
// Built into datasets/census/grads-work.json; the server reads it.
//
//   npm run data:grads        needs CENSUS_API_KEY (free: https://api.census.gov/data/key_signup.html)
//
// About 76 requests (one per Census field). Small groups are left out rather than guessed: a field needs
// at least MIN_FIELD people in the sample, and a job at least MIN_JOB, to be shown.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../../server/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MAP = path.join(ROOT, 'datasets/umd/major-fod.json');
const OUT = path.join(ROOT, 'datasets/census/grads-work.json');
export const VINTAGE = '2024';
const BASE = `https://api.census.gov/data/${VINTAGE}/acs/acs5/pums`;
export const MIN_FIELD = 300, MIN_JOB = 30, TOP = 10;

const EMPLOYED = new Set(['1', '2', '4', '5']); // ESR: civilian or armed forces, at work or with a job
const GRAD_DEGREE = new Set(['22', '23', '24']); // SCHL: master's, professional, doctorate

/** Census occupation label "CMM-Software Developers" -> "Software Developers". */
export const occTitle = label => String(label || '').replace(/^[A-Z]{3}-/, '').trim();

/** Count jobs for one field from the API's rows ([header, ...rows]). */
export function tally(rows, occLabels = {}) {
  const [head, ...data] = rows;
  const at = name => head.indexOf(name);
  const [w, occ, age, esr, schl] = ['PWGTP', 'OCCP', 'AGEP', 'ESR', 'SCHL'].map(at);
  if ([w, occ, age, esr, schl].some(i => i < 0)) throw new Error(`Unexpected columns from the Census: ${head.join(', ')}`);
  let people = 0, sample = 0, grad = 0;
  const jobs = new Map();
  for (const r of data) {
    const a = +r[age];
    if (a < 25 || a > 64 || !EMPLOYED.has(String(r[esr]))) continue;
    const code = String(r[occ]).padStart(4, '0');
    if (code === '0009' || code === '0000') continue;
    const weight = +r[w];
    people += weight; sample++;
    if (GRAD_DEGREE.has(String(r[schl]))) grad += weight;
    const j = jobs.get(code) || { weight: 0, sample: 0 };
    j.weight += weight; j.sample++;
    jobs.set(code, j);
  }
  if (sample < MIN_FIELD) return { people, sample, tooSmall: true, jobs: [] };
  const top = [...jobs].filter(([, j]) => j.sample >= MIN_JOB).sort((a, b) => b[1].weight - a[1].weight).slice(0, TOP)
    .map(([code, j]) => ({ occ: code, title: occTitle(occLabels[code]) || code, share: Math.round((j.weight / people) * 1000) / 10, sample: j.sample }));
  return { people, sample, gradDegree: Math.round((grad / people) * 1000) / 10, jobs: top };
}

async function getJson(url) {
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'TerpLaunch data import' }, redirect: 'manual' });
    if (res.status === 302 && /missing_key|invalid_key/.test(res.headers.get('location') || '')) throw new Error('The Census says the key is missing or not active yet (check the activation email).');
    if (res.ok) return res.json();
    if (tries >= 2) throw new Error(`Census answered ${res.status} for ${url.replace(/key=[^&]+/, 'key=…')}`);
    await new Promise(r => setTimeout(r, 3000 * (tries + 1)));
  }
}

export async function build({ key = config.keys.censusKey, log = console.log } = {}) {
  if (!key) throw new Error('Set CENSUS_API_KEY first (free: https://api.census.gov/data/key_signup.html).');
  const map = JSON.parse(fs.readFileSync(MAP, 'utf8')).majors;
  const fod = (await getJson(`${BASE}/variables/FOD1P.json`)).values.item;
  const occ = (await getJson(`${BASE}/variables/OCCP.json`)).values.item;
  const codes = [...new Set(Object.values(map).map(([c]) => c))].sort();
  const fields = {};
  for (const [i, code] of codes.entries()) {
    const rows = await getJson(`${BASE}?get=PWGTP,OCCP,AGEP,ESR,SCHL&FOD1P=${code}&key=${encodeURIComponent(key)}`);
    fields[code] = { label: fod[code] || code, ...tally(rows, occ) };
    if (i % 10 === 0) log(`  ${i + 1} of ${codes.length} fields`);
    await new Promise(r => setTimeout(r, 300));
  }
  return {
    about: {
      source: 'U.S. Census Bureau, American Community Survey Public Use Microdata Sample (PUMS), 2020-2024 5-year',
      url: 'https://www.census.gov/programs-surveys/acs/microdata.html',
      who: 'People aged 25 to 64 with a job, by the field of their (first) bachelor’s degree, across the U.S. Shares use the Census weights.',
      note: `A job is listed only if at least ${MIN_JOB} people in the sample hold it, and a field only if at least ${MIN_FIELD} do. These are survey estimates, so small shares are rough.`,
      license: 'Public domain (U.S. government work)',
      builtAt: new Date().toISOString(),
    },
    fields,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  build().then(d => {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(d, null, 1) + '\n');
    const small = Object.entries(d.fields).filter(([, f]) => f.tooSmall).map(([c, f]) => `${c} ${f.label}`);
    console.log(`Where grads work: ${Object.keys(d.fields).length} Census fields -> ${path.relative(ROOT, OUT)}`);
    if (small.length) console.log(`Too few people in the sample to show: ${small.join('; ')}`);
  }).catch(e => { console.error(e.message); process.exit(1); });
}
