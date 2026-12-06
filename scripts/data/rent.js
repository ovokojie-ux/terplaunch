// Typical rent for the offer comparison (L3): the median gross rent (rent plus utilities) by number of
// bedrooms, for every county and metro area the Census Bureau's American Community Survey 1-year estimates
// cover (places of 65,000 people or more). Public data. Built into datasets/census/rent.json.
//
//   npm run data:rent        CENSUS_API_KEY is optional here (a handful of requests)
//   (behind a network proxy, Node's fetch needs NODE_USE_ENV_PROXY=1 set first)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../../server/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'datasets/census/rent.json');
export const YEAR = 2025; // the newest 1-year survey (released each September)
// Median gross rent: all units, studio (no bedroom), 1 bedroom, 2 bedrooms.
const VARS = { all: 'B25031_001E', studio: 'B25031_002E', one: 'B25031_003E', two: 'B25031_004E' };
const GEOS = { county: 'county:*', metro: 'metropolitan statistical area/micropolitan statistical area:*' };

/** Census answers -> rows. Census marks missing medians with negative codes; those become null. */
export function readTable(rows, kind) {
  const [head, ...body] = rows;
  const at = k => head.indexOf(k);
  return body.map(r => {
    const v = k => { const n = Number(r[at(VARS[k])]); return Number.isFinite(n) && n > 0 ? n : null; };
    const id = kind === 'county' ? `c${r[at('state')]}${r[at('county')]}` : `m${r[at(GEOS.metro.split(':')[0])]}`;
    return { id, name: r[at('NAME')], kind, all: v('all'), studio: v('studio'), one: v('one'), two: v('two') };
  }).filter(x => x.all != null);
}

export async function build({ key = config.keys.censusKey } = {}) {
  const places = [];
  for (const [kind, geo] of Object.entries(GEOS)) {
    const url = `https://api.census.gov/data/${YEAR}/acs/acs1?get=NAME,${Object.values(VARS).join(',')}&for=${encodeURIComponent(geo)}${key ? `&key=${key}` : ''}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'TerpLaunch data import' } });
    if (!res.ok) throw new Error(`Census answered ${res.status} for ${kind}s`);
    places.push(...readTable(await res.json(), kind));
  }
  places.sort((a, b) => a.name.localeCompare(b.name));
  return {
    about: {
      source: `U.S. Census Bureau, American Community Survey ${YEAR} 1-year estimates, table B25031 (Median Gross Rent by Bedrooms)`,
      url: 'https://data.census.gov/table/ACSDT1Y2025.B25031',
      year: YEAR,
      note: 'Gross rent is rent plus utilities. The median is the middle: half of renting households paid less, half more. It covers all renters, not only people who just moved.',
      places: places.length,
      builtAt: new Date().toISOString(),
    },
    places,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  build().then(d => {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(d) + '\n');
    console.log(`Rent for ${d.about.places} counties and metro areas (${d.about.year}) -> ${path.relative(ROOT, OUT)}`);
  }).catch(e => { console.error(e.message); process.exit(1); });
}
