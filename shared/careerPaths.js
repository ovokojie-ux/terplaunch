// Round 5 (Plan it extras): compare two jobs (P7), Plan B paths (P8), the internship ladder (P6), the
// recruiting calendar (P5) and project ideas (P9). Pure functions over O*NET records and listings on our
// jobs board. Nothing here is made up: every fact comes from those, and each idea says what it's built from.
import { schoolYearNow } from './classYear.js';

const low = s => String(s).toLowerCase().trim();

/** Items in both lists, only in the first, only in the second (by `key`, keeping each list's order). */
export function splitLists(a = [], b = [], key = low) {
  const A = new Set(a.map(key)), B = new Set(b.map(key));
  return { both: a.filter(x => B.has(key(x))), onlyA: a.filter(x => !B.has(key(x))), onlyB: b.filter(x => !A.has(key(x))) };
}

/** Two careers side by side (records from GET /api/careers/:code): what they share and what's different. */
export function compareCareers(a, b) {
  return {
    skills: splitLists(a.skills, b.skills),
    knowledge: splitLists(a.knowledge, b.knowledge),
    tools: splitLists(a.hotTechnology, b.hotTechnology),
    interests: splitLists(a.interests, b.interests),
    majors: splitLists(a.majors || [], b.majors || [], m => m.id),
    sameZone: a.jobZone != null && a.jobZone === b.jobZone,
  };
}

// ---------------------------------------------------------------- Plan B (P8)
const keysOf = c => [...new Set([
  ...(c.hotTechnology || []).map(t => `t:${low(t)}`),
  ...(c.skills || []).map(t => `s:${low(t)}`),
  ...(c.knowledge || []).map(t => `k:${low(t)}`),
])];

/** How rare each tool, skill and knowledge area is across all careers (rare ones say more). */
export function rarity(careers) {
  const df = new Map();
  for (const c of careers) for (const k of keysOf(c)) df.set(k, (df.get(k) || 0) + 1);
  const n = careers.length;
  return k => Math.log(n / (df.get(k) || n));
}

/**
 * How much of the dream job's tools, skills and knowledge another career uses, 0 to 1. Each item counts by
 * how rare it is, so sharing Python says more than sharing Microsoft Excel.
 */
export function overlap(dream, other, weight) {
  const mine = keysOf(dream);
  const theirs = new Set(keysOf(other));
  const total = mine.reduce((s, k) => s + weight(k), 0);
  const got = mine.filter(k => theirs.has(k)).reduce((s, k) => s + weight(k), 0);
  return total ? got / total : 0;
}

/**
 * Plan B paths for a dream job: O*NET's own related jobs, then other jobs that use the most of the same tools,
 * skills and knowledge (needing about the same preparation: O*NET job zone within one). Catch-all "All Other"
 * groups are left out. Returns { related: [...], similar: [...] }, each { code, share, tools, skills, knowledge }.
 */
export function planB(dream, careers, { similar: nSimilar = 6, min = 0.3 } = {}) {
  const weight = rarity(careers);
  const by = new Map(careers.map(c => [c.code, c]));
  const row = c => {
    const t = splitLists(dream.hotTechnology, c.hotTechnology), s = splitLists(dream.skills, c.skills), k = splitLists(dream.knowledge, c.knowledge);
    return { code: c.code, share: Math.round(100 * overlap(dream, c, weight)) / 100, tools: { both: t.both, add: t.onlyB }, skills: { both: s.both, add: s.onlyB }, knowledge: { both: k.both, add: k.onlyB } };
  };
  const related = (dream.related || []).map(code => by.get(code)).filter(Boolean).map(row);
  const skip = new Set([dream.code, ...(dream.related || [])]);
  const near = c => dream.jobZone == null || c.jobZone == null || Math.abs(c.jobZone - dream.jobZone) <= 1;
  const similar = careers.filter(c => !skip.has(c.code) && !/, All Other$/.test(c.title) && near(c))
    .map(row).filter(r => r.share >= min)
    .sort((a, b) => b.share - a.share || a.code.localeCompare(b.code)).slice(0, nSimilar);
  return { related, similar };
}

// ---------------------------------------------------------------- the internship ladder (P6)
export const RUNGS = [[1, 'Freshman year'], [2, 'Sophomore year'], [3, 'Junior year'], [4, 'Senior year'], [5, 'After you graduate']];
const ord = t => t.y * 12 + t.m;

/** Which class years (1–4) a posting's "who can apply" covers, or null when it doesn't say. */
export function yearsFor(who, now = new Date()) {
  if (!who) return null;
  if (who.gradOnly) return [];
  if (who.all) return [1, 2, 3, 4];
  if (who.years?.length) return who.years.filter(y => y >= 1 && y <= 4);
  if (who.gradFrom || who.gradTo) {
    // A student in year y now graduates around May of the school year 4 − y from now.
    const sy = schoolYearNow(now);
    return [1, 2, 3, 4].filter(y => {
      const g = { y: sy + 4 - y, m: 5 };
      return (!who.gradFrom || ord(g) >= ord(who.gradFrom)) && (!who.gradTo || ord(g) <= ord(who.gradTo));
    });
  }
  return null;
}

/** The skills a set of listings asks for most: [{ name, count }] (required or preferred), at most `n`. */
export function topSkills(jobs, n = 6) {
  const count = new Map();
  for (const j of jobs) for (const s of new Set([...(j.analysis?.skills?.required || []), ...(j.analysis?.skills?.preferred || [])])) count.set(s, (count.get(s) || 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name, c]) => ({ name, count: c }));
}

const brief = j => ({ id: j.id, title: j.title, company: j.company, location: j.location || '', deadline: j.analysis?.deadline || null, demo: !!j.demo });
const newest = (a, b) => new Date(b.postedAt || b.firstSeenAt || 0) - new Date(a.postedAt || a.firstSeenAt || 0);

/**
 * Listings as rungs: internships open to each class year (what the posting says), then full-time entry-level
 * jobs for after you graduate. Each rung: { year, label, total, examples (newest 3), skills }. Internships
 * that don't say who can apply are counted apart (`unsaid`), not guessed into a year.
 */
export function ladder(jobs, { now = new Date(), examples = 3 } = {}) {
  const interns = jobs.filter(j => j.analysis?.level === 'intern');
  const full = jobs.filter(j => ['entry', 'early'].includes(j.analysis?.level));
  const unsaid = interns.filter(j => yearsFor(j.analysis?.who, now) == null);
  const rungs = RUNGS.map(([year, label]) => {
    const list = year === 5 ? full : interns.filter(j => (yearsFor(j.analysis?.who, now) || []).includes(year));
    return { year, label, total: list.length, examples: [...list].sort(newest).slice(0, examples).map(brief), skills: topSkills(list) };
  });
  return { rungs, unsaid: { total: unsaid.length, examples: [...unsaid].sort(newest).slice(0, examples).map(brief), skills: topSkills(unsaid) }, internships: interns.length, fullTime: full.length };
}

// ---------------------------------------------------------------- the recruiting calendar (P5)
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// A season stays a season ("Summer 2027"); it sorts with the month it usually begins.
const SEASONS = { winter: [1, 'Winter'], spring: [3, 'Spring'], summer: [6, 'Summer'], fall: [9, 'Fall'], autumn: [9, 'Fall'] };

/** A posting's start ("June 2027", "Summer 2027", "Sept. 2027") → { key, label } for grouping, or null. */
export function startOf(s) {
  const m = String(s || '').toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|winter|spring|summer|fall|autumn)[a-z]*\.?,?\s+(?:of\s+)?(20\d\d)\b/);
  if (!m) return null;
  const y = +m[2];
  if (SEASONS[m[1]]) { const [mo, name] = SEASONS[m[1]]; return { key: `${y}-${String(mo).padStart(2, '0')}-s`, label: `${name} ${y}` }; }
  const mo = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[1]) + 1;
  return { key: `${y}-${String(mo).padStart(2, '0')}`, label: `${MONTHS[mo - 1]} ${y}` };
}

/**
 * From listings: application deadlines still ahead (soonest first), when the internships and jobs start
 * (month by month, as the postings say), and how many need a security clearance.
 * `today` is 'YYYY-MM-DD'.
 */
export function recruitingFacts(jobs, today) {
  const deadlines = jobs.filter(j => /^\d{4}-\d{2}-\d{2}$/.test(j.analysis?.deadline || '') && j.analysis.deadline >= today)
    .sort((a, b) => a.analysis.deadline.localeCompare(b.analysis.deadline) || a.company.localeCompare(b.company))
    .map(j => ({ ...brief(j), level: j.analysis.level }));
  const starts = new Map();
  let startSaid = 0;
  for (const j of jobs) {
    const t = startOf(j.analysis?.startDate);
    if (!t) continue;
    startSaid++;
    const cur = starts.get(t.key) || { label: t.label, count: 0 };
    cur.count++;
    starts.set(t.key, cur);
  }
  const clear = jobs.filter(j => j.analysis?.clearance);
  const levels = new Map();
  for (const j of clear) levels.set(j.analysis.clearance.level, (levels.get(j.analysis.clearance.level) || 0) + 1);
  return {
    total: jobs.length,
    internships: jobs.filter(j => j.analysis?.level === 'intern').length,
    deadlines, noDeadline: jobs.length - jobs.filter(j => j.analysis?.deadline).length,
    starts: [...starts].sort((a, b) => a[0].localeCompare(b[0])).map(([key, v]) => ({ key, ...v })), startSaid,
    clearance: {
      total: clear.length,
      levels: [...levels].sort((a, b) => b[1] - a[1]).map(([level, n]) => ({ level, count: n })),
      active: clear.filter(j => j.analysis.clearance.activeRequired).length,
      obtainable: clear.filter(j => j.analysis.clearance.obtainable).length,
      citizenship: jobs.filter(j => j.analysis?.citizenshipRequired).length,
    },
  };
}

// ---------------------------------------------------------------- project ideas (P9)
const HANDS_ON = /^(Analyze|Design|Develop|Build|Create|Write|Prepare|Test|Model|Conduct|Collect|Compile|Compute|Construct|Calculate|Evaluate|Program|Produce|Research|Draft|Map|Measure|Modify|Debug|Code|Identify|Assess|Estimate|Forecast|Investigate|Simulate|Interpret|Document|Monitor|Plan)\b/;
const NOT_SOLO = /subordinat|staff|supervis|personnel|employees|budget|negotiat|contract|\bhire|patients?\b|clients?\b|customers?\b|students?\b|court|surgery|prescri|administer|correspondence/i;

/** O*NET tasks you could do on your own as a project: hands-on verbs, no patients, staff or clients. */
export const projectTasks = (tasks = [], n = 4) => tasks.filter(t => HANDS_ON.test(t) && !NOT_SOLO.test(t)).slice(0, n);

/**
 * Project ideas: each pairs one of the job's real tasks (O*NET) with skills real listings ask for, preferring
 * ones you don't have yet, and names the employers whose listings ask for them.
 *   skills:    [{ name, count }] from listings for the job (count = listings asking)
 *   employers: [{ name, count, skills: [names] }]
 *   have:      skills you already have (resume check, or ticked on How ready am I?)
 * Returns [{ task, use: [{ name, count, have }], employers: [{ name, count }] }].
 */
export function projectIdeas({ tasks = [], skills = [], employers = [], have = [] } = {}, { n = 3, per = 3 } = {}) {
  const mine = new Set(have.map(low));
  const ranked = skills.map(s => ({ ...s, have: mine.has(low(s.name)) })).sort((a, b) => a.have - b.have || b.count - a.count || a.name.localeCompare(b.name));
  const picked = projectTasks(tasks, n);
  // Each idea gets its own skills (the ones you don't have first); with too few to go round, one each, in turn.
  const size = Math.min(per, Math.ceil(ranked.length / Math.max(1, picked.length)));
  return picked.map((task, i) => {
    const chunk = ranked.slice(i * size, (i + 1) * size);
    const use = chunk.length ? chunk : ranked.length ? [ranked[i % ranked.length]] : [];
    const names = new Set(use.map(u => low(u.name)));
    const who = employers.filter(e => e.skills.some(s => names.has(low(s)))).slice(0, 3).map(e => ({ name: e.name, count: e.count }));
    return { task, use, employers: who };
  });
}
