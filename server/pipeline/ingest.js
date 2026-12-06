// Job ingestion: fetch → filter (new-grad relevant, US) → analyze → de-duplicate/merge → store.

import { getDb, nowIso, parseJson, tx } from '../db.js';
import { config, loadSourcesConfig } from '../config.js';
import { buildTasks } from '../sources/registry.js';
import { analyzeJob } from '../../shared/jobAnalysis.js';
import { whoCanApply } from '../../shared/classYear.js';
import { detectUmdTies } from '../../shared/umd.js';
import { hashString } from '../../shared/text.js';
import {
  DedupeIndex, normalizeCompany, normalizeTitle, normalizeUrl, fingerprintOf, jobIdFor,
  descriptionSimhash, SOURCE_PRIORITY,
} from './dedupe.js';
import { computeTrust } from './verify.js';
import { onJobClosed } from '../notify/reminders.js';

const NON_US = /\b(united kingdom|uk|england|wales|manchester|edinburgh|london|scotland|canada|toronto|vancouver|montreal|ontario|india|bangalore|bengaluru|hyderabad|pune|chennai|gurgaon|noida|mumbai|germany|berlin|munich|france|paris|ireland|dublin|singapore|japan|tokyo|australia|sydney|melbourne|israel|tel aviv|netherlands|amsterdam|poland|warsaw|krakow|spain|madrid|barcelona|mexico|brazil|s[aã]o paulo|china|shanghai|beijing|shenzhen|hong kong|korea|seoul|switzerland|zurich|sweden|stockholm|denmark|copenhagen|philippines|manila|argentina|buenos aires|colombia|bogot[aá]|costa rica|portugal|lisbon|italy|milan|romania|ukraine|serbia|czech|prague|taiwan|taipei|vietnam|uae|dubai|south africa|nigeria|kenya|egypt|turkey|istanbul)\b/i;
const US_HINT = /\b(United States|USA|U\.S\.|US-Remote|Remote,? US|(?:AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)|Maryland|Virginia|California|Texas|New York, NY)\b/;

export function isUsLocation(loc = '') {
  if (!loc) return true;
  if (!NON_US.test(loc)) return true;
  return US_HINT.test(loc) && !/^\s*(london|toronto|bangalore|bengaluru|dublin|singapore|tokyo|paris|berlin)/i.test(loc);
}

function loadIndex(db) {
  const idx = new DedupeIndex();
  const rows = db.prepare(`SELECT id, fingerprint, company_norm, title_norm, location, simhash, length(description) AS description_len, status FROM jobs WHERE last_seen_at > ?`)
    .all(new Date(Date.now() - 150 * 86400000).toISOString());
  const urls = db.prepare('SELECT job_id, url_norm FROM job_sources WHERE url_norm IS NOT NULL').all();
  const byJob = new Map();
  for (const u of urls) { if (!byJob.has(u.job_id)) byJob.set(u.job_id, new Set()); byJob.get(u.job_id).add(u.url_norm); }
  for (const r of rows) idx.add({ ...r, urls: byJob.get(r.id) || new Set() });
  return idx;
}

function jobRowFromRaw(raw, analysis, now) {
  return {
    title: raw.title.trim(),
    company: (raw.company || '').trim() || 'Unknown employer',
    company_domain: raw.companyDomain || null,
    location: raw.location || (analysis.workMode === 'remote' ? 'Remote' : ''),
    lat: raw.lat ?? null, lng: raw.lng ?? null,
    description: raw.descriptionText || '',
    apply_url: raw.applyUrl || raw.url,
    employment_type: raw.employmentType || null,
    posted_at: raw.postedAt ? new Date(raw.postedAt).toISOString() : null,
    updated_at: now,
  };
}

function priorityOf(raw) { return (SOURCE_PRIORITY[raw.platform] ?? 30) + (raw.isDirect ? 5 : 0); }

/**
 * Process one raw posting. Returns 'created' | 'merged' | 'updated' | 'skipped:<reason>'.
 * Exported for tests and for the "add a job by link" feature.
 */
export function processRaw(raw, index, { now = nowIso(), demo = false, includeInternships = config.ingest.includeInternships, force = false } = {}) {
  const db = getDb();
  if (!raw?.title) return 'skipped:no-title';
  if (!force && config.ingest.usOnly && !isUsLocation(raw.location)) return 'skipped:non-us';
  if (!force && raw.postedAt && Date.now() - new Date(raw.postedAt).getTime() > config.ingest.maxAgeDays * 86400000) return 'skipped:too-old';

  const analysis = analyzeJob({ title: raw.title, company: raw.company, description: raw.descriptionText || '', location: raw.location, salary: raw.salary, workMode: raw.workMode, deadline: raw.deadline });
  if (raw.grade) analysis.grade = raw.grade;
  if (raw.descriptionIsSnippet) analysis.snippetOnly = true;
  if (!force && (analysis.level === 'senior' || analysis.level === 'mid')) return 'skipped:experienced-level';
  if (!force && analysis.level === 'intern' && !includeInternships) return 'skipped:internship';

  const companyNorm = normalizeCompany(raw.company);
  const titleNorm = normalizeTitle(raw.title);
  const fp = fingerprintOf(raw);
  const sh = descriptionSimhash(raw.descriptionText);
  const urlNorm = normalizeUrl(raw.applyUrl || raw.url);
  const sourceKey = raw.source;
  const sourceJobId = String(raw.sourceJobId || hashString(raw.url || raw.title));

  const existingSrc = db.prepare('SELECT * FROM job_sources WHERE source = ? AND source_job_id = ?').get(sourceKey, sourceJobId);
  let jobId, outcome, repost = null;

  if (existingSrc) {
    jobId = existingSrc.job_id;
    db.prepare('UPDATE job_sources SET last_seen_at = ?, status = ?, url = ?, apply_url = ?, url_norm = ?, raw_json = ? WHERE id = ?')
      .run(now, 'active', raw.url, raw.applyUrl || raw.url, urlNorm, JSON.stringify({ sourceRef: raw.sourceRef || null }), existingSrc.id);
    outcome = 'updated';
  } else {
    const match = index.find(raw, { simhash: sh, titleNorm, companyNorm, fp });
    if (match) {
      jobId = match.entry.id;
      outcome = 'merged';
      if (match.repost) repost = { company: raw.company, reason: match.reason };
    } else {
      jobId = jobIdFor(fp);
      if (db.prepare('SELECT 1 FROM jobs WHERE id = ?').get(jobId)) jobId = jobIdFor(fp + '|' + sourceKey + '|' + sourceJobId);
      outcome = 'created';
    }
  }
  const row = jobRowFromRaw(raw, analysis, now);
  if (outcome === 'created') {
    db.prepare(`INSERT INTO jobs (id, fingerprint, company_norm, title_norm, title, company, company_domain, location, lat, lng, description, apply_url, employment_type,
      posted_at, first_seen_at, last_seen_at, updated_at, analysis_json, ties_json, simhash, status, demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, 'active', ?)`)
      .run(jobId, fp, companyNorm, titleNorm, row.title, row.company, row.company_domain, row.location, row.lat, row.lng, row.description, row.apply_url, row.employment_type,
        row.posted_at, now, now, now, JSON.stringify(analysis), sh, demo ? 1 : 0);
    index.add({ id: jobId, fingerprint: fp, company_norm: companyNorm, title_norm: titleNorm, location: row.location, simhash: sh, description_len: row.description.length, urls: new Set([urlNorm]) });
  }
  if (!existingSrc) {
    db.prepare(`INSERT INTO job_sources (job_id, source, platform, source_job_id, url, apply_url, url_norm, is_direct, priority, first_seen_at, last_seen_at, status, raw_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`)
      .run(jobId, sourceKey, raw.platform, sourceJobId, raw.url, raw.applyUrl || raw.url, urlNorm, raw.isDirect ? 1 : 0, priorityOf(raw), now, now, JSON.stringify({ sourceRef: raw.sourceRef || null, publisher: raw.publisherName || null, repost }));
  }

  // Other platforms the same posting is listed on (e.g., JSearch apply_options).
  for (const opt of raw.alsoListed || []) {
    if (!opt.url) continue;
    const optKey = `listed:${opt.platform}`;
    const optId = hashString(normalizeUrl(opt.url) || opt.url);
    if (db.prepare('SELECT 1 FROM job_sources WHERE source = ? AND source_job_id = ?').get(optKey, optId)) {
      db.prepare('UPDATE job_sources SET last_seen_at = ?, status = ? WHERE source = ? AND source_job_id = ?').run(now, 'active', optKey, optId);
      continue;
    }
    db.prepare(`INSERT INTO job_sources (job_id, source, platform, source_job_id, url, apply_url, url_norm, is_direct, priority, first_seen_at, last_seen_at, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`)
      .run(jobId, optKey, opt.platform, optId, opt.url, opt.url, normalizeUrl(opt.url), opt.isDirect ? 1 : 0, (SOURCE_PRIORITY[opt.platform] ?? 30) + (opt.isDirect ? 5 : 0), now, now);
  }

  const current = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  const sources = db.prepare('SELECT * FROM job_sources WHERE job_id = ?').all(jobId);
  const top = Math.max(...sources.map(s => s.priority));
  const thisIsTop = priorityOf(raw) >= top;

  if (outcome === 'created') {
    db.prepare('UPDATE jobs SET ties_json = ? WHERE id = ?').run(JSON.stringify(detectUmdTies({ ...row, sources })), jobId);
  } else {
    // Canonical content comes from the highest-priority source (employer ATS > USAJOBS > Handshake > boards > aggregators).
    const better = !repost && thisIsTop && (row.description.length > 0.6 * (current.description || '').length || !current.description);
    const merged = better ? { ...current, ...row } : { ...current, last_seen_at: now };
    const ties = detectUmdTies({ ...merged, sources });
    const reopened = ['closed', 'expired'].includes(current.status);
    db.prepare(`UPDATE jobs SET title = ?, company = ?, company_domain = COALESCE(?, company_domain), location = ?, lat = COALESCE(?, lat), lng = COALESCE(?, lng), description = ?,
      apply_url = ?, employment_type = COALESCE(?, employment_type), posted_at = COALESCE(posted_at, ?), last_seen_at = ?, updated_at = ?, analysis_json = ?, ties_json = ?, simhash = COALESCE(?, simhash),
      status = CASE WHEN status IN ('closed','expired') THEN 'active' ELSE status END, status_reason = CASE WHEN status IN ('closed','expired') THEN 'Reposted / reopened' ELSE status_reason END
      WHERE id = ?`)
      .run(merged.title, merged.company, row.company_domain, merged.location, row.lat, row.lng, merged.description, better ? row.apply_url : current.apply_url, row.employment_type,
        row.posted_at, now, now, better ? JSON.stringify(analysis) : current.analysis_json, JSON.stringify(ties), better ? sh : null, jobId);
    if (reopened) outcome = 'merged';
  }
  return outcome;
}

async function refreshTrust(jobIds) {
  const db = getDb();
  for (const id of jobIds) {
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
    if (!job) continue;
    const sources = db.prepare('SELECT * FROM job_sources WHERE job_id = ?').all(id);
    const trust = await computeTrust(job, sources);
    db.prepare('UPDATE jobs SET trust_json = ? WHERE id = ?').run(JSON.stringify(trust), id);
  }
}

/** Mark postings that disappeared from a full employer board as gone; close jobs with no live source. */
function closeMissing(db, sourceKey, runStartedAt) {
  const gone = db.prepare(`SELECT id, job_id FROM job_sources WHERE source = ? AND status = 'active' AND last_seen_at < ?`).all(sourceKey, runStartedAt);
  let closed = 0;
  for (const g of gone) {
    db.prepare(`UPDATE job_sources SET status = 'gone', check_detail = 'Removed from employer board', last_checked_at = ? WHERE id = ?`).run(nowIso(), g.id);
    const live = db.prepare(`SELECT COUNT(*) AS n FROM job_sources WHERE job_id = ? AND status = 'active' AND is_direct = 1`).get(g.job_id).n;
    if (!live) {
      const r = db.prepare(`UPDATE jobs SET status = 'closed', status_reason = 'Removed from the employer’s job board', updated_at = ? WHERE id = ? AND status = 'active'`).run(nowIso(), g.job_id);
      if (r.changes) { closed++; onJobClosed(g.job_id).catch(() => {}); }
    }
  }
  return closed;
}

export async function runJobIngest({ only = null, log = console.log } = {}) {
  const db = getDb();
  const cfg = loadSourcesConfig();
  const tasks = buildTasks(cfg).filter(t => !only || t.key.startsWith(only));
  const index = loadIndex(db);
  const summary = [];
  const touched = new Set();
  for (const task of tasks) {
    const startedAt = nowIso();
    const run = db.prepare(`INSERT INTO source_runs (source, kind, started_at) VALUES (?, 'jobs', ?)`).run(task.key, startedAt);
    const stat = { fetched: 0, created: 0, merged: 0, updated: 0, skipped: 0, closed: 0 };
    try {
      const raws = await task.connector.fetchJobs(task.arg);
      stat.fetched = raws.length;
      tx(() => {
        for (const raw of raws) {
          const r = processRaw(raw, index, { now: nowIso() });
          if (r.startsWith('skipped')) stat.skipped++; else { stat[r]++; }
          if (!r.startsWith('skipped')) {
            const s = db.prepare('SELECT job_id FROM job_sources WHERE source = ? AND source_job_id = ?').get(raw.source, String(raw.sourceJobId));
            if (s) touched.add(s.job_id);
          }
        }
        if (task.fullBoard) stat.closed = closeMissing(db, task.connector.platform === 'employer-site' ? `jsonld:${new URL(task.arg.url).host}` : task.key, startedAt);
      });
      db.prepare(`UPDATE source_runs SET finished_at = ?, ok = 1, fetched = ?, created = ?, merged = ?, closed = ?, skipped = ? WHERE id = ?`)
        .run(nowIso(), stat.fetched, stat.created, stat.merged + stat.updated, stat.closed, stat.skipped, run.lastInsertRowid);
      log(`✓ ${task.label}: fetched ${stat.fetched}, new ${stat.created}, merged/updated ${stat.merged + stat.updated}, closed ${stat.closed}, skipped ${stat.skipped}`);
    } catch (e) {
      db.prepare(`UPDATE source_runs SET finished_at = ?, ok = 0, error = ? WHERE id = ?`).run(nowIso(), String(e.message).slice(0, 500), run.lastInsertRowid);
      log(`✗ ${task.label}: ${e.message}`);
    }
    summary.push({ key: task.key, label: task.label, ...stat });
  }
  await refreshTrust([...touched]);
  return { tasks: summary, touched: touched.size };
}

export function jobFromDb(row, { full = false } = {}) {
  if (!row) return null;
  const db = getDb();
  const sources = db.prepare('SELECT platform, source, url, apply_url, is_direct, status, last_seen_at, last_checked_at, check_detail, raw_json FROM job_sources WHERE job_id = ? ORDER BY priority DESC').all(row.id)
    .map(s => ({ platform: s.platform, publisher: parseJson(s.raw_json, {})?.publisher || null, repost: parseJson(s.raw_json, {})?.repost || null, url: s.url, applyUrl: s.apply_url, direct: !!s.is_direct, status: s.status, lastSeenAt: s.last_seen_at, lastCheckedAt: s.last_checked_at, detail: s.check_detail }));
  const analysis = parseJson(row.analysis_json, {});
  if (analysis.who === undefined) analysis.who = whoCanApply(`${row.title}\n${row.description || ''}`);
  const job = {
    id: row.id, title: row.title, company: row.company, companyDomain: row.company_domain, location: row.location, lat: row.lat, lng: row.lng,
    applyUrl: row.apply_url, employmentType: row.employment_type, postedAt: row.posted_at, firstSeenAt: row.first_seen_at, lastSeenAt: row.last_seen_at,
    status: row.status, statusReason: row.status_reason, lastVerifiedAt: row.last_verified_at, repostOf: row.repost_of, demo: !!row.demo,
    analysis, ties: parseJson(row.ties_json, []), trust: parseJson(row.trust_json, null), llm: parseJson(row.llm_json, null), sources,
  };
  if (full) job.description = row.description;
  else {
    // Compact list payload: drop long arrays.
    job.analysis = { ...analysis, responsibilities: undefined, requirements: undefined, preferredQualifications: undefined, benefits: undefined, preferredExperiences: undefined };
  }
  return job;
}
