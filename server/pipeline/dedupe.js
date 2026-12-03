// Cross-platform de-duplication. The same opening often appears on the employer's ATS,
// LinkedIn, Indeed, Handshake and an aggregator — sometimes reposted by a staffing agency.
// We collapse those into ONE job with multiple "listed on" sources.

import { normalizeWhitespace, tokenize, jaccard, simhash, simhashDistance, hashString } from '../../shared/text.js';
import { matchCities } from '../../shared/umd.js';

const COMPANY_SUFFIX = /\b(incorporated|inc|llc|l\.l\.c|corp|corporation|co|company|ltd|limited|plc|lp|llp|pllc|pc|group|holdings|the|us|usa|u\.s|america|north america|federal|technologies|technology)\b/g;
const COMPANY_ALIASES = [
  [/^booz allen( hamilton)?/, 'booz allen hamilton'],
  [/^amazon( web services| com services| development center)?|^aws$/, 'amazon'],
  [/^google|^alphabet/, 'google'],
  [/^meta( platforms)?|^facebook/, 'meta'],
  [/^ernst (and|&) young|^ey$/, 'ey'],
  [/^pricewaterhousecoopers|^pwc/, 'pwc'],
  [/^deloitte/, 'deloitte'],
  [/^lockheed martin/, 'lockheed martin'],
  [/^northrop grumman/, 'northrop grumman'],
  [/^general dynamics|^gdit$/, 'general dynamics'],
  [/^raytheon|^rtx/, 'rtx'],
  [/^johns hopkins (university )?applied physics|^jhu ?apl|^jhuapl/, 'jhu apl'],
  [/^university of maryland,? college park|^university of maryland$|^umd$/, 'university of maryland'],
  [/^capital one/, 'capital one'],
  [/^ibm|^international business machines/, 'ibm'],
];

export function normalizeCompany(name = '') {
  let s = String(name).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ');
  s = normalizeWhitespace(s);
  for (const [re, v] of COMPANY_ALIASES) if (re.test(s)) return v;
  return normalizeWhitespace(s.replace(COMPANY_SUFFIX, ' ')) || s;
}

const TITLE_NOISE = [
  /\((?:[^)]*\b(remote|hybrid|on-?site|onsite|clearance|ts\/sci|secret|req|job id|location|[A-Z]{2}\b)[^)]*)\)/gi,
  /\[[^\]]*\]/g,
  /\b(req(uisition)?|job)\s*(id|#|no\.?)?\s*[:#]?\s*[a-z0-9-]{4,}\b/gi,
  /\s[-–|,]\s*(remote|hybrid|on-?site|onsite|usa?|united states|[a-z .]+,\s*[a-z]{2})\s*$/gi,
  /\b(remote|hybrid)\b/gi,
  /\b(20\d\d)\b/g,
];

export function normalizeTitle(title = '') {
  let s = String(title);
  for (const re of TITLE_NOISE) s = s.replace(re, ' ');
  s = s.toLowerCase()
    .replace(/\bsr\.?\b/g, 'senior').replace(/\bjr\.?\b/g, 'junior')
    .replace(/\bengr\b/g, 'engineer').replace(/\bdev\b/g, 'developer').replace(/\bmgr\b/g, 'manager')
    .replace(/\bnew grad(uate)?s?\b/g, 'new grad').replace(/\buniversity grad(uate)?\b/g, 'new grad').replace(/\brecent grad(uate)?\b/g, 'new grad')
    .replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ');
  s = normalizeWhitespace(s);
  return s.replace(/\b(i)$/, '1').replace(/\bii\b/g, '2').replace(/\biii\b/g, '3');
}

export function primaryCity(location = '') {
  const ids = matchCities(location);
  const nonRemote = ids.filter(i => i !== 'remote');
  if (nonRemote.length) return nonRemote.sort()[0];
  if (ids.includes('remote')) return 'remote';
  return normalizeWhitespace(String(location).toLowerCase().split(/[;,|]/)[0] || '').slice(0, 40) || 'unknown';
}

export function citiesCompatible(a = '', b = '') {
  const A = new Set(matchCities(a)), B = new Set(matchCities(b));
  if (!A.size || !B.size) return true; // unknown location: don't block a match
  for (const x of A) if (B.has(x)) return true;
  return false;
}

const TRACKING_PARAMS = /^(utm_|gh_src|gh_jid|source|src|ref|refid|trk|lever-source|lever-origin|iis|iisn|codes|mode|jobpipeline|from|clickid|campaign|_ga|gclid|fbclid|ss|sid)/i;
export function normalizeUrl(u) {
  if (!u) return null;
  try {
    const url = new URL(u);
    url.hash = '';
    for (const k of [...url.searchParams.keys()]) if (TRACKING_PARAMS.test(k)) url.searchParams.delete(k);
    url.searchParams.sort();
    return (url.host.replace(/^www\./, '') + url.pathname.replace(/\/+$/, '') + (url.search || '')).toLowerCase();
  } catch { return null; }
}

export function fingerprintOf(raw) {
  return `${normalizeCompany(raw.company)}|${normalizeTitle(raw.title)}|${primaryCity(raw.location)}`;
}

export function jobIdFor(fp) { return 'j_' + hashString(fp); }

const STAFFING = /\b(staffing|recruit(ing|ment|ers)?|talent (solutions|partners|group)|search group|placement|teksystems|robert half|insight global|kforce|randstad|adecco|aerotek|apex systems|actalent|kelly services|manpower|motion recruitment|cybercoders|jobot|hays|beacon hill|collabera|diverse lynx|infosys bpm|mindlance|russell tobin|vaco)\b/i;
export function isStaffingAgency(company = '') { return STAFFING.test(company); }

export const SOURCE_PRIORITY = {
  greenhouse: 100, lever: 100, ashby: 100, workday: 100, smartrecruiters: 100, 'employer-site': 95, usajobs: 98,
  handshake: 80, linkedin: 60, indeed: 55, glassdoor: 50, ziprecruiter: 45, themuse: 45, adzuna: 40, web: 35, manual: 30,
};

/**
 * In-memory index of existing jobs for fast candidate lookup during an ingest run.
 * entries: { id, company_norm, title_norm, location, simhash, description_len, urls:Set }
 */
export class DedupeIndex {
  constructor() {
    this.byFp = new Map();
    this.byCompany = new Map();
    this.byUrl = new Map();
    this.bySimBucket = new Map();
  }
  add(e) {
    this.byFp.set(e.fingerprint, e);
    if (!this.byCompany.has(e.company_norm)) this.byCompany.set(e.company_norm, []);
    this.byCompany.get(e.company_norm).push(e);
    for (const u of e.urls || []) if (u) this.byUrl.set(u, e);
    if (e.simhash && e.description_len > 500) {
      // 4 bands of 16 bits: near-duplicates (distance <= 3) share at least one band.
      for (let b = 0; b < 4; b++) {
        const key = b + ':' + e.simhash.slice(b * 4, b * 4 + 4);
        if (!this.bySimBucket.has(key)) this.bySimBucket.set(key, []);
        this.bySimBucket.get(key).push(e);
      }
    }
  }
  /**
   * Find the existing job a raw posting duplicates.
   * Returns { entry, reason, repost } or null.
   */
  find(raw, { simhash: sh, titleNorm, companyNorm, fp }) {
    const urls = [normalizeUrl(raw.url), normalizeUrl(raw.applyUrl)].filter(Boolean);
    for (const u of urls) { const e = this.byUrl.get(u); if (e) return { entry: e, reason: 'same link' }; }
    const exact = this.byFp.get(fp);
    if (exact && (!sh || !exact.simhash || simhashDistance(sh, exact.simhash) <= 18 || (raw.descriptionText || '').length < 600)) return { entry: exact, reason: 'same company, title and city' };
    const tTok = new Set(tokenize(titleNorm));
    for (const e of this.byCompany.get(companyNorm) || []) {
      const tj = jaccard(tTok, new Set(tokenize(e.title_norm)));
      if (tj >= 0.75 && citiesCompatible(raw.location, e.location)) {
        const d = sh && e.simhash ? simhashDistance(sh, e.simhash) : 99;
        if (d <= 10 || (tj === 1 && d <= 16)) return { entry: e, reason: `same company, near-identical title (${Math.round(tj * 100)}%) and description` };
      }
    }
    // Cross-company reposts (staffing agencies, scrapers) — near-identical long descriptions.
    if (sh && (raw.descriptionText || '').length > 500) {
      const seen = new Set();
      for (let b = 0; b < 4; b++) {
        for (const e of this.bySimBucket.get(b + ':' + sh.slice(b * 4, b * 4 + 4)) || []) {
          if (seen.has(e.id)) continue; seen.add(e.id);
          if (e.company_norm === companyNorm) continue;
          if (simhashDistance(sh, e.simhash) <= 3 && jaccard(tTok, new Set(tokenize(e.title_norm))) >= 0.5) {
            return { entry: e, reason: isStaffingAgency(raw.company) ? 'reposted by a staffing agency' : 'same description posted under a different company name', repost: true };
          }
        }
      }
    }
    return null;
  }
}

export function descriptionSimhash(text = '') {
  return text && text.length > 200 ? simhash(text) : null;
}
