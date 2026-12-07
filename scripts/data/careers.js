// Build TerpLaunch's careers dataset (datasets/onet/careers.json) from three public sources:
//
//   1. O*NET 31.0 (U.S. Department of Labor), CC BY 4.0: what each of about 1,000 jobs involves,
//      its skills, knowledge, typical education, interests, in-demand software and related jobs,
//      and every name people use for it (datasets/onet/job-titles.json, for the career search).
//   2. O*NET's crosswalk from federal program codes (CIP 2020) to jobs (O*NET-SOC 2019).
//   3. UMD's own report to the U.S. Department of Education (College Scorecard): bachelor's
//      graduates and median earnings 1 and 4 years after graduating, per field of study.
//
// Each UMD major's program code is in datasets/umd/major-cip.json (picked by hand; see the note there).
//
//   npm run data:careers                    download the sources, then build
//   npm run data:careers -- --build-only    build from what was downloaded before (data/onet/)
//
// The College Scorecard API needs a free api.data.gov key; set SCORECARD_API_KEY, or the shared
// DEMO_KEY is used (fine for this single request).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CACHE = path.join(ROOT, 'data/onet');
const OUT = path.join(ROOT, 'datasets/onet/careers.json');
const JOB_TITLES_OUT = path.join(ROOT, 'datasets/onet/job-titles.json');
const SCORECARD_SNAPSHOT = path.join(ROOT, 'datasets/scorecard/umd-fields.json');
const MAJOR_CIP = path.join(ROOT, 'datasets/umd/major-cip.json');

export const ONET_VERSION = '31.0';
const ONET_BASE = `https://www.onetcenter.org/dl_files/database/db_${ONET_VERSION.replace('.', '_')}_csv/`;
const CROSSWALK_URL = 'https://www.onetcenter.org/crosswalks/cip/Education_CIP_to_ONET_SOC.xlsx';
const UMD_UNITID = 163286;
const ONET_FILES = ['occupation_data', 'task_statements', 'task_ratings', 'essential_skills', 'transferable_skills',
  'knowledge', 'education', 'education_categories', 'job_zones', 'career_interest_types', 'related_occupations',
  'sample_of_reported_titles', 'software_skills', 'job_titles'];

// ---------- tiny readers (no dependencies) ----------

/** RFC 4180 CSV → array of objects keyed by the header row. */
export function parseCsv(text) {
  const rows = []; let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = ''; rows.push(row); row = [];
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.length > 1 || r[0]);
  return body.map(r => Object.fromEntries(head.map((h, j) => [h.replace(/^﻿/, ''), r[j] ?? ''])));
}

/** Read the files inside a .zip (an .xlsx is one) → Map(name → Buffer). */
function unzip(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error('Not a zip file.');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = new Map();
  for (let k = 0; k < count; k++) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    out.set(name, method === 8 ? zlib.inflateRawSync(raw) : raw);
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

const xmlText = s => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/** First sheet of an .xlsx → array of row arrays (strings). */
export function readXlsx(buf) {
  const files = unzip(buf);
  const shared = [...(files.get('xl/sharedStrings.xml')?.toString('utf8') || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => xmlText(m[1]));
  const sheet = files.get('xl/worksheets/sheet1.xml').toString('utf8');
  return [...sheet.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)].map(r => {
    const cells = [];
    for (const c of (r[1] || '').matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const col = [...c[1]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const v = c[3]?.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? c[3]?.match(/<is>([\s\S]*?)<\/is>/)?.[1];
      if (v == null) continue;
      cells[col] = /t="s"/.test(c[2]) ? shared[+v] : xmlText(v);
    }
    return cells;
  });
}

// ---------- download ----------

async function download() {
  const { request, getJson } = await import('../../server/http.js');
  fs.mkdirSync(CACHE, { recursive: true });
  for (const f of ONET_FILES) {
    const res = await request(ONET_BASE + f + '.csv');
    if (!res.ok) throw new Error(`O*NET ${f}.csv: HTTP ${res.status}`);
    fs.writeFileSync(path.join(CACHE, f + '.csv'), Buffer.from(await res.arrayBuffer()));
    console.log(`  O*NET ${f}.csv`);
  }
  const x = await request(CROSSWALK_URL);
  if (!x.ok) throw new Error(`CIP crosswalk: HTTP ${x.status}`);
  fs.writeFileSync(path.join(CACHE, 'cip-crosswalk.xlsx'), Buffer.from(await x.arrayBuffer()));
  console.log('  CIP → O*NET crosswalk');
  const key = process.env.SCORECARD_API_KEY || 'DEMO_KEY';
  const sc = await getJson(`https://api.data.gov/ed/collegescorecard/v1/schools?id=${UMD_UNITID}&fields=school.name,latest.programs.cip_4_digit&api_key=${encodeURIComponent(key)}`);
  fs.mkdirSync(path.dirname(SCORECARD_SNAPSHOT), { recursive: true });
  fs.writeFileSync(SCORECARD_SNAPSHOT, JSON.stringify(trimScorecard(sc), null, 1) + '\n');
  console.log('  College Scorecard (UMD fields of study)');
}

/** Keep only UMD's bachelor's fields and the numbers we show. */
export function trimScorecard(sc) {
  const r = sc?.results?.[0];
  const list = r?.['latest.programs.cip_4_digit'];
  if (!Array.isArray(list)) throw new Error('College Scorecard answered without a field-of-study list.');
  const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const fields = list.filter(p => p.credential?.level === 3).map(p => ({
    family: p.code,
    title: String(p.title || '').replace(/\.$/, ''),
    graduates: num(p.counts?.ipeds_awards2),
    earnings1yr: num(p.earnings?.['1_yr']?.overall_median_earnings),
    earnings4yr: num(p.earnings?.['4_yr']?.overall_median_earnings),
    nationalEarnings1yr: num(p.earnings?.['1_yr']?.overall_median_earnings_national),
  })).sort((a, b) => a.family.localeCompare(b.family));
  if (fields.length < 40) throw new Error(`Only ${fields.length} bachelor's fields came back from College Scorecard; keeping the old copy.`);
  return { source: 'U.S. Department of Education, College Scorecard (field of study)', school: r['school.name'], unitid: UMD_UNITID, fetchedAt: new Date().toISOString(), fields };
}

// ---------- build ----------

const num = s => (s === '' || s == null ? NaN : +s);
const groupBy = (rows, key = 'O*NET-SOC Code') => { const m = new Map(); for (const r of rows) { const k = r[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return m; };
const top = (rows, n, pick = r => r['Element Name']) => rows.sort((a, b) => num(b['Data Value']) - num(a['Data Value'])).slice(0, n).map(pick);
const tidyCip = c => { const m = String(c).trim().match(/^(\d{1,2})\.(\d{1,4})$/); return m ? `${m[1].padStart(2, '0')}.${m[2].padEnd(4, '0')}` : null; };

export function build({ csv, crosswalkRows, scorecard, majorCip, majors }) {
  const occ = csv.occupation_data;
  const tasks = groupBy(csv.task_statements), ratings = new Map();
  for (const r of csv.task_ratings) if (r['Scale ID'] === 'IM') ratings.set(r['Task ID'], num(r['Data Value']));
  const skills = groupBy([...csv.essential_skills, ...csv.transferable_skills].filter(r => r['Scale ID'] === 'IM' && r['Recommend Suppress'] !== 'Y' && r['Not Relevant'] !== 'Y'));
  const knowledge = groupBy(csv.knowledge.filter(r => r['Scale ID'] === 'IM' && r['Recommend Suppress'] !== 'Y' && r['Not Relevant'] !== 'Y'));
  const eduName = new Map(csv.education_categories.filter(r => r['Scale ID'] === 'RL').map(r => [r.Category, r['Category Description']]));
  const edu = groupBy(csv.education.filter(r => r['Scale ID'] === 'RL'));
  const zones = new Map(csv.job_zones.map(r => [r['O*NET-SOC Code'], +r['Job Zone']]));
  const interests = groupBy(csv.career_interest_types.filter(r => r['Scale ID'] === 'OI'));
  const related = groupBy(csv.related_occupations.filter(r => r['Relatedness Tier'] === 'Primary-Short'));
  const titles = groupBy(csv.sample_of_reported_titles);
  const software = groupBy(csv.software_skills.filter(r => r['Hot Technology'] === 'Y'));

  const shortEdu = d => d && d.replace(/ - awarded for completion.*$/, '').replace(/ \(such as.*\)$/, '').replace(/ or the equivalent$/, '');

  const careers = occ.map(o => {
    const code = o['O*NET-SOC Code'];
    const e = (edu.get(code) || []).sort((a, b) => num(b['Data Value']) - num(a['Data Value']))[0];
    const t = (tasks.get(code) || []).filter(x => x['Task Type'] !== 'Supplemental')
      .sort((a, b) => (ratings.get(b['Task ID']) || 0) - (ratings.get(a['Task ID']) || 0)).slice(0, 6).map(x => x.Task);
    const sw = software.get(code) || [];
    return {
      code, title: o.Title, description: o.Description,
      jobZone: zones.get(code) || null,
      education: e ? { level: shortEdu(eduName.get(e.Category)), percent: Math.round(num(e['Data Value'])) } : null,
      tasks: t,
      skills: top(skills.get(code) || [], 6),
      knowledge: top(knowledge.get(code) || [], 5),
      interests: top(interests.get(code) || [], 3),
      hotTechnology: [...new Set(sw.sort((a, b) => (b['In Demand'] === 'Y') - (a['In Demand'] === 'Y')).map(r => r['Workplace Example']))].slice(0, 10),
      titles: (titles.get(code) || []).filter(r => r['Shown in My Next Move'] === 'Y').map(r => r['Reported Job Title']).slice(0, 8),
      related: (related.get(code) || []).sort((a, b) => +a.Index - +b.Index).map(r => r['Related O*NET-SOC Code']).slice(0, 6),
    };
  });
  const byCode = new Map(careers.map(c => [c.code, c]));

  // CIP → careers
  const cipTitle = new Map(), cipCareers = new Map();
  const head = crosswalkRows.findIndex(r => r?.[0] === '2020 CIP Code');
  if (head < 0) throw new Error('The CIP crosswalk no longer has its "2020 CIP Code" header.');
  for (const r of crosswalkRows.slice(head + 1)) {
    const cip = tidyCip(r?.[0]); if (!cip || !r[2]) continue;
    cipTitle.set(cip, String(r[1]).trim());
    if (!byCode.has(r[2])) continue;
    if (!cipCareers.has(cip)) cipCareers.set(cip, []);
    cipCareers.get(cip).push(r[2]);
  }

  // Majors → careers + UMD earnings for the field family. Jobs a bachelor's prepares you for come first
  // (job zone 4), then ones needing more school (5), then the rest; college teaching jobs go last.
  const zoneOrder = { 4: 0, 5: 1, 3: 2, 2: 3, 1: 4 };
  const rank = code => (code.startsWith('25-1') ? 10 : 0) + (zoneOrder[byCode.get(code).jobZone] ?? 5);
  // A field with no recent graduates has no numbers worth showing (any earnings there are an older cohort's).
  const fields = new Map(scorecard.fields.filter(f => f.graduates > 0).map(f => [f.family, f]));
  const familyMajors = new Map();
  const out = {};
  for (const m of majors) {
    if (!(m.id in majorCip)) throw new Error(`datasets/umd/major-cip.json has no entry for "${m.id}" (${m.name}). Add its program code, or null.`);
    const cip = majorCip[m.id];
    if (cip && !cipTitle.has(cip)) throw new Error(`"${m.id}" points to ${cip}, which is not in O*NET's CIP crosswalk.`);
    const family = cip ? cip.replace('.', '').slice(0, 4) : null;
    const careerCodes = cip ? [...new Set(cipCareers.get(cip) || [])].sort((a, b) => rank(a) - rank(b) || byCode.get(a).title.localeCompare(byCode.get(b).title)) : [];
    out[m.id] = { cip, cipTitle: cip ? cipTitle.get(cip) : null, family: fields.has(family) ? family : null, careers: careerCodes };
    if (fields.has(family)) { if (!familyMajors.has(family)) familyMajors.set(family, []); familyMajors.get(family).push(m.id); }
  }
  const umdFields = {};
  for (const [family, ids] of familyMajors) umdFields[family] = { ...fields.get(family), majors: ids };

  return {
    about: {
      onet: { version: ONET_VERSION, source: 'O*NET 31.0 Database, U.S. Department of Labor, Employment and Training Administration', license: 'CC BY 4.0', url: 'https://www.onetcenter.org/database.html' },
      crosswalk: { source: 'O*NET CIP 2020 to O*NET-SOC 2019 crosswalk', url: 'https://www.onetcenter.org/crosswalks.html' },
      scorecard: { source: scorecard.source, school: scorecard.school, fetchedAt: scorecard.fetchedAt, url: 'https://collegescorecard.ed.gov/school/?163286' },
      builtAt: new Date().toISOString(),
    },
    careers, majors: out, umdFields,
  };
}

/**
 * Every name O*NET lists for each job ("Cop", "Auto Mechanic", "Equine Vet"), for the career search only:
 * { code: [names] } for the careers in the dataset, so a search for "cop" finds Police officers.
 */
export function buildJobTitles(rows, codes) {
  const keep = new Set(codes), out = {};
  for (const r of rows) {
    const code = r['O*NET-SOC Code'];
    if (!keep.has(code)) continue;
    const list = (out[code] ||= []);
    for (const t of [r['Job Title'], r['Short Title']]) if (t && !list.includes(t)) list.push(t);
  }
  return Object.fromEntries(Object.keys(out).sort().map(k => [k, out[k]]));
}

function loadAndBuild() {
  const csv = {};
  for (const f of ONET_FILES) {
    const p = path.join(CACHE, f + '.csv');
    if (!fs.existsSync(p)) throw new Error(`Missing ${p}. Run without --build-only first.`);
    csv[f] = parseCsv(fs.readFileSync(p, 'utf8'));
  }
  const crosswalkRows = readXlsx(fs.readFileSync(path.join(CACHE, 'cip-crosswalk.xlsx')));
  const scorecard = JSON.parse(fs.readFileSync(SCORECARD_SNAPSHOT, 'utf8'));
  const majorCip = JSON.parse(fs.readFileSync(MAJOR_CIP, 'utf8'));
  return import('../../shared/umd.js').then(({ MAJORS }) => {
    const data = build({ csv, crosswalkRows, scorecard, majorCip, majors: MAJORS });
    return { data, jobTitles: buildJobTitles(csv.job_titles, data.careers.map(c => c.code)) };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    if (!process.argv.includes('--build-only')) { console.log('Downloading…'); await download(); }
    const { data, jobTitles } = await loadAndBuild();
    if (data.careers.length < 800) throw new Error(`Only ${data.careers.length} careers; something went wrong, keeping the old file.`);
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(data) + '\n');
    fs.writeFileSync(JOB_TITLES_OUT, JSON.stringify(jobTitles) + '\n');
    const linked = Object.values(data.majors).filter(m => m.careers.length).length;
    console.log(`${data.careers.length} careers; ${linked} of ${Object.keys(data.majors).length} majors linked to careers; ${Object.keys(data.umdFields).length} UMD fields with graduate numbers. Wrote ${path.relative(ROOT, OUT)} (${Math.round(fs.statSync(OUT).size / 1024)} KB) and ${Object.values(jobTitles).flat().length} job names to ${path.relative(ROOT, JOB_TITLES_OUT)}.`);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
