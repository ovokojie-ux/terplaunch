// Typical rent by county and metro area (Census ACS, built by `npm run data:rent`), for the offer comparison (L3).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../datasets/census/rent.json');
let data;

/** Load (or swap in, for tests; null for none) the rent data. */
export function loadRent(d) {
  if (d !== undefined) return (data = d);
  try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { data = null; }
  for (const p of data?.places || []) {
    // "District of Columbia, District of Columbia" -> "Washington, DC"; metro areas keep the Census name.
    p.label = p.id === 'c11001' ? 'Washington, DC' : p.name;
    p.words = `${p.label} ${p.name}`.toLowerCase().replace(/[’']/g, '');
  }
  return data;
}
const get = () => (data === undefined ? loadRent() : data);
const NEAR = /, (Maryland|District of Columbia|Virginia)$|\b(DC|MD|VA)\b/;
const pub = ({ words, tokens, ...p }) => p;
const tokensOf = p => (p.tokens ??= p.words.split(/[^a-z0-9.]+/).filter(Boolean));

// Cities near campus that people will type, and the county (or county-level city) they're in. The Census
// table is by county, so these point at it. Only cities that sit wholly in one county.
export const NEARBY_CITIES = {
  'College Park': 'c24033', 'Hyattsville': 'c24033', 'Greenbelt': 'c24033', 'Bowie': 'c24033', 'Riverdale Park': 'c24033', 'Upper Marlboro': 'c24033',
  'Silver Spring': 'c24031', 'Bethesda': 'c24031', 'Rockville': 'c24031', 'Gaithersburg': 'c24031', 'Takoma Park': 'c24031', 'Germantown': 'c24031',
  'Columbia': 'c24027', 'Ellicott City': 'c24027', 'Annapolis': 'c24003', 'Towson': 'c24005',
  'Reston': 'c51059', 'Herndon': 'c51059', 'McLean': 'c51059', 'Tysons': 'c51059', 'Ashburn': 'c51107',
};

/** Places whose name has a word starting with each word typed; nearby cities lead to their county. */
export function searchRent(q, limit = 8) {
  const d = get();
  if (!d) return { results: [], total: 0 };
  const words = String(q || '').toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9.]+/).filter(Boolean).slice(0, 6);
  if (!words.length) return { results: [], total: 0 };
  const has = toks => words.every(w => toks.some(t => t.startsWith(w)));
  const viaCity = Object.entries(NEARBY_CITIES).filter(([city]) => has(city.toLowerCase().split(' '))).map(([city, id]) => ({ city, p: d.places.find(x => x.id === id) })).filter(x => x.p);
  const hits = d.places.filter(p => has(tokensOf(p)));
  const rank = p => (tokensOf(p)[0].startsWith(words[0]) ? 0 : 2) + (NEAR.test(p.name) ? 0 : 1);
  hits.sort((a, b) => rank(a) - rank(b) || (a.kind === b.kind ? 0 : a.kind === 'county' ? -1 : 1) || a.label.localeCompare(b.label));
  const out = [...viaCity.map(({ city, p }) => ({ ...pub(p), via: city })), ...hits.map(pub)];
  return { results: out.slice(0, Math.min(Math.max(1, limit), 20)), total: out.length };
}
export function rentPlace(id) {
  const p = get()?.places.find(x => x.id === id);
  return p ? pub(p) : null;
}
export const rentAbout = () => get()?.about || null;
