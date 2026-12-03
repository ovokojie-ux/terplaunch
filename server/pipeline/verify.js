// Verification: is the listing still open, does it really exist, and is it legitimate?
// Produces job.trust = { level: verified|likely|unverified|flagged, score, reasons[], checkedAt }.

import dns from 'node:dns/promises';
import { getDb, nowIso, parseJson } from '../db.js';
import { request } from '../http.js';
import { CONNECTORS } from '../sources/registry.js';
import { isAggregatorHost, isAtsHost } from '../sources/jsonld.js';
import { isStaffingAgency } from './dedupe.js';
import { easternIso } from '../events/time.js';

const CLOSED_TEXT = /(no longer (?:accepting applications|available|active|open|posted)|this (?:job|position|posting|requisition|opening|role) (?:has been |is |was )?(?:closed|filled|expired|removed|unavailable|no longer available)|(?:job|posting) (?:has )?expired|position (?:has been )?filled|job not found|the job you are looking for (?:is|was|has)|sorry,? (?:this|the) (?:job|position) (?:is|has)|this job announcement has closed|applications? (?:are|is) (?:now )?closed)/i;

const SCAM_SIGNALS = [
  [/\b(pay|purchase|buy)\b[^.]{0,40}\b(training|starter kit|equipment|software|background check fee|certification fee)\b/i, 'Asks applicants to pay for training or equipment'],
  [/\b(send|deposit|cash)\b[^.]{0,30}\b(check|cheque|money order)\b|\bwire transfer\b|\bgift cards?\b/i, 'Mentions depositing checks / wiring money'],
  [/\b(telegram|whatsapp|signal app|wechat|google hangouts?)\b[^.]{0,60}\b(interview|contact|message|text)\b|\b(interview|contact)\b[^.]{0,40}\b(telegram|whatsapp)\b/i, 'Interview or contact via a chat app'],
  [/\b(reship(?:ping)?|package (?:forwarding|inspector)|parcel (?:forwarding|reshipper)|mystery shopper|payment processing agent|crypto(?:currency)? (?:transfer|exchange) agent)\b/i, 'Known fraudulent job type'],
  [/\b[\w.+-]+@(gmail|yahoo|hotmail|outlook|aol|proton(?:mail)?)\.com\b/i, 'Asks you to apply via a personal email address'],
  [/\b(no (?:experience|interview|resume) (?:needed|required)|start (?:today|immediately))\b[^.]{0,80}\$\s?\d{2,3}\s?(?:\/|per )\s?(?:hr|hour)/i, 'Unrealistic pay for no experience'],
  [/\b(ssn|social security number|bank account (?:number|details)|routing number)\b[^.]{0,40}\b(apply|application|send|provide)\b/i, 'Requests sensitive financial/identity info up front'],
];

export function scamSignals(text = '') {
  return SCAM_SIGNALS.filter(([re]) => re.test(text)).map(([, label]) => label);
}

const domainCache = new Map();
async function domainResolves(domain) {
  if (!domain) return null;
  if (domainCache.has(domain)) return domainCache.get(domain);
  let ok = false;
  try { ok = (await dns.resolve(domain)).length > 0; } catch { try { ok = (await dns.resolveMx(domain)).length > 0; } catch { ok = false; } }
  domainCache.set(domain, ok);
  return ok;
}

/** Generic link check for sources without an API: status code, redirects, and "closed" phrases. */
export async function checkUrl(url) {
  if (!url) return { status: 'unknown', detail: 'No link' };
  let res;
  try { res = await request(url, { retries: 1, timeoutMs: 15000, headers: { Accept: 'text/html' } }); }
  catch (e) { return { status: 'unknown', detail: e.message.slice(0, 120) }; }
  if (res.status === 404 || res.status === 410) return { status: 'gone', detail: `Link returns HTTP ${res.status}` };
  if ([401, 403, 429, 999].includes(res.status)) return { status: 'unknown', detail: `Site blocks automated checks (HTTP ${res.status})` };
  if (!res.ok) return { status: 'unknown', detail: `HTTP ${res.status}` };
  const finalUrl = res.url || url;
  try {
    const a = new URL(url), b = new URL(finalUrl);
    const idLike = a.pathname.match(/[0-9a-f-]{6,}|\d{4,}/i)?.[0];
    if (idLike && !finalUrl.includes(idLike) && /\/(careers?|jobs?|search|home)?\/?$/i.test(b.pathname)) return { status: 'gone', detail: 'Link now redirects to a generic careers page' };
  } catch { /* ignore */ }
  const body = (await res.text().catch(() => '')).slice(0, 400_000);
  if (CLOSED_TEXT.test(body.replace(/<[^>]+>/g, ' '))) return { status: 'gone', detail: 'Page says the job is closed' };
  return { status: 'active', detail: 'Link is live' };
}

export async function checkSource(src) {
  const connector = CONNECTORS[src.source.split(':')[0]];
  if (connector?.checkJob) {
    try { return await connector.checkJob(src); } catch (e) { return { status: 'unknown', detail: e.message.slice(0, 160) }; }
  }
  return checkUrl(src.apply_url || src.url);
}

/**
 * Compute trust from sources + content. Pure aside from the optional DNS check.
 * sources: rows from job_sources; job: row (with description, company, company_domain, apply_url)
 */
export async function computeTrust(job, sources, { checkDomain = true } = {}) {
  const reasons = [];
  let score = 20;
  const now = Date.now();
  const recent = s => s.last_checked_at && now - new Date(s.last_checked_at).getTime() < 48 * 3600 * 1000;
  const directLive = sources.find(s => s.is_direct && s.status === 'active' && (recent(s) || now - new Date(s.last_seen_at).getTime() < 36 * 3600 * 1000));
  if (directLive) {
    score += 50;
    reasons.push({ ok: true, text: directLive.platform === 'usajobs' ? 'Official USAJOBS announcement, confirmed open' : 'Confirmed open on the employer’s own career site' });
  }
  const activePlatforms = new Set(sources.filter(s => s.status === 'active').map(s => s.platform));
  if (activePlatforms.size >= 2) { score += 10; reasons.push({ ok: true, text: `Listed on ${activePlatforms.size} platforms that agree` }); }

  let host = null;
  try { host = new URL(job.apply_url).host.replace(/^www\./, ''); } catch { /* ignore */ }
  const dom = job.company_domain;
  if (dom && host && (host.endsWith(dom) || isAtsHost(host))) { score += 15; reasons.push({ ok: true, text: `Apply link goes to ${isAtsHost(host) ? 'the employer’s applicant tracking system' : dom}` }); }
  else if (host && isAggregatorHost(host) && !directLive) { score -= 10; reasons.push({ ok: false, text: 'Only found on job aggregators — not yet confirmed on the employer’s site' }); }

  if (checkDomain && dom && dom !== 'usajobs.gov') {
    const ok = await domainResolves(dom);
    if (ok === false) { score -= 25; reasons.push({ ok: false, text: `Company website (${dom}) does not resolve` }); }
    else if (ok) { score += 5; reasons.push({ ok: true, text: `Company website ${dom} exists` }); }
  }
  const desc = job.description || '';
  if (desc.length > 700) score += 5; else { score -= 5; reasons.push({ ok: false, text: 'Very short description' }); }
  const analysis = parseJson(job.analysis_json, {});
  if (analysis.salary) { score += 5; reasons.push({ ok: true, text: 'Pay range disclosed' }); }
  if (!job.company || /^(confidential|undisclosed|private|company)$/i.test(job.company.trim())) { score -= 15; reasons.push({ ok: false, text: 'Employer name hidden' }); }
  if (isStaffingAgency(job.company)) { score -= 5; reasons.push({ ok: false, text: 'Posted by a staffing/recruiting agency (the actual employer may differ)' }); }
  const reposts = sources.filter(s => parseJson(s.raw_json, {})?.repost);
  if (reposts.length) reasons.push({ ok: true, text: `Also reposted by ${[...new Set(reposts.map(s => parseJson(s.raw_json, {}).repost.company))].join(', ')} — merged here so you apply to the original` });

  const scams = scamSignals(desc);
  for (const s of scams) reasons.push({ ok: false, text: `Red flag: ${s}` });
  score -= scams.length * 25;

  const posted = job.posted_at ? new Date(job.posted_at).getTime() : null;
  if (posted && now - posted > 45 * 86400000) { score -= 5; reasons.push({ ok: false, text: 'Posted more than 45 days ago' }); }

  score = Math.max(0, Math.min(100, score));
  const level = scams.length >= 2 || score < 10 ? 'flagged' : directLive && score >= 70 ? 'verified' : score >= 45 ? 'likely' : 'unverified';
  return { level, score, reasons, checkedAt: nowIso() };
}

/**
 * Verify a batch of jobs (least-recently verified first). Updates source statuses,
 * job status (active/closed/expired), and trust.
 */
export async function verifyJobs({ limit = 200, jobIds = null, log = () => {} } = {}) {
  const db = getDb();
  const rows = jobIds
    ? jobIds.map(id => db.prepare('SELECT * FROM jobs WHERE id = ?').get(id)).filter(Boolean)
    : db.prepare(`SELECT * FROM jobs WHERE status IN ('active','unverified') AND demo = 0 ORDER BY COALESCE(last_verified_at, '1970') ASC LIMIT ?`).all(limit);
  const stats = { checked: 0, closed: 0, expired: 0, flagged: 0 };
  for (const job of rows) {
    const sources = db.prepare('SELECT * FROM job_sources WHERE job_id = ?').all(job.id);
    for (const s of sources) {
      if (s.status === 'gone') continue;
      const r = await checkSource(s);
      db.prepare('UPDATE job_sources SET status = ?, last_checked_at = ?, check_detail = ? WHERE id = ?')
        .run(r.status === 'gone' ? 'gone' : r.status === 'active' ? 'active' : s.status, nowIso(), r.detail, s.id);
      s.status = r.status === 'gone' ? 'gone' : r.status === 'active' ? 'active' : s.status;
      s.last_checked_at = nowIso();
    }
    const analysis = parseJson(job.analysis_json, {});
    let status = job.status, reason = job.status_reason;
    const live = sources.filter(s => s.status === 'active');
    const directGone = sources.some(s => s.is_direct && s.status === 'gone');
    if (!live.length || (directGone && !sources.some(s => s.is_direct && s.status === 'active'))) { status = 'closed'; reason = sources.map(s => s.check_detail).filter(Boolean)[0] || 'No longer listed anywhere'; stats.closed++; }
    else if (analysis.deadline && new Date(easternIso(analysis.deadline, '23:59')).getTime() < Date.now()) { status = 'expired'; reason = `Application deadline ${analysis.deadline} has passed`; stats.expired++; }
    const trust = await computeTrust({ ...job, status }, sources);
    if (trust.level === 'flagged') stats.flagged++;
    db.prepare('UPDATE jobs SET status = ?, status_reason = ?, trust_json = ?, last_verified_at = ?, updated_at = ? WHERE id = ?')
      .run(status === 'active' && trust.level === 'unverified' ? 'active' : status, reason, JSON.stringify(trust), nowIso(), nowIso(), job.id);
    stats.checked++;
    if (stats.checked % 25 === 0) log(`verified ${stats.checked}/${rows.length}`);
  }
  return stats;
}
