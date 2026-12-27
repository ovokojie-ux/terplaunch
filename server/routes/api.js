import express from 'express';
import crypto from 'node:crypto';
import { getDb, nowIso, parseJson } from '../db.js';
import { config } from '../config.js';
import { jobFromDb, processRaw, runJobIngest } from '../pipeline/ingest.js';
import { verifyJobs, computeTrust } from '../pipeline/verify.js';
import { DedupeIndex } from '../pipeline/dedupe.js';
import { importFromUrl } from '../sources/jsonld.js';
import { jsearch } from '../sources/apis.js';
import { disabledKeyedSources } from '../sources/registry.js';
import { runEventIngest, eventFromDb, upsertEvent } from '../events/ingest.js';
import { buildIcs, googleCalendarUrl } from '../events/ics.js';
import { easternIso } from '../events/time.js';
import { providerStatus, sendEmail } from '../notify/providers.js';
import { startVerification, confirmVerification, createReminders, listReminders, cancelReminder, UserError } from '../notify/reminders.js';
import { createSeatAlert, listSeatAlerts, cancelSeatAlert } from '../notify/seatAlerts.js';
import { reviewStats, moderationQueue, moderate, ReviewError } from '../reviews.js';
import { llmAvailable, aiResumeReview, enrichPending, enrichJob } from '../pipeline/llm.js';
import { analyzeJob } from '../../shared/jobAnalysis.js';
import { detectUmdTies, findMajor, matchCities, locationMatchesCities, CITIES, milesFromCampus, findUmdEmployer, COLLEGES, MAJORS } from '../../shared/umd.js';
import { FOUR_YEAR_PLANS, COLLEGE_PLAN_PAGES } from '../../shared/data/four-year-plans.js';
import { PLAN_FILES, PLAN_FILES_READ } from '../../shared/data/plan-files.js';
import { REQUIREMENT_NOTICES } from '../../shared/data/requirement-notices.js';
import { PROGRAM_BY_ID, scholarsPrograms } from '../../shared/data/schedule-programs.js';
import { careerPhrases, titleMatches } from '../../shared/careerTitles.js';
import { keywordMatcher } from '../../shared/search.js';
import { scoreJob, demandedSkills } from '../../shared/match.js';
import { extractSkills, categoryOf } from '../../shared/skills.js';
import { whoCanApply, yearFit } from '../../shared/classYear.js';
import { findCourses } from '../data/courseFinder.js';
import { meOf } from '../../shared/match.js';
import { gpaOf } from '../../shared/profile.js';
import { parseResume, scoreResume } from '../../shared/resume.js';
import { recommend } from '../../shared/recommend.js';
import { htmlToText } from '../../shared/text.js';
import { rateLimit } from '../ratelimit.js';
import { searchCourses, getCourse, courseRows, courseTerms, latestTerm, liveSections, LIVE_MINUTES, SOC } from '../data/testudo.js';
import { termDates, DATES_PAGE, datesBetween } from '../data/termDates.js';
import { courseGpa, courseGrades, courseUrl, professor, lastPlanetTerpRun } from '../data/planetterp.js';
import { searchCareers, getCareer, careersForMajor, routeMapData, careersAbout, fieldsMap, getField, majorFacts, careersForTitle, planBFor, onetKeyword } from '../data/careers.js';
import { onetKeywordSearch } from '../data/onetSearch.js';
import { answer as askAnswer, ASK_MAX } from '../data/ask.js';
import { ladder, recruitingFacts, topSkills } from '../../shared/careerPaths.js';
import { ROLE_FAMILIES } from '../../shared/roles.js';
import { freshness } from '../data/freshness.js';
import { searchRent, rentPlace, rentAbout } from '../data/rent.js';
import { compareMajors } from '../data/compare.js';
import { planCatalog } from '../data/catalog.js';
import { REQUIREMENTS, REQUIREMENTS_READ } from '../../shared/data/requirements/index.js';
import { validatePlan } from '../../shared/requirements.js';
import { buildPlan } from '../../shared/planBuilder.js';
import { rankCandidates } from '../../shared/schedule.js';
import { GEN_ED_TITLES } from '../../shared/requirements.js';
import { adminLocked, adminFailed } from '../security.js';

export const api = express.Router();

// ------------------------------------------------------------------ helpers

const wrap = fn => (req, res) => Promise.resolve(fn(req, res)).catch(e => {
  if (e instanceof UserError) return res.status(e.status).json({ error: e.message });
  console.error(e);
  res.status(500).json({ error: 'Something went wrong on our side.' });
});

const list = v => (Array.isArray(v) ? v : v ? String(v).split(',') : []).map(s => s.trim()).filter(Boolean);
const clampStr = (s, n) => String(s ?? '').slice(0, n);

function requireAdmin(req, res, next) {
  const tok = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!config.adminToken) return res.status(503).json({ error: 'Set ADMIN_TOKEN to enable the admin panel.' });
  if (adminLocked(req.ip)) return res.status(429).json({ error: 'Too many wrong tries. Wait 15 minutes.' });
  // Compared as hashes: same length every time, so the time it takes says nothing about the token.
  const h = s => crypto.createHash('sha256').update(s).digest();
  if (!crypto.timingSafeEqual(h(tok), h(config.adminToken))) { adminFailed(req.ip); return res.status(401).json({ error: 'Unauthorized' }); }
  next();
}

// ------------------------------------------------------------------ jobs cache
let cache = { version: null, items: [] };
function loadJobs() {
  const db = getDb();
  const v = db.prepare(`SELECT MAX(updated_at) AS u, COUNT(*) AS n, MAX(last_verified_at) AS lv FROM jobs`).get();
  const version = `${v.u}|${v.n}|${v.lv}`;
  if (cache.version === version) return cache.items;
  const rows = db.prepare(`SELECT * FROM jobs WHERE status = 'active' ${config.demo ? '' : 'AND demo = 0'}`).all();
  const srcRows = db.prepare(`SELECT job_id, platform, url, apply_url, is_direct, status, last_seen_at, last_checked_at, check_detail, raw_json, priority FROM job_sources ORDER BY priority DESC`).all();
  const byJob = new Map();
  for (const s of srcRows) {
    if (!byJob.has(s.job_id)) byJob.set(s.job_id, []);
    byJob.get(s.job_id).push({ platform: s.platform, publisher: parseJson(s.raw_json, {})?.publisher || null, repost: parseJson(s.raw_json, {})?.repost || null, url: s.url, applyUrl: s.apply_url, direct: !!s.is_direct, status: s.status, lastSeenAt: s.last_seen_at, lastCheckedAt: s.last_checked_at, detail: s.check_detail });
  }
  cache = {
    version,
    items: rows.map(r => {
      const analysis = parseJson(r.analysis_json, {});
      const llm = parseJson(r.llm_json, null);
      if (llm?.summary) analysis.summary = llm.summary;
      return {
        id: r.id, title: r.title, company: r.company, location: r.location, lat: r.lat, lng: r.lng, applyUrl: r.apply_url,
        postedAt: r.posted_at, firstSeenAt: r.first_seen_at, lastSeenAt: r.last_seen_at, lastVerifiedAt: r.last_verified_at, demo: !!r.demo,
        analysis: { family: analysis.family, familyLabel: analysis.familyLabel, level: analysis.level, levelLabel: analysis.levelLabel, yearsRequired: analysis.yearsRequired, skills: analysis.skills, clearance: analysis.clearance, citizenshipRequired: analysis.citizenshipRequired, sponsorship: analysis.sponsorship, who: analysis.who !== undefined ? analysis.who : whoCanApply(`${r.title}\n${r.description || ''}`), majors: analysis.majors, salary: analysis.salary, workMode: analysis.workMode, deadline: analysis.deadline, startDate: analysis.startDate, summary: analysis.summary, grade: analysis.grade, snippetOnly: analysis.snippetOnly },
        ties: parseJson(r.ties_json, []), trust: parseJson(r.trust_json, null), sources: byJob.get(r.id) || [],
        _search: `${r.title} ${r.company} ${r.location} ${(analysis.skills?.required || []).join(' ')} ${(analysis.skills?.preferred || []).join(' ')} ${(r.description || '').slice(0, 2500)}`.toLowerCase(),
      };
    }),
  };
  return cache.items;
}
export function invalidateJobsCache() { cache.version = null; }

function profileFromQuery(q) {
  return {
    majorId: q.major || null,
    minorIds: list(q.minors),
    families: list(q.families),
    cities: list(q.cities),
    remoteOk: q.remote === '1' || q.remote === 'true',
    skills: list(q.skills).slice(0, 80),
    citizen: q.citizen || 'unknown',
    needsSponsorship: q.sponsorship === '1' || q.sponsorship === 'true',
    clearance: q.clearance || 'none',
    minSalary: q.minSalary ? parseInt(q.minSalary, 10) : null,
    wantInternships: q.internships === '1',
    stage: String(q.stage || '').slice(0, 10), grad: String(q.grad || '').slice(0, 40), gpa: gpaOf(q.gpa),
  };
}

export const MILE_STEPS = [5, 10, 25, 50, 100, 250];
function filterJobs(items, q, profile) {
  // Same loose search as the campus calendar: word roots, a few topic names, "or" for alternatives.
  const matches = keywordMatcher(String(q.q || '').slice(0, 100));
  const cities = list(q.city);
  const fams = list(q.family);
  const levels = list(q.level).length ? list(q.level) : ['entry', 'early', 'unspecified', 'intern']; // internships rank low unless you're a student or want them
  const me = meOf(profile);
  const whoFilter = ['now', 'first'].includes(q.who) ? q.who : '';
  const modes = list(q.workMode);
  const platforms = list(q.platform);
  const trustMin = q.trust || 'any';
  const posted = q.postedWithin ? parseInt(q.postedWithin, 10) : null;
  const salMin = q.salaryMin ? parseInt(q.salaryMin, 10) : null;
  const miles = MILE_STEPS.includes(+q.miles) ? +q.miles : null; // the distance slider
  return items.filter(j => {
    const a = j.analysis;
    if (!matches(j._search)) return false;
    if (miles) {
      // Remote jobs have no distance: they stay unless you turn them off. A job with no place we can map is left out.
      if (a.workMode === 'remote' || matchCities(j.location || '').includes('remote')) { if (q.remote === '0') return false; }
      else { const d = milesFromCampus(j); if (d == null || d > miles) return false; }
    }
    if (cities.length) {
      const jc = matchCities(j.location || '');
      const remote = a.workMode === 'remote' || jc.includes('remote');
      if (!(remote && cities.includes('remote')) && !locationMatchesCities(j.location || '', cities.filter(c => c !== 'remote'), { lat: j.lat, lng: j.lng })) return false;
    }
    if (fams.length && !fams.includes(a.family)) return false;
    if (!levels.includes(a.level)) return false;
    if (modes.length && !modes.includes(a.workMode)) return false;
    if (q.umd === '1' && !(j.ties || []).length) return false;
    if (q.umdStrong === '1' && !(j.ties || []).some(t => t.type !== 'near')) return false;
    if (trustMin === 'verified' && j.trust?.level !== 'verified') return false;
    if (trustMin === 'likely' && !['verified', 'likely'].includes(j.trust?.level)) return false;
    if (j.trust?.level === 'flagged' && q.showFlagged !== '1') return false;
    if (q.noClearance === '1' && a.clearance) return false;
    if (q.citizen === 'no' && a.citizenshipRequired && q.hideIneligible !== '0') return false;
    if (profile.needsSponsorship && a.sponsorship === 'no' && q.hideIneligible !== '0') return false;
    if (salMin && !(a.salary?.annualMax >= salMin)) return false;
    if (q.salaryListed === '1' && !a.salary) return false;
    if (posted && new Date(j.postedAt || j.firstSeenAt).getTime() < Date.now() - posted * 86400000) return false;
    if (platforms.length && !j.sources.some(s => platforms.includes(s.platform) && s.status === 'active')) return false;
    if (q.deadline === '1' && !a.deadline) return false;
    if (whoFilter === 'first' && !(a.who?.all || a.who?.years?.includes(1))) return false;
    if (whoFilter === 'now' || q.gpaOk === '1') {
      const st = yearFit(a.who, me, { level: a.level }).status;
      if (whoFilter === 'now' && !['open', 'unknown', 'nome'].includes(st)) return false;
      if (q.gpaOk === '1' && st === 'gpa') return false;
    }
    return true;
  });
}

function facets(items, profile = {}) {
  const f = { family: {}, city: {}, platform: {}, workMode: {}, umd: 0, verified: 0, who: { now: 0, first: 0, gpaUnder: 0 } };
  const me = meOf(profile);
  for (const j of items) {
    if (j.analysis.family) f.family[j.analysis.family] = (f.family[j.analysis.family] || 0) + 1;
    const remote = j.analysis.workMode === 'remote' || matchCities(j.location || '').includes('remote');
    if (remote) f.city.remote = (f.city.remote || 0) + 1;
    for (const c of CITIES) if (c.id !== 'remote' && locationMatchesCities(j.location || '', [c.id], { lat: j.lat, lng: j.lng })) f.city[c.id] = (f.city[c.id] || 0) + 1;
    for (const p of new Set(j.sources.filter(s => s.status === 'active').map(s => s.platform))) f.platform[p] = (f.platform[p] || 0) + 1;
    f.workMode[j.analysis.workMode] = (f.workMode[j.analysis.workMode] || 0) + 1;
    if (j.ties?.length) f.umd++;
    if (j.trust?.level === 'verified') f.verified++;
    const st = yearFit(j.analysis.who, me, { level: j.analysis.level }).status;
    if (['open', 'unknown', 'nome'].includes(st)) f.who.now++;
    if (st === 'gpa') f.who.gpaUnder++;
    if (j.analysis.who?.all || j.analysis.who?.years?.includes(1)) f.who.first++;
  }
  return f;
}

const strip = j => { const { _search, ...rest } = j; return rest; };

// ------------------------------------------------------------------ meta
api.get('/meta', wrap(async (req, res) => {
  const db = getDb();
  const runs = db.prepare(`SELECT r.* FROM source_runs r JOIN (SELECT source, MAX(id) id FROM source_runs GROUP BY source) m ON m.id = r.id ORDER BY r.kind, r.source`).all();
  const counts = db.prepare(`SELECT
      (SELECT COUNT(*) FROM jobs WHERE status = 'active' ${config.demo ? '' : 'AND demo = 0'}) AS activeJobs,
      (SELECT COUNT(*) FROM jobs WHERE status IN ('closed','expired')) AS closedJobs,
      (SELECT COUNT(*) FROM job_sources) AS listings,
      (SELECT COUNT(*) FROM events WHERE status = 'active' AND starts_at > ? ${config.demo ? '' : 'AND demo = 0'}) AS upcomingEvents,
      (SELECT MAX(finished_at) FROM source_runs WHERE kind = 'jobs' AND ok = 1) AS jobsUpdatedAt,
      (SELECT MAX(finished_at) FROM source_runs WHERE kind = 'events' AND ok = 1) AS eventsUpdatedAt,
      (SELECT MAX(last_verified_at) FROM jobs) AS verifiedAt`).get(nowIso());
  const items = loadJobs();
  res.json({
    demo: config.demo,
    counts: { ...counts, verifiedJobs: items.filter(j => j.trust?.level === 'verified').length, umdTiedJobs: items.filter(j => j.ties?.length).length },
    sources: runs.map(r => ({ source: r.source, kind: r.kind, ok: !!r.ok, at: r.finished_at || r.started_at, fetched: r.fetched, created: r.created, merged: r.merged, closed: r.closed, error: r.ok ? null : r.error })),
    missingKeys: disabledKeyedSources(),
    notify: providerStatus(),
    ai: llmAvailable(),
    liveSearch: jsearch.enabled(),
  });
}));

// ------------------------------------------------------------------ jobs
api.get('/jobs', wrap(async (req, res) => {
  const q = req.query;
  const profile = profileFromQuery(q);
  const all = loadJobs();
  const filtered = filterJobs(all, q, profile);
  const hasProfile = profile.majorId || profile.skills.length || profile.families.length || profile.cities.length || profile.grad || profile.stage;
  let ranked = filtered.map(j => ({ job: j, fit: scoreJob(j, profile, profile.skills) }));
  const sort = q.sort || (hasProfile ? 'match' : 'newest');
  const t = j => new Date(j.postedAt || j.firstSeenAt).getTime();
  if (sort === 'match') ranked.sort((a, b) => b.fit.score - a.fit.score || t(b.job) - t(a.job));
  else if (sort === 'salary') ranked.sort((a, b) => (b.job.analysis.salary?.annualMax || 0) - (a.job.analysis.salary?.annualMax || 0));
  else if (sort === 'deadline') ranked.sort((a, b) => (a.job.analysis.deadline || '9999').localeCompare(b.job.analysis.deadline || '9999'));
  else ranked.sort((a, b) => t(b.job) - t(a.job));
  const pageSize = Math.min(50, Math.max(5, parseInt(q.pageSize || '20', 10)));
  const page = Math.max(1, parseInt(q.page || '1', 10));
  res.json({
    total: ranked.length,
    page, pageSize, sort,
    items: ranked.slice((page - 1) * pageSize, page * pageSize).map(({ job, fit }) => ({ job: strip(job), fit })),
    facets: facets(filtered, profile),
    totalActive: all.length,
  });
}));

api.get('/jobs/:id', wrap(async (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Job not found.' });
  const job = jobFromDb(row, { full: true });
  const profile = profileFromQuery(req.query);
  const fit = scoreJob(job, profile, profile.skills);
  const similar = loadJobs().filter(j => j.id !== job.id && j.analysis.family === job.analysis.family)
    .map(j => ({ j, s: scoreJob(j, profile, profile.skills).score + (matchCities(j.location).some(c => matchCities(job.location).includes(c)) ? 10 : 0) }))
    .sort((a, b) => b.s - a.s).slice(0, 4).map(x => strip(x.j));
  res.json({ job, fit, similar });
}));

/** Analyze a pasted posting without saving it (Handshake/LinkedIn jobs a student found themselves). */
api.post('/jobs/analyze', rateLimit('analyze', 30, 600_000), wrap(async (req, res) => {
  const { text, title = '', company = '', location = '' } = req.body || {};
  if (!text || String(text).length < 80) throw new UserError('Paste the full job description (at least a few sentences).');
  const plain = /<\/?[a-z][\s\S]*>/i.test(text) ? htmlToText(text) : String(text);
  const job = { title: clampStr(title, 200) || 'Pasted job', company: clampStr(company, 200), location: clampStr(location, 200), description: plain.slice(0, 60000) };
  const analysis = analyzeJob(job);
  res.json({ job: { ...job, id: null, analysis, ties: detectUmdTies(job), sources: [], trust: null } });
}));

/** Import a job by link. Saved publicly only if the page exposes structured JobPosting data. */
api.post('/jobs/import', rateLimit('import', 10, 600_000), wrap(async (req, res) => {
  const url = clampStr(req.body?.url, 2000).trim();
  if (!/^https?:\/\//i.test(url)) throw new UserError('Paste a full link starting with https://');
  let raw;
  try { raw = await importFromUrl(url); }
  catch (e) { throw new UserError(e.message || 'Could not read that link.', e.code === 'gone' ? 410 : 422); }
  const db = getDb();
  const idx = new DedupeIndex();
  for (const r of db.prepare(`SELECT id, fingerprint, company_norm, title_norm, location, simhash, length(description) description_len FROM jobs`).all()) idx.add({ ...r, urls: new Set() });
  const outcome = processRaw(raw, idx, { force: true });
  const src = db.prepare('SELECT job_id FROM job_sources WHERE source = ? AND source_job_id = ?').get(raw.source, String(raw.sourceJobId));
  if (src) {
    const row = db.prepare('SELECT * FROM jobs WHERE id = ?').get(src.job_id);
    const trust = await computeTrust(row, db.prepare('SELECT * FROM job_sources WHERE job_id = ?').all(src.job_id));
    db.prepare('UPDATE jobs SET trust_json = ? WHERE id = ?').run(JSON.stringify(trust), src.job_id);
    invalidateJobsCache();
    return res.json({ id: src.job_id, outcome, duplicate: outcome !== 'created' });
  }
  throw new UserError('Could not save that job.');
}));

/** On-demand search of LinkedIn/Indeed/Glassdoor/etc. via JSearch (if configured). Cached 6h per query. */
const liveCache = new Map();
api.post('/jobs/live-search', rateLimit('live', 6, 3600_000), wrap(async (req, res) => {
  if (!jsearch.enabled()) throw new UserError('Live multi-platform search is not configured on this server.', 503);
  const query = clampStr(req.body?.query, 120).trim();
  const where = clampStr(req.body?.where, 80).trim();
  if (query.length < 3) throw new UserError('Enter a role to search for.');
  const key = `${query}|${where}`.toLowerCase();
  const hit = liveCache.get(key);
  if (hit && Date.now() - hit.t < 6 * 3600_000) return res.json(hit.data);
  const raws = await jsearch.fetchJobs({ query: `entry level ${query}${where ? ' in ' + where : ''}`, pages: 1, datePosted: 'month' });
  const db = getDb();
  const idx = new DedupeIndex();
  for (const r of db.prepare(`SELECT id, fingerprint, company_norm, title_norm, location, simhash, length(description) description_len FROM jobs`).all()) idx.add({ ...r, urls: new Set() });
  let added = 0, merged = 0;
  for (const raw of raws) { const o = processRaw(raw, idx); if (o === 'created') added++; else if (!o.startsWith('skipped')) merged++; }
  invalidateJobsCache();
  const data = { found: raws.length, added, merged };
  liveCache.set(key, { t: Date.now(), data });
  res.json(data);
}));

api.get('/jobs/:id/ics', wrap(async (req, res) => {
  const row = getDb().prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
  const a = parseJson(row?.analysis_json, {});
  if (!row || !a.deadline) return res.status(404).send('No deadline for this job.');
  const startsAt = easternIso(a.deadline, '09:00');
  const ics = buildIcs([{ uid: `${row.id}-deadline@terplaunch`, title: `Apply: ${row.title} — ${row.company}`, startsAt, endsAt: new Date(new Date(startsAt).getTime() + 30 * 60000).toISOString(), description: `Application deadline. Apply here: ${row.apply_url}`, url: `${config.publicUrl}/classic.html#/job/${row.id}`, alarms: [4320, 1440] }]);
  res.type('text/calendar').set('Content-Disposition', `attachment; filename="deadline-${row.id}.ics"`).send(ics);
}));

// Demand for skills among jobs matching a profile (used for resume keyword gaps, computed client-side).
// ---- UMD courses (Schedule of Classes; imported by `npm run data:courses`) ----
const termParam = t => (/^\d{6}$/.test(String(t || '')) ? String(t) : latestTerm());

// UMD's official dates (registrar) between two days, for This week (P10).
api.get('/dates', wrap(async (req, res) => {
  const day = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null);
  const from = day(req.query.from) || new Date().toISOString().slice(0, 10);
  const to = day(req.query.to) || new Date(Date.parse(from) + 21 * 86400000).toISOString().slice(0, 10);
  if (to < from || Date.parse(to) - Date.parse(from) > 200 * 86400000) return res.status(400).json({ error: 'Pick a range of up to 200 days.' });
  res.json(datesBetween(from, to));
}));

// L3 offer comparison: typical rent (Census) by county or metro area, searched as you type.
api.get('/rent', rateLimit('rent', 600, 600_000), wrap(async (req, res) => {
  if (req.query.id) { const p = rentPlace(String(req.query.id)); return p ? res.json({ place: p, about: rentAbout() }) : res.status(404).json({ error: 'That place isn’t in the Census rent table.' }); }
  res.json({ ...searchRent(String(req.query.q || '').slice(0, 80), parseInt(req.query.limit, 10) || 8), about: rentAbout() });
}));

api.get('/courses/meta', wrap(async (req, res) => {
  const db = getDb();
  const term = termParam(req.query.term);
  const depts = term ? db.prepare('SELECT d.code, d.name, COUNT(*) AS courses FROM courses c JOIN course_depts d ON d.code = c.dept WHERE c.term = ? GROUP BY d.code ORDER BY d.code').all(term) : [];
  const genEd = term ? db.prepare(`SELECT json_extract(g.value, '$[0]') AS code, json_extract(g.value, '$[1]') AS name, COUNT(*) AS courses FROM courses c, json_each(c.gen_ed_json) g WHERE c.term = ? GROUP BY code ORDER BY code`).all(term) : [];
  res.json({ terms: courseTerms(), term, depts, genEd, source: 'https://app.testudo.umd.edu/soc/' });
}));

api.get('/courses', rateLimit('courses', 240, 600_000), wrap(async (req, res) => {
  const { q = '', dept = '', gened = '', level = 0, open = '', grad = '', limit = 30, offset = 0 } = req.query;
  const yes = v => v === '1' || v === 'true';
  res.json(searchCourses({ q: String(q), term: termParam(req.query.term), dept: String(dept), genEd: String(gened), level: +level || 0, open: yes(open), grad: yes(grad), limit: +limit, offset: +offset }));
}));

// Course finder (P4): classes that teach a skill or topic. Every match is in the course's own words.
api.get('/courses/finder', rateLimit('finder', 240, 600_000), wrap(async (req, res) => {
  const q = req.query;
  const skills = String(q.skills || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 12);
  const year = q.year === '' || q.year == null ? null : parseInt(q.year, 10);
  res.json(findCourses({ term: termParam(q.term), skills, q: String(q.q || ''), open: q.open === '1', anyone: q.anyone === '1', maxLevel: [199, 299, 399, 499].includes(+q.max) ? +q.max : 499, per: q.per === '0' ? 0 : 6, more: String(q.more || '').slice(0, 80), year: Number.isInteger(year) ? year : null }));
}));

api.get('/courses/:id', wrap(async (req, res) => {
  const id = String(req.params.id).toUpperCase();
  if (!/^[A-Z]{4}\d{3}[A-Z]?$/.test(id)) return res.status(400).json({ error: 'That isn’t a UMD course code (like CMSC131).' });
  const c = getCourse(id, termParam(req.query.term));
  if (!c) return res.status(404).json({ error: `${id} isn’t offered in this term’s schedule.` });
  // PlanetTerp (unofficial): the course's average GPA and each instructor's average rating.
  c.planetTerp = { avgGpa: courseGpa(id), url: courseUrl(id), updated: lastPlanetTerpRun()?.at || null };
  for (const s of c.sections) s.instructorInfo = s.instructors.map(n => professor(n) || { name: n, rating: null, url: null });
  res.json(c);
}));

// Grade breakdown from PlanetTerp, fetched the first time anyone asks and kept 30 days.
api.get('/courses/:id/grades', rateLimit('grades', 60, 600_000), wrap(async (req, res) => {
  const id = String(req.params.id).toUpperCase();
  if (!/^[A-Z]{4}\d{3}[A-Z]?$/.test(id)) return res.status(400).json({ error: 'That isn’t a UMD course code (like CMSC131).' });
  // Only ask PlanetTerp about real courses (in Testudo's schedule or PlanetTerp's own list).
  const db = getDb();
  const known = db.prepare('SELECT 1 FROM courses WHERE id = ? UNION SELECT 1 FROM pt_courses WHERE id = ?').get(id, id);
  if (!known) return res.status(404).json({ error: `${id} isn’t a course we know.` });
  try {
    res.json({ course: id, source: 'PlanetTerp (student-run, unofficial)', url: courseUrl(id), grades: await courseGrades(id) });
  } catch {
    res.status(502).json({ error: 'PlanetTerp didn’t answer. Try again in a minute.' });
  }
}));

// ---- Semester schedule builder: Testudo sections + PlanetTerp + registrar dates ----
const courseIds = v => [...new Set(String(v || '').toUpperCase().split(/[\s,]+/).filter(x => /^[A-Z]{4}\d{3}[A-Z]?$/.test(x)))];

/** Per-professor GPA in each course (PlanetTerp), waiting at most a few seconds for ones not cached yet. */
async function gradesFor(ids, ms = 4000) {
  const out = {};
  const work = Promise.allSettled(ids.map(async id => { out[id] = await courseGrades(id); }));
  await Promise.race([work, new Promise(r => setTimeout(r, ms).unref())]);
  return out;
}
// Outside ratings come from PlanetTerp only. TerpLaunch's own reviews (server/reviews.js) add a count and
// average per professor in this class.
const withPeople = (id, sections, grades, stats = null) => sections.map(s => ({
  ...s,
  people: s.instructors.filter(n => !/^instructor:?\s*tba$/i.test(n) && n !== 'TBA').map(n => {
    const pt = professor(n);
    const g = grades?.professors?.find(p => p.name === n);
    const r = stats?.professors?.[n];
    return { name: n, rating: pt?.rating ?? null, planetTerp: pt?.url || null, gpa: g?.gpa ?? null, gpaStudents: g?.students ?? null, reviews: r ? { count: r.count, rating: r.rating } : null };
  }),
}));

// The College Park Scholars programs a semester has classes for (kept 10 minutes; classes change rarely).
const scholarsCache = new Map();
function scholarsFor(term) {
  const hit = scholarsCache.get(term);
  if (hit && Date.now() - hit.t < 600_000) return hit.list;
  const list = scholarsPrograms(courseRows(term, 499));
  scholarsCache.set(term, { t: Date.now(), list });
  return list;
}
api.get('/schedule/meta', wrap(async (req, res) => {
  const terms = courseTerms().map(t => {
    const d = termDates(t.term);
    return { ...t, dates: d && { firstDay: d.firstDay, lastDay: d.lastDay, finals: d.finals, noClasses: d.noClasses, label: d.label, fetchedAt: d.fetchedAt,
      deadlines: d.events.filter(e => /drop|withdraw|add|schedule adjustment|registration/i.test(e.name)).map(({ name, from, to }) => ({ name, from, to })) } };
  });
  const scholars = Object.fromEntries(terms.map(t => [t.term, scholarsFor(t.term)]));
  res.json({ terms, term: termParam(req.query.term), liveMinutes: LIVE_MINUTES, scholars, sources: { testudo: `${SOC}/`, planetTerp: 'https://planetterp.com', dates: DATES_PAGE } });
}));

api.get('/schedule/courses', rateLimit('schedule', 240, 600_000), wrap(async (req, res) => {
  const term = termParam(req.query.term);
  const ids = courseIds(req.query.ids).slice(0, 12);
  if (!ids.length) return res.status(400).json({ error: 'Add a course code like CMSC131.' });
  // Don't hold the class up for PlanetTerp: wait briefly, and the page's seat check fills grades in after.
  const grades = await gradesFor(ids, 900);
  const stats = reviewStats(ids);
  const courses = [], missing = [];
  for (const id of ids) {
    const c = term && getCourse(id, term);
    if (!c) { missing.push(id); continue; }
    courses.push({
      id: c.id, title: c.title, credits: c.credits, genEd: c.genEd, reqs: c.reqs, testudo: c.testudo,
      description: c.description || '', grading: c.grading, avgGpa: courseGpa(id), planetTerp: courseUrl(id), gradesFrom: grades[id] ? { from: grades[id].from, to: grades[id].to } : null,
      reviews: { count: stats[id].count, rating: stats[id].rating, difficulty: stats[id].difficulty },
      sections: withPeople(id, c.sections, grades[id], stats[id]),
    });
  }
  const t = courseTerms().find(x => x.term === term);
  res.json({ term, label: t?.label || null, seatsAt: t?.seatsAt || null, courses, missing });
}));

// Classes the schedule maker could add ("Fill my semester"), best first, with their sections.
// ?term&genEd=DSHS,DSHU&interests=music,design&maxLevel=200&skipReqs=1&open=1&exclude=CMSC131,MATH140
api.get('/schedule/candidates', rateLimit('schedule-fill', 60, 600_000), wrap(async (req, res) => {
  const term = termParam(req.query.term);
  if (!term || !courseTerms().some(t => t.term === term)) return res.status(400).json({ error: 'We don’t have that semester.' });
  const need = list(req.query.genEd).map(g => g.toUpperCase()).filter(g => GEN_ED_TITLES[g]).slice(0, 13);
  const interests = list(req.query.interests).slice(0, 8).map(s => clampStr(s, 40));
  const maxLevel = [100, 200, 300, 400].includes(+req.query.maxLevel) ? +req.query.maxLevel : 499;
  const exclude = courseIds(req.query.exclude).slice(0, 12);
  const rows = courseRows(term, maxLevel).map(c => ({ ...c, avgGpa: courseGpa(c.id) }));
  const programs = list(req.query.programs).filter(p => PROGRAM_BY_ID[p]).slice(0, 10);
  const scholars = /^CP[A-Z]{2}$/.test(String(req.query.scholars || '')) ? String(req.query.scholars) : null;
  const ranked = rankCandidates(rows, { need, interests, exclude, maxLevel, skipReqs: req.query.skipReqs !== '0', openOnly: req.query.open !== '0', limit: 40, programs, scholars });
  const courses = ranked.map(r => {
    const c = getCourse(r.id, term);
    return { id: c.id, title: c.title, credits: c.credits, genEd: c.genEd, reqs: c.reqs, testudo: c.testudo, description: c.description || '', grading: c.grading, avgGpa: courseGpa(c.id), planetTerp: courseUrl(c.id),
      covers: r.covers, interests: r.interests, sections: withPeople(c.id, c.sections, null) };
  });
  res.json({ term, courses });
}));

// Live seats: the schedule page asks for its classes every few minutes and after you add one (cached LIVE_MINUTES per course).
api.post('/schedule/live', rateLimit('schedule-live', 60, 600_000), wrap(async (req, res) => {
  const term = termParam(req.body?.term);
  const ids = courseIds((req.body?.ids || []).join?.(',') ?? req.body?.ids).slice(0, 12);
  if (!term || !courseTerms().some(t => t.term === term)) return res.status(400).json({ error: 'We don’t have that semester.' });
  if (!ids.length) return res.status(400).json({ error: 'No courses to check.' });
  let live;
  try { live = await liveSections(term, ids); }
  catch { return res.status(502).json({ error: 'Testudo didn’t answer. The seat counts shown are from our last check.' }); }
  const grades = await gradesFor(Object.keys(live), 1500);
  const stats = reviewStats(Object.keys(live));
  res.json({ term, courses: Object.fromEntries(Object.entries(live).map(([id, x]) => [id, { at: x.at, sections: withPeople(id, x.sections, grades[id], stats[id]) }])) });
}));

// ---- Careers (O*NET 31.0 + UMD graduate earnings; built by `npm run data:careers`) ----
api.get('/careers/meta', wrap(async (req, res) => res.json(careersAbout())));
// Fields -> subfields -> majors and careers (shared/data/fields.js; a draft until reviewed).
api.get('/fields', wrap(async (req, res) => res.json(fieldsMap())));
api.get('/fields/:id', wrap(async (req, res) => {
  const f = getField(String(req.params.id).slice(0, 60));
  if (!f) return res.status(404).json({ error: 'No such field.' });
  res.json(f);
}));

api.get('/careers', rateLimit('careers', 240, 600_000), wrap(async (req, res) => {
  const { q = '', zone, limit, offset } = req.query;
  if (zone && !/^[1-5]$/.test(String(zone))) return res.status(400).json({ error: 'zone is 1 to 5.' });
  const text = String(q).slice(0, 100);
  // O*NET's own search, when there's a key (never waits more than a few seconds; null → ours alone).
  const onet = await onetKeywordSearch(onetKeyword(text));
  res.json(searchCareers({ q: text, zone, limit, offset, onet }));
}));

// Ask-a-Terp (S2), free version: answers only from the site's own data, each with its source.
api.get('/ask', rateLimit('ask', 240, 600_000), wrap(async (req, res) => res.json(askAnswer(String(req.query.q || '').slice(0, ASK_MAX)))));

// Dream job from a real listing (P1): the careers a job title is, closest first.
api.get('/careers/for-title', wrap(async (req, res) => {
  const title = String(req.query.title || '').trim().slice(0, 160);
  if (title.length < 2) return res.status(400).json({ error: 'Give a job title.' });
  res.json({ title, ...careersForTitle(title) });
}));

// Jobs on our board near campus whose titles match a career (E2). Only real listings; none are made up.
const NEAR_MILES = 50;
api.get('/careers/:code/hiring', wrap(async (req, res) => {
  const code = String(req.params.code);
  if (!/^\d{2}-\d{4}\.\d{2}$/.test(code)) return res.status(400).json({ error: 'That isn’t a job code (like 15-1252.00).' });
  const c = getCareer(code);
  if (!c) return res.status(404).json({ error: 'No job with that code.' });
  const phrases = careerPhrases(c);
  const near = loadJobs().filter(j => {
    if (!titleMatches(j.title, phrases)) return false;
    const mi = milesFromCampus(j);
    return mi != null && mi <= NEAR_MILES;
  });
  const by = new Map();
  for (const j of near) by.set(j.company, (by.get(j.company) || 0) + 1);
  // The jobs-board search to suggest: the phrase that matched the most of these jobs.
  const hits = phrases.map(p => [p, near.filter(j => titleMatches(j.title, [p])).length]).sort((a, b) => b[1] - a[1]);
  const t = j => new Date(j.postedAt || j.firstSeenAt).getTime();
  res.json({
    code, miles: NEAR_MILES, total: near.length, phrases, search: hits[0]?.[1] ? hits[0][0] : (phrases[0] || c.title),
    employers: [...by].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10)
      .map(([name, count]) => ({ name, count, tie: findUmdEmployer(name)?.basis || null })),
    jobs: near.sort((a, b) => t(b) - t(a)).slice(0, 6).map(j => ({ id: j.id, title: j.title, company: j.company, location: j.location, demo: j.demo })),
  });
}));

// What a career asks for (P2 readiness): skills from real listings on our board whose titles match it
// (any location, any level), plus O*NET's in-demand tools for it. Only real listings and O*NET; no guesses.
api.get('/careers/:code/skills', wrap(async (req, res) => {
  const code = String(req.params.code);
  if (!/^\d{2}-\d{4}\.\d{2}$/.test(code)) return res.status(400).json({ error: 'That isn’t a job code (like 15-1252.00).' });
  const c = getCareer(code);
  if (!c) return res.status(404).json({ error: 'No job with that code.' });
  const phrases = careerPhrases(c);
  const jobs = loadJobs().filter(j => titleMatches(j.title, phrases));
  const by = new Map();
  const get = name => { if (!by.has(name)) by.set(name, { name, category: categoryOf(name), listings: 0, required: 0, onet: false }); return by.get(name); };
  for (const j of jobs) {
    const req = new Set(j.analysis.skills?.required || []), pref = new Set(j.analysis.skills?.preferred || []);
    for (const n of new Set([...req, ...pref])) { const x = get(n); x.listings++; if (req.has(n)) x.required++; }
  }
  // O*NET's tools, in our skill names. A tool counts once, as its first match ("Microsoft Excel" → Excel).
  for (const t of c.hotTechnology || []) { const first = extractSkills(t, { includeSoft: false })[0]; if (first) get(first.name).onet = true; }
  res.json({
    code, title: c.title, listings: jobs.length, phrases,
    skills: [...by.values()].filter(x => x.category !== 'soft' || x.listings),
    onet: { skills: c.skills || [], knowledge: c.knowledge || [], url: c.onetUrl },
  });
}));

// ---- Round 5 (Plan it extras): all from O*NET and real listings on our board ----
const CODE_RE = /^\d{2}-\d{4}\.\d{2}$/;
function careerOr404(req, res) {
  const code = String(req.params.code);
  if (!CODE_RE.test(code)) { res.status(400).json({ error: 'That isn’t a job code (like 15-1252.00).' }); return null; }
  const c = getCareer(code);
  if (!c) { res.status(404).json({ error: 'No job with that code.' }); return null; }
  return c;
}
/** Listings on our board (any place, any level) whose titles are this career. */
const jobsForCareer = c => { const phrases = careerPhrases(c); return loadJobs().filter(j => titleMatches(j.title, phrases)); };
/** The role family most of a career's listings are in, or the one asked for. */
function familyFor(jobs, asked) {
  if (asked && ROLE_FAMILIES[asked]) return asked;
  const n = new Map();
  for (const j of jobs) if (j.analysis.family) n.set(j.analysis.family, (n.get(j.analysis.family) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
const campusDay = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now);

// P8: O*NET's related jobs, and jobs that use the same tools and skills, with how many listings we have for each.
api.get('/careers/:code/plan-b', wrap(async (req, res) => {
  const c = careerOr404(req, res);
  if (!c) return;
  const r = planBFor(c.code);
  const count = x => ({ ...x, listings: jobsForCareer(getCareer(x.code)).length });
  res.json({ ...r, related: r.related.map(count), similar: r.similar.map(count), listings: jobsForCareer(c).length });
}));

// P6: internships open to each class year, then entry-level jobs, from listings whose titles are this career.
// When fewer than 3 internships match, the same rungs for its whole field (role family), labeled as such.
api.get('/careers/:code/ladder', wrap(async (req, res) => {
  const c = careerOr404(req, res);
  if (!c) return;
  const jobs = jobsForCareer(c);
  const own = ladder(jobs);
  const fam = familyFor(jobs, String(req.query.family || ''));
  let field = null;
  if (own.internships < 3 && fam) {
    const ids = new Set(jobs.map(j => j.id));
    const famJobs = loadJobs().filter(j => j.analysis.family === fam && !ids.has(j.id));
    field = { id: fam, label: ROLE_FAMILIES[fam].label, listings: famJobs.length, ...ladder(famJobs) };
  }
  res.json({ code: c.code, title: c.title, listings: jobs.length, ...own, field, education: c.education || null, jobZone: c.jobZone });
}));

// P9: the job's tasks (O*NET), the skills its listings ask for, and the employers near campus asking for them.
api.get('/careers/:code/projects', wrap(async (req, res) => {
  const c = careerOr404(req, res);
  if (!c) return;
  const jobs = jobsForCareer(c);
  const near = jobs.filter(j => { const mi = milesFromCampus(j); return mi != null && mi <= NEAR_MILES; });
  const pool = near.length >= 3 ? near : jobs;
  const by = new Map();
  for (const j of pool) { if (!by.has(j.company)) by.set(j.company, []); by.get(j.company).push(j); }
  const employers = [...by].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).slice(0, 8)
    .map(([name, list]) => ({ name, count: list.length, skills: topSkills(list, 6).map(s => s.name), tie: findUmdEmployer(name)?.basis || null }));
  res.json({ code: c.code, title: c.title, tasks: c.tasks || [], tools: c.hotTechnology || [], listings: pool.length, near: pool === near, miles: NEAR_MILES, skills: topSkills(pool, 10), employers, onetUrl: c.onetUrl });
}));

// P5: deadlines still ahead, when jobs start, and clearance needs, for a career and/or role families.
api.get('/recruiting', wrap(async (req, res) => {
  const code = String(req.query.code || '');
  const fams = list(req.query.families).filter(f => ROLE_FAMILIES[f]).slice(0, 6);
  const c = CODE_RE.test(code) ? getCareer(code) : null;
  if (!c && !fams.length) return res.status(400).json({ error: 'Pick a dream job or a kind of job first.' });
  const ids = new Set();
  const pool = [];
  const add = j => { if (!ids.has(j.id)) { ids.add(j.id); pool.push(j); } };
  if (c) jobsForCareer(c).forEach(add);
  if (fams.length) loadJobs().filter(j => fams.includes(j.analysis.family)).forEach(add);
  res.json({ code: c?.code || null, title: c?.title || null, families: fams.map(f => ({ id: f, label: ROLE_FAMILIES[f].label })), today: campusDay(), ...recruitingFacts(pool, campusDay()) });
}));

api.get('/careers/:code', wrap(async (req, res) => {
  const code = String(req.params.code);
  if (!/^\d{2}-\d{4}\.\d{2}$/.test(code)) return res.status(400).json({ error: 'That isn’t a job code (like 15-1252.00).' });
  const c = getCareer(code);
  if (!c) return res.status(404).json({ error: 'No job with that code.' });
  res.json(c);
}));

api.get('/majors/facts', wrap(async (req, res) => res.json(majorFacts())));
// Compare 2 or 3 majors side by side (E4): /api/majors/compare?ids=computer-science,information-science
api.get('/majors/compare', wrap(async (req, res) => {
  const ids = String(req.query.ids || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 3);
  const c = compareMajors(ids);
  if (!c) return res.status(400).json({ error: 'Pick two or three UMD majors to compare.' });
  res.json(c);
}));
// Route map (S1): majors as lines, careers as stations. /api/route-map?majors=computer-science,mathematics
api.get('/route-map', wrap(async (req, res) => {
  const ids = String(req.query.majors || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 3);
  if (!ids.length) return res.status(400).json({ error: 'Pick at least one UMD major.' });
  const r = routeMapData(ids);
  if (!r.lines.length) return res.status(404).json({ error: 'We don’t have careers for those majors.' });
  res.json(r);
}));
api.get('/majors/:id/careers', wrap(async (req, res) => {
  const m = careersForMajor(String(req.params.id).slice(0, 120));
  if (!m) return res.status(404).json({ error: 'No UMD major with that name.' });
  res.json(m);
}));

// ---- Four-year plans (degree requirements copied from each department; P3) ----
const COURSE_CODE = /^[A-Z]{4}\d{3}[A-Z]?$/;
const SLOT = /^[A-Za-z0-9@#~:|+/*-]{1,60}$/;
const programParam = (id, option) => {
  const program = REQUIREMENTS[String(id || '')];
  if (!program) throw new UserError(`We don't have the requirements for that major yet (${Object.keys(REQUIREMENTS).length} majors so far).`, 404);
  if (option && !(program.options || []).some(o => o.id === option)) throw new UserError('That degree option isn’t one this major offers.', 400);
  return program;
};
/** AP/IB/transfer credit: ['MATH140', { code: 'PSYC100', credits: 3 }]. */
const priorParam = v => (Array.isArray(v) ? v : []).slice(0, 40).map(p => {
  const code = String(typeof p === 'string' ? p : p?.code || '').toUpperCase().replace(/\s/g, '');
  if (!COURSE_CODE.test(code)) throw new UserError(`${clampStr(code, 20) || 'A credit'} isn’t a UMD course code (like MATH140).`, 400);
  const credits = typeof p === 'object' && p.credits != null ? Math.max(0, Math.min(12, parseInt(p.credits, 10) || 0)) : null;
  return credits == null ? code : { code, credits };
});

api.get('/requirements', wrap(async (req, res) => {
  res.json({
    read: REQUIREMENTS_READ,
    majors: Object.values(REQUIREMENTS).map(p => ({ id: p.id, name: p.name, degree: p.degree, college: p.college, collegeName: COLLEGES[p.college]?.short || 'Other programs', effective: p.effective, read: p.read || REQUIREMENTS_READ, options: p.options || [], sources: p.sources })),
    // Every other UMD major: listed so students can find theirs, with the department's own plans until we copy its rules.
    others: MAJORS.filter(m => !REQUIREMENTS[m.id]).map(m => {
      const college = m.colleges?.[0] || '';
      return { id: m.id, name: m.name, college, collegeName: COLLEGES[college]?.short || 'Other programs', plans: FOUR_YEAR_PLANS[m.id] || [], copied: (PLAN_FILES[m.id] || []).length, collegePage: COLLEGE_PLAN_PAGES[college] || null, programUrl: m.url || null, notice: REQUIREMENT_NOTICES[m.id] || null };
    }),
  });
}));

api.get('/requirements/:id', wrap(async (req, res) => res.json(programParam(req.params.id))));

// The department's own 4-year plans, copied semester by semester from their files (scripts/data/plan-files.js).
api.get('/plan-files/:id', wrap(async (req, res) => {
  const id = String(req.params.id || '');
  const plans = Object.hasOwn(PLAN_FILES, id) ? PLAN_FILES[id] : null;
  if (!plans) throw new UserError('We haven’t copied that major’s plan file yet.', 404);
  res.json({ read: PLAN_FILES_READ, plans });
}));

api.post('/plans/build', rateLimit('plans', 60, 600_000), wrap(async (req, res) => {
  const b = req.body || {};
  const program = programParam(b.major, b.option);
  const interests = list(b.interests).slice(0, 8).map(s => clampStr(s, 60));
  let career = null;
  if (b.career) {
    if (!/^\d{2}-\d{4}\.\d{2}$/.test(String(b.career))) throw new UserError('That isn’t a job code (like 15-1252.00).', 400);
    career = getCareer(String(b.career));
  }
  const swaps = {};
  for (const [k, v] of Object.entries(b.swaps || {}).slice(0, 60)) {
    const code = String(v).toUpperCase();
    if (/^\d{1,2}:\d{1,2}$/.test(k) && code.split('+').every(c => COURSE_CODE.test(c))) swaps[k] = code;
  }
  const catalog = planCatalog();
  const plan = buildPlan({ program, option: b.option || undefined, catalog, interests, career, prior: priorParam(b.prior), priorCredits: Math.max(0, Math.min(90, parseInt(b.priorCredits, 10) || 0)), swaps });
  res.json({ ...plan, major: { id: program.id, name: program.name, degree: program.degree, sources: program.sources }, career: career && { code: career.code, title: career.title }, interests, catalog: { source: catalog.source, terms: catalog.terms } });
}));

// Check a plan the student edited by hand: { major, option?, plan: { terms: [{ label, items: [slot] }], prior } }.
api.post('/plans/check', rateLimit('plans-check', 240, 600_000), wrap(async (req, res) => {
  const b = req.body || {};
  const program = programParam(b.major, b.option);
  const terms = (Array.isArray(b.plan?.terms) ? b.plan.terms : []).slice(0, 16).map((t, i) => ({
    label: clampStr(t?.label || `Semester ${i + 1}`, 40),
    items: (Array.isArray(t?.items) ? t.items : []).slice(0, 12).map(s => String(s)).filter(s => SLOT.test(s)),
  }));
  if (!terms.length) throw new UserError('The plan has no semesters.', 400);
  const catalog = planCatalog();
  res.json(validatePlan(program, { terms, prior: priorParam(b.plan?.prior), priorCredits: Math.max(0, Math.min(90, parseInt(b.plan?.priorCredits, 10) || 0)) }, { facts: catalog.facts, option: b.option || undefined }));
}));

api.get('/skills/demand', wrap(async (req, res) => {
  const profile = profileFromQuery(req.query);
  const major = findMajor(profile.majorId);
  const fams = profile.families.length ? profile.families : major?.roleFamilies || [];
  let pool = loadJobs().filter(j => ['entry', 'early', 'unspecified'].includes(j.analysis.level));
  if (fams.length) pool = pool.filter(j => fams.includes(j.analysis.family));
  if (profile.cities.length) {
    const near = pool.filter(j => matchCities(j.location).some(c => profile.cities.includes(c)));
    if (near.length >= 15) pool = near;
  }
  res.json({ basedOn: pool.length, skills: demandedSkills(pool, { limit: 30 }) });
}));

// ------------------------------------------------------------------ resume (server-side option; the UI analyzes in the browser)
api.post('/resume/analyze', rateLimit('resume', 30, 600_000), wrap(async (req, res) => {
  const text = clampStr(req.body?.text, 100000);
  if (text.length < 200) throw new UserError('That resume looks too short to analyze.');
  const profile = req.body?.profile || {};
  const major = findMajor(profile.majorId);
  const fams = profile.families?.length ? profile.families : major?.roleFamilies || [];
  const pool = loadJobs().filter(j => !fams.length || fams.includes(j.analysis.family));
  const parsed = parseResume(text);
  const report = scoreResume(parsed, { targetSkills: demandedSkills(pool), profile: { ...profile, families: fams } });
  const skills = parsed.skills.map(s => s.name);
  const matches = pool.map(j => ({ job: strip(j), fit: scoreJob(j, profile, skills) })).sort((a, b) => b.fit.score - a.fit.score).slice(0, 20);
  const events = getDb().prepare(`SELECT * FROM events WHERE status = 'active' AND starts_at > ? ORDER BY starts_at LIMIT 400`).all(nowIso()).map(eventFromDb);
  res.json({ report, skills, matches, recommendations: recommend({ profile, missingSkills: report.keywords.missing.map(m => m.name), resumeReport: report, events }) });
}));

api.post('/resume/ai-review', rateLimit('ai', 5, 3600_000), wrap(async (req, res) => {
  if (!llmAvailable()) throw new UserError('AI review is not enabled on this server.', 503);
  const text = clampStr(req.body?.text, 40000);
  if (text.length < 200) throw new UserError('That resume looks too short to review.');
  const major = findMajor(req.body?.majorId);
  try {
    res.json(await aiResumeReview({ resumeText: text, major: major?.name, targetRoles: list(req.body?.targetRoles).slice(0, 6), topSkills: list(req.body?.topSkills).slice(0, 15) }));
  } catch (e) { throw new UserError(e.message || 'AI review failed.', 502); }
}));

// ------------------------------------------------------------------ events
api.get('/events', wrap(async (req, res) => {
  const db = getDb();
  const from = req.query.from ? new Date(req.query.from).toISOString() : new Date(Date.now() - 2 * 3600_000).toISOString();
  const to = req.query.to ? new Date(req.query.to).toISOString() : new Date(Date.now() + 75 * 86400000).toISOString();
  let rows = db.prepare(`SELECT * FROM events WHERE status = 'active' AND COALESCE(ends_at, starts_at) >= ? AND starts_at <= ? ${config.demo ? '' : 'AND demo = 0'} ORDER BY starts_at LIMIT 2000`).all(from, to).map(eventFromDb);
  const tags = list(req.query.tag);
  if (tags.length) rows = rows.filter(e => tags.some(t => e.tags.includes(t)));
  const qq = String(req.query.q || '').toLowerCase().trim();
  if (qq) rows = rows.filter(e => `${e.name} ${e.organization} ${e.description} ${e.location}`.toLowerCase().includes(qq));
  const tagCounts = {};
  for (const e of rows) for (const t of e.tags) tagCounts[t] = (tagCounts[t] || 0) + 1;
  res.json({ total: rows.length, items: rows.slice(0, parseInt(req.query.limit || '300', 10)).map(e => ({ ...e, description: (e.description || '').slice(0, 1200), googleCalendarUrl: googleCalendarUrl({ title: e.name, startsAt: e.startsAt, endsAt: e.endsAt, location: e.location, description: e.description, url: e.url }) })), tags: tagCounts });
}));

api.get('/events/:id/ics', wrap(async (req, res) => {
  const r = getDb().prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!r) return res.status(404).send('Event not found.');
  const alarms = list(req.query.alarms).map(Number).filter(n => n > 0 && n <= 20160);
  const ics = buildIcs([{ uid: `${r.id}@terplaunch`, title: r.name, startsAt: r.starts_at, endsAt: r.ends_at, location: r.location, description: `${r.organization ? 'Hosted by ' + r.organization + '\n\n' : ''}${(r.description || '').slice(0, 1500)}`, url: r.url, alarms: alarms.length ? alarms : [1440, 60] }]);
  res.type('text/calendar').set('Content-Disposition', `attachment; filename="event-${r.id}.ics"`).send(ics);
}));

api.post('/events/submit', rateLimit('submit', 5, 3600_000), wrap(async (req, res) => {
  const b = req.body || {};
  const e = {
    name: clampStr(b.name, 200).trim(), organization: clampStr(b.organization, 200).trim(), startsAt: b.startsAt, endsAt: b.endsAt || null,
    location: clampStr(b.location, 200), url: clampStr(b.url, 1000), description: clampStr(b.description, 4000), submitter: clampStr(b.submitterEmail, 200),
  };
  if (!e.name || !e.organization || !e.startsAt || isNaN(new Date(e.startsAt))) throw new UserError('Event name, organization, and start time are required.');
  if (new Date(e.startsAt).getTime() < Date.now()) throw new UserError('That start time is in the past.');
  if (e.url && !/^https?:\/\//i.test(e.url)) throw new UserError('The link must start with https://');
  getDb().prepare(`INSERT INTO submissions (kind, payload_json, submitter, created_at) VALUES ('event', ?, ?, ?)`).run(JSON.stringify(e), e.submitter || null, nowIso());
  res.json({ ok: true, message: 'Thanks! A moderator will review it (usually within a day) before it appears.' });
}));

// ------------------------------------------------------------------ report an issue (asked Dec 11)
// What's broken or wrong, from any page. Kept for the admin page; ISSUES_EMAIL, if set, also gets a copy.
// Only what the person typed, the page address and their screen size are kept; no account or IP.
const ISSUE_KINDS = { broken: 'Something’s broken', wrong: 'Wrong information', idea: 'An idea', other: 'Something else' };
api.post('/issues', rateLimit('issues', 5, 3600_000), wrap(async (req, res) => {
  const b = req.body || {};
  const kind = ISSUE_KINDS[b.kind] ? b.kind : 'other';
  const what = clampStr(b.what, 2000).trim();
  if (what.length < 5) throw new UserError('Tell us a little about what happened.');
  const page = typeof b.page === 'string' && /^\/[\w\-./?=&%#]*$/.test(b.page) ? b.page.slice(0, 200) : null;
  const email = clampStr(b.email, 200).trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new UserError('That email doesn’t look right. Leave it empty if you don’t need a reply.');
  const screen = /^\d{2,5}x\d{2,5}$/.test(String(b.screen || '')) ? String(b.screen) : null;
  const payload = { kind, what, page, screen };
  getDb().prepare(`INSERT INTO submissions (kind, payload_json, submitter, created_at) VALUES ('issue', ?, ?, ?)`).run(JSON.stringify(payload), email || null, nowIso());
  if (config.issuesEmail) {
    sendEmail({ to: config.issuesEmail, subject: `TerpLaunch issue: ${ISSUE_KINDS[kind]}`, text: `${what}\n\nPage: ${page || 'not given'}\nScreen: ${screen || 'not given'}\nReply to: ${email || 'no email given'}\n\nAll reports: /admin.html` })
      .catch(e => console.error('[issues] email failed:', e.message));
  }
  res.json({ ok: true, message: email ? 'Thanks! We got it, and we’ll write back if we need more.' : 'Thanks! We got it.' });
}));

// ------------------------------------------------------------------ reminders
api.post('/notify/start', rateLimit('notify', 6, 3600_000), wrap(async (req, res) => {
  const { channel, address, consent } = req.body || {};
  res.json(await startVerification({ channel, address, consent: consent === true }));
}));
api.post('/notify/confirm', rateLimit('confirm', 20, 3600_000), wrap(async (req, res) => {
  res.json(confirmVerification({ contactId: parseInt(req.body?.contactId, 10), code: req.body?.code }));
}));
api.get('/reminders', wrap(async (req, res) => res.json({ items: listReminders(req.get('x-contact-token')) })));
api.post('/reminders', rateLimit('rem', 60, 3600_000), wrap(async (req, res) => {
  const { kind, itemId, offsets, extra } = req.body || {};
  res.json(createReminders({ token: req.get('x-contact-token'), kind, itemId, offsets, extra }));
}));
api.delete('/reminders/:id', wrap(async (req, res) => res.json(cancelReminder(req.get('x-contact-token'), parseInt(req.params.id, 10)))));

// Seat alerts: a text or email when a seat opens in a full section ('' section = any section).
api.get('/seat-alerts', wrap(async (req, res) => res.json({ items: listSeatAlerts(req.get('x-contact-token')) })));
api.post('/seat-alerts', rateLimit('seat-alerts', 60, 3600_000), wrap(async (req, res) => {
  const b = req.body || {};
  const section = String(b.section || '');
  if (section && !/^[A-Z0-9]{1,6}$/i.test(section)) return res.status(400).json({ error: 'That section number doesn’t look right.' });
  const [course] = courseIds(String(b.course || ''));
  if (!course) return res.status(400).json({ error: 'Add a course code like CMSC131.' });
  res.json(createSeatAlert({ token: req.get('x-contact-token'), term: termParam(b.term), courseId: course, section: section.toUpperCase() }));
}));
api.delete('/seat-alerts', wrap(async (req, res) => {
  const b = req.body || {};
  const [course] = courseIds(String(b.course || ''));
  res.json(cancelSeatAlert(req.get('x-contact-token'), { id: parseInt(b.id, 10) || null, term: termParam(b.term), course, section: String(b.section || '').toUpperCase() }));
}));

// ------------------------------------------------------------------ admin
api.get('/admin/overview', requireAdmin, wrap(async (req, res) => {
  const db = getDb();
  res.json({
    runs: db.prepare('SELECT * FROM source_runs ORDER BY id DESC LIMIT 120').all(),
    status: db.prepare('SELECT status, COUNT(*) n FROM jobs GROUP BY status').all(),
    trust: loadJobs().reduce((m, j) => { const l = j.trust?.level || 'unchecked'; m[l] = (m[l] || 0) + 1; return m; }, {}),
    flagged: loadJobs().filter(j => j.trust?.level === 'flagged').slice(0, 50).map(strip),
    submissions: db.prepare(`SELECT * FROM submissions WHERE status = 'pending' AND kind = 'event' ORDER BY id DESC LIMIT 100`).all().map(s => ({ ...s, payload: parseJson(s.payload_json, {}) })),
    issues: db.prepare(`SELECT * FROM submissions WHERE status = 'pending' AND kind = 'issue' ORDER BY id DESC LIMIT 200`).all().map(s => ({ ...s, payload: parseJson(s.payload_json, {}) })),
    reminders: db.prepare(`SELECT status, COUNT(*) n FROM reminders GROUP BY status`).all(),
    outbox: db.prepare('SELECT id, channel, to_addr, subject, substr(body, 1, 300) body, provider, status, error, created_at FROM outbox ORDER BY id DESC LIMIT 30').all(),
    freshness: freshness(),
  });
}));

let running = null;
// Reviews: reported ones (hidden after a few reports) and the newest, with who wrote them.
api.get('/admin/reviews', requireAdmin, wrap(async (req, res) => res.json(moderationQueue())));
api.post('/admin/reviews/:id', requireAdmin, wrap(async (req, res) => {
  try { res.json(moderate(parseInt(req.params.id, 10), String(req.body?.action || ''), clampStr(req.body?.note, 200))); }
  catch (e) { if (e instanceof ReviewError) return res.status(e.status).json({ error: e.message }); throw e; }
}));

api.post('/admin/run', requireAdmin, wrap(async (req, res) => {
  if (running) return res.status(409).json({ error: `Already running: ${running}` });
  const what = req.body?.what;
  const logs = [];
  const log = m => { logs.push(m); console.log(m); };
  running = what;
  try {
    let result;
    if (what === 'jobs') result = await runJobIngest({ log, only: req.body?.only || null });
    else if (what === 'events') result = await runEventIngest({ log });
    else if (what === 'verify') result = await verifyJobs({ limit: 200, log });
    else if (what === 'enrich') result = await enrichPending({ log });
    else throw new UserError('Unknown job.');
    invalidateJobsCache();
    res.json({ result, logs });
  } finally { running = null; }
}));

api.post('/admin/submissions/:id', requireAdmin, wrap(async (req, res) => {
  const db = getDb();
  const s = db.prepare('SELECT * FROM submissions WHERE id = ?').get(req.params.id);
  if (!s || s.status !== 'pending') throw new UserError('Submission not found.', 404);
  const action = req.body?.action;
  if (s.kind === 'issue') { // reported issues are just marked done
    db.prepare('UPDATE submissions SET status = ?, reviewed_at = ?, note = ? WHERE id = ?').run('resolved', nowIso(), clampStr(req.body?.note, 500), s.id);
    return res.json({ ok: true });
  }
  if (action === 'approve') {
    const e = parseJson(s.payload_json, {});
    upsertEvent({ source: 'submitted', sourceId: String(s.id), name: e.name, organization: e.organization, description: e.description, location: e.location, startsAt: new Date(e.startsAt).toISOString(), endsAt: e.endsAt ? new Date(e.endsAt).toISOString() : null, url: e.url || null, imageUrl: null, categories: ['Submitted by organizer'], perks: [] });
  }
  db.prepare('UPDATE submissions SET status = ?, reviewed_at = ?, note = ? WHERE id = ?').run(action === 'approve' ? 'approved' : 'rejected', nowIso(), clampStr(req.body?.note, 500), s.id);
  res.json({ ok: true });
}));

api.post('/admin/jobs/:id', requireAdmin, wrap(async (req, res) => {
  const db = getDb();
  const { status, note, enrich } = req.body || {};
  if (enrich) { await enrichJob(req.params.id); invalidateJobsCache(); return res.json({ ok: true }); }
  if (!['active', 'closed', 'flagged'].includes(status)) throw new UserError('Bad status.');
  if (status === 'flagged') {
    const row = db.prepare('SELECT trust_json FROM jobs WHERE id = ?').get(req.params.id);
    const trust = { ...(parseJson(row?.trust_json, {}) || {}), level: 'flagged', reasons: [...(parseJson(row?.trust_json, {})?.reasons || []), { ok: false, text: `Flagged by a moderator${note ? ': ' + note : ''}` }] };
    db.prepare('UPDATE jobs SET trust_json = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(trust), nowIso(), req.params.id);
  } else db.prepare('UPDATE jobs SET status = ?, status_reason = ?, updated_at = ? WHERE id = ?').run(status, note || 'Set by moderator', nowIso(), req.params.id);
  invalidateJobsCache();
  res.json({ ok: true });
}));
