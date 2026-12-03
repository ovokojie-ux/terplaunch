// Generic schema.org/JobPosting importer. Most career sites embed JSON-LD so Google can index
// them, which makes this the safest way to import a single job a student pastes by URL
// (including many LinkedIn public job pages, Workday, iCIMS, SmartRecruiters, Greenhouse...).

import { request, safePublicRequest } from '../http.js';
import { htmlToText, decodeEntities } from '../../shared/text.js';
import { normalizeSalary } from '../../shared/jobAnalysis.js';
import { publisherToPlatform } from './apis.js';

const ATS_HOSTS = /(greenhouse\.io|lever\.co|ashbyhq\.com|myworkdayjobs\.com|workday\.com|smartrecruiters\.com|icims\.com|taleo\.net|successfactors\.com|jobvite\.com|bamboohr\.com|recruitee\.com|breezy\.hr|applytojob\.com|paylocity\.com|ultipro\.com|adp\.com|oraclecloud\.com|eightfold\.ai|phenompeople\.com|usajobs\.gov|ejobs\.umd\.edu)/i;
export const AGGREGATOR_HOSTS = /(linkedin\.com|indeed\.com|glassdoor\.com|ziprecruiter\.com|monster\.com|simplyhired\.com|adzuna\.com|themuse\.com|joinhandshake\.com|dice\.com|careerbuilder\.com|talent\.com|jooble\.org|lensa\.com|jobright\.ai|builtin\.com|wellfound\.com)/i;

export function isAtsHost(host = '') { return ATS_HOSTS.test(host); }
export function isAggregatorHost(host = '') { return AGGREGATOR_HOSTS.test(host); }

function* walk(node) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const n of node) yield* walk(n); return; }
  yield node;
  if (node['@graph']) yield* walk(node['@graph']);
}

export function extractJobPostings(html) {
  const out = [];
  for (const m of String(html).matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try { data = JSON.parse(m[1].trim()); } catch {
      try { data = JSON.parse(decodeEntities(m[1].trim())); } catch { continue; }
    }
    for (const n of walk(data)) {
      const t = n['@type'];
      if (t === 'JobPosting' || (Array.isArray(t) && t.includes('JobPosting'))) out.push(n);
    }
  }
  return out;
}

function placeToString(loc) {
  const arr = Array.isArray(loc) ? loc : loc ? [loc] : [];
  return arr.map(l => {
    const a = l.address || l;
    return [a.addressLocality, a.addressRegion].filter(Boolean).join(', ') || a.name || '';
  }).filter(Boolean).join('; ');
}

export function jobPostingToRaw(jp, pageUrl) {
  const host = new URL(pageUrl).host.replace(/^www\./, '');
  const org = jp.hiringOrganization || {};
  const bs = jp.baseSalary?.value || {};
  const unit = (bs.unitText || jp.baseSalary?.unitText || 'YEAR').toUpperCase();
  const remote = /telecommute/i.test(jp.jobLocationType || '');
  let companyDomain = null;
  try { if (org.sameAs) companyDomain = new URL(Array.isArray(org.sameAs) ? org.sameAs[0] : org.sameAs).host.replace(/^www\./, ''); } catch { /* ignore */ }
  if (!companyDomain && !isAtsHost(host) && !isAggregatorHost(host)) companyDomain = host;
  const platform = isAggregatorHost(host) ? publisherToPlatform(host) : 'web';
  return {
    source: `url:${host}`,
    platform: platform === 'web' && isAtsHost(host) ? 'employer-site' : platform,
    sourceJobId: String(jp.identifier?.value || jp.identifier || pageUrl),
    title: decodeEntities(jp.title || ''),
    company: decodeEntities(org.name || ''),
    companyDomain,
    location: placeToString(jp.jobLocation) + (remote ? '; Remote' : ''),
    descriptionText: htmlToText(jp.description || ''),
    url: pageUrl,
    applyUrl: jp.url || pageUrl,
    postedAt: jp.datePosted || null,
    deadline: jp.validThrough ? String(jp.validThrough).slice(0, 10) : null,
    employmentType: Array.isArray(jp.employmentType) ? jp.employmentType.join(', ') : jp.employmentType,
    salary: bs.minValue || bs.value ? normalizeSalary(+(bs.minValue ?? bs.value), +(bs.maxValue ?? bs.value), unit.startsWith('HOUR') ? 'hour' : 'year', jp.baseSalary?.currency) : null,
    isDirect: !isAggregatorHost(host),
  };
}

/** Fetch a URL and return a raw posting (or throw with a friendly message). */
export async function importFromUrl(url) {
  const res = await safePublicRequest(url, { retries: 1, timeoutMs: 15000, headers: { Accept: 'text/html' } });
  if (res.status === 404 || res.status === 410) throw Object.assign(new Error('That job page no longer exists (HTTP ' + res.status + ').'), { code: 'gone' });
  if (res.status === 999 || res.status === 403 || res.status === 429) throw Object.assign(new Error('That site blocks automated access. Paste the job description text instead.'), { code: 'blocked' });
  const html = (await res.text()).slice(0, 3_000_000);
  const postings = extractJobPostings(html);
  if (!postings.length) throw Object.assign(new Error('No structured job data found on that page. Paste the job description text instead.'), { code: 'nodata' });
  const raw = jobPostingToRaw(postings[0], res.finalUrl || url);
  if (!raw.title) throw new Error('Could not read the job title from that page.');
  return raw;
}

/** Configured career pages that list JobPosting JSON-LD (one page = one or more jobs). */
export const jsonldPages = {
  platform: 'employer-site',
  async fetchJobs(page) {
    const res = await request(page.url, { headers: { Accept: 'text/html' } });
    const html = await res.text();
    return extractJobPostings(html).map(jp => ({ ...jobPostingToRaw(jp, page.url), company: page.company || jp.hiringOrganization?.name, companyDomain: page.domain || null, source: `jsonld:${new URL(page.url).host}` }));
  },
};
