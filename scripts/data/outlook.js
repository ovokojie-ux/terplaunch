// Job outlook for every job in the careers dataset: how many jobs there were in the base year, how many are
// projected ten years later, the change, and the average openings each year (from growth plus people leaving
// or changing jobs). Nationwide numbers are the U.S. Bureau of Labor Statistics' Employment Projections;
// Maryland's are the Maryland Department of Labor's. Both come through Projections Central
// (projectionscentral.org), the projections site run for the states with the U.S. Department of Labor.
// No key needed. Public data. Built into datasets/projections/outlook.json; the server reads it.
//
//   npm run data:outlook
//   (behind a network proxy, Node's fetch needs NODE_USE_ENV_PROXY=1 set first)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'datasets/projections/outlook.json');
const API = 'https://public.projectionscentral.org/Projections/LongTermRestJson/';
// Projections Central's area codes: 0 is the whole U.S., otherwise the state's FIPS code.
export const AREAS = { us: { label: 'United States', code: '0', by: 'U.S. Bureau of Labor Statistics, Employment Projections', url: 'https://www.bls.gov/emp/' },
  md: { label: 'Maryland', code: '24', by: 'Maryland Department of Labor', url: 'https://www.labor.maryland.gov/lmi/' } };
const PER = 100; // the API refuses bigger pages

const num = v => { const n = Number(String(v ?? '').replace(/,/g, '')); return String(v ?? '').trim() !== '' && Number.isFinite(n) ? n : null; };

/** One API row -> what we keep. Numbers the API leaves blank stay null. */
export function readRow(r) {
  return { base: num(r.Base), projected: num(r.Projected), change: num(r.Change), percent: num(r.PercentChange), openings: num(r.AvgAnnualOpenings) };
}

async function page(area, n) {
  for (let tries = 0; ; tries++) {
    const res = await fetch(`${API}${area}?items_per_page=${PER}&page=${n}`, { headers: { 'User-Agent': 'TerpLaunch data import' } });
    const text = await res.text();
    try { return JSON.parse(text); } catch {
      if (tries >= 2) throw new Error(`Projections Central didn't answer with data (area ${area}, page ${n}): ${text.slice(0, 80)}`);
      await new Promise(r => setTimeout(r, 2000 * (tries + 1)));
    }
  }
}

export async function build({ log = console.log } = {}) {
  const out = {}, years = {}, totals = {};
  for (const [key, a] of Object.entries(AREAS)) {
    const first = await page(a.code, 0);
    const rows = [...first.rows];
    for (let n = 1; n < first.pager.total_pages; n++) { rows.push(...(await page(a.code, n)).rows); await new Promise(r => setTimeout(r, 300)); }
    if (rows.length !== first.pager.total_items) throw new Error(`${a.label}: expected ${first.pager.total_items} rows, got ${rows.length}`);
    for (const r of rows) {
      const soc = r.OccCode.replace('-', '');
      if (r.OccCode === '00-0000') { totals[key] = readRow(r); continue; }
      (out[soc] ??= {})[key] = readRow(r);
    }
    years[key] = { base: +rows[0].BaseYear, projected: +rows[0].ProjYear };
    log(`  ${a.label}: ${rows.length} jobs, ${years[key].base} to ${years[key].projected}`);
  }
  // "All jobs" for comparison. If the API leaves out its total row, add up every detailed job instead.
  for (const key of Object.keys(AREAS)) {
    if (totals[key]?.percent != null) continue;
    let base = 0, projected = 0;
    for (const j of Object.values(out)) if (j[key]?.base != null && j[key]?.projected != null) { base += j[key].base; projected += j[key].projected; }
    totals[key] = { base, projected, change: projected - base, percent: Math.round((projected - base) / base * 1000) / 10, openings: null, summed: true };
  }
  return {
    about: {
      source: 'Projections Central (projectionscentral.org): U.S. Bureau of Labor Statistics Employment Projections for the U.S., Maryland Department of Labor for Maryland',
      url: 'https://projectionscentral.org/',
      license: 'Public data (U.S. and state government)',
      areas: Object.fromEntries(Object.entries(AREAS).map(([k, a]) => [k, { label: a.label, by: a.by, url: a.url, ...years[k] }])),
      note: 'Projected change in the number of jobs over ten years, and the average openings each year from growth plus people retiring or changing jobs. Projections, not promises.',
      jobs: Object.keys(out).length,
      builtAt: new Date().toISOString(),
    },
    allJobs: totals,
    outlook: out,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  build().then(d => {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(d, null, 1) + '\n');
    console.log(`Outlook for ${d.about.jobs} job codes -> ${path.relative(ROOT, OUT)}. All jobs: U.S. ${d.allJobs.us.percent}%, Maryland ${d.allJobs.md.percent}%`);
  }).catch(e => { console.error(e.message); process.exit(1); });
}
