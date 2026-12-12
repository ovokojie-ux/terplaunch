// How fresh each kind of data is, and what to do when it's due. Some data refreshes itself (the
// scheduler: Testudo seats and courses, PlanetTerp, registrar dates, the AP/IB chart check). The rest
// are files kept in the project, rebuilt by hand once a year when the source publishes a new version:
// rebuilding them can change what the site says, so a person runs the command and checks the result.
// Shown on the admin page ("Data freshness") and by `npm run data:status`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb } from '../db.js';
import { FAIRS_SOURCE } from '../../shared/data/careerFairs.js';
import { CLEARANCE_TIMES } from '../../shared/data/clearanceTimes.js';
import { TAXES_READ, TAX_SOURCES } from '../../shared/data/taxes.js';
import { REQUIREMENTS } from '../../shared/data/requirements/index.js';
import { PLAN_FILES, PLAN_FILES_READ } from '../../shared/data/plan-files.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DAY = 86_400_000;

const readJson = rel => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')); } catch { return null; } };
const run = name => getDb().prepare('SELECT finished_at AS at, detail FROM data_runs WHERE name = ?').get(name) || null;

// Each: what it is, when it was last updated, how old it may get, and what to do.
// `due(now)` can replace the age rule when the source publishes on a known schedule.
export const SOURCES = [
  { id: 'seats', name: 'Open seats (Testudo)', auto: true, every: '3 hours', maxDays: 1,
    at: () => getDb().prepare('SELECT MAX(seats_at) at FROM course_terms').get()?.at, todo: 'Refreshes itself. If it’s stuck, check the server log for [courses].' },
  { id: 'courses', name: 'Classes and sections (Testudo)', auto: true, every: 'week', maxDays: 9,
    at: () => getDb().prepare('SELECT MAX(fetched_at) at FROM course_terms').get()?.at, todo: 'Refreshes itself, and picks up a new semester when Testudo shows it.' },
  { id: 'planetterp', name: 'Grades and professor ratings (PlanetTerp)', auto: true, every: 'month', maxDays: 35,
    at: () => run('planetterp')?.at, todo: 'Refreshes itself.' },
  { id: 'term-dates', name: 'Semester dates (registrar)', auto: true, every: 'month', maxDays: 35,
    at: () => run('term-dates')?.at, todo: 'Refreshes itself.' },
  { id: 'exam-charts', name: 'AP/IB credit charts (registrar)', auto: true, every: 'month (check only)', maxDays: 35,
    at: () => run('exam-charts')?.at, detail: () => run('exam-charts')?.detail,
    problem: () => /changed/i.test(run('exam-charts')?.detail || '') ? 'The registrar posted or edited a chart: update shared/data/exam-credit.js by hand (npm run data:credit lists what changed).' : null,
    todo: 'Checked monthly; the copy is updated by hand when the registrar changes a chart (new charts usually follow each May’s exams).' },
  { id: 'programs', name: 'Majors and minors (UMD catalog)', maxDays: 365,
    at: () => readJson('datasets/umd/programs.json')?.fetchedAt, todo: 'Once a year, after UMD publishes the new catalog: npm run data:programs, then check the changes before committing.' },
  { id: 'plans', name: 'Four-year plan links (college pages)', maxDays: 365,
    at: () => readJson('datasets/umd/four-year-plans.json')?.fetchedAt, todo: 'Once a year, usually summer, when colleges post plans for the new class: npm run data:plans.' },
  { id: 'plan-files', name: `Four-year plans copied from the colleges’ files (${Object.keys(PLAN_FILES).length} majors)`, maxDays: 365,
    at: () => PLAN_FILES_READ, todo: 'Right after npm run data:plans: npm run data:plan-files (needs poppler and tesseract), then check the list of plans it left as links.' },
  { id: 'requirements', name: `Degree requirements (${Object.keys(REQUIREMENTS).length} majors, copied by hand)`, maxDays: 365,
    at: () => { const a = readJson('datasets/umd/requirement-courses.json')?.about; return a?.requirementsRead || a?.builtAt; }, todo: 'Once a year: re-read each department’s checklist and sample plan (links are in shared/data/requirements/), update by hand, then npm run data:requirements.' },
  { id: 'careers', name: 'Careers (O*NET) and UMD graduate earnings (College Scorecard)', maxDays: 365,
    at: () => readJson('datasets/onet/careers.json')?.about?.builtAt, todo: 'Once a year, or when O*NET releases a new database version: npm run data:careers (update ONET_VERSION in scripts/data/careers.js first).' },
  { id: 'grads', name: 'Where graduates work (Census survey)', maxDays: 400,
    at: () => readJson('datasets/census/grads-work.json')?.about?.builtAt,
    todo: 'Once a year, after the Census releases a new 5-year sample (usually around January): update VINTAGE in scripts/data/grads.js, then npm run data:grads (needs CENSUS_API_KEY).' },
  { id: 'pay', name: 'Pay (BLS wage survey)', maxDays: 400,
    at: () => readJson('datasets/bls/pay.json')?.about?.builtAt,
    detail: () => readJson('datasets/bls/pay.json')?.about?.survey,
    // BLS publishes each May's survey the following spring. From June on, last year's survey should be out.
    due: now => {
      const year = +String(readJson('datasets/bls/pay.json')?.about?.survey || '').match(/\d{4}/)?.[0];
      return !year || year < now.getFullYear() - (now.getMonth() >= 5 ? 1 : 2);
    },
    todo: 'Each spring BLS publishes the previous May’s survey: npm run data:pay (needs BLS_API_KEY).' },
  { id: 'fairs', name: `UMD career fairs (Career Center page, ${FAIRS_SOURCE.term})`, maxDays: 120, every: 'semester (by hand)',
    at: () => FAIRS_SOURCE.read,
    todo: 'Each semester, when the Career Center posts the next fairs: npm run data:fairs lists new dates, then update shared/data/careerFairs.js by hand.' },
  { id: 'clearance', name: 'Clearance investigation times (Trusted Workforce progress report)', maxDays: 120, every: 'quarter (by hand)',
    at: () => CLEARANCE_TIMES.read, detail: () => CLEARANCE_TIMES.quarter,
    todo: 'Each quarter, when Performance.gov posts a new Trusted Workforce 2.0 report: copy the Background Investigations table into shared/data/clearanceTimes.js.' },
  { id: 'outlook', name: 'Job outlook (BLS and Maryland projections, via Projections Central)', maxDays: 400,
    at: () => readJson('datasets/projections/outlook.json')?.about?.builtAt,
    detail: () => { const a = readJson('datasets/projections/outlook.json')?.about?.areas?.us; return a ? `${a.base} to ${a.projected}` : null; },
    todo: 'Once a year: BLS updates national projections each fall, states every year or two. npm run data:outlook (no key needed).' },
  { id: 'taxes', name: 'Income tax rules (IRS, Maryland, DC, Virginia) and the IRS mileage rate', maxDays: 365, every: 'year (by hand)',
    at: () => TAXES_READ, detail: () => `federal ${TAX_SOURCES.federal.year}, Maryland ${TAX_SOURCES.md.year}, DC ${TAX_SOURCES.dc.year}`,
    todo: 'Each fall the IRS publishes next year’s brackets; Maryland, DC and Virginia publish theirs around the new year. Copy them into shared/data/taxes.js (each table names its source) and run npm test.' },
  { id: 'rent', name: 'Typical rent (Census survey, 1-year)', maxDays: 400,
    at: () => readJson('datasets/census/rent.json')?.about?.builtAt, detail: () => readJson('datasets/census/rent.json')?.about?.year,
    todo: 'Each September the Census releases a new 1-year survey: update YEAR (and the table link) in scripts/data/rent.js, then npm run data:rent (no key needed).' },
];

/** Every source with its age and state: ok, soon (within a month of due), due, or never (no data yet). */
export function freshness(now = new Date()) {
  return SOURCES.map(s => {
    let at = null;
    try { at = s.at() || null; } catch { /* missing table or file */ }
    const days = at ? Math.floor((now - Date.parse(at)) / DAY) : null;
    const problem = s.problem?.() || null;
    let state = !at ? 'never' : (s.due ? s.due(now) : days > s.maxDays) ? 'due' : !s.auto && days > s.maxDays - 30 ? 'soon' : 'ok';
    if (problem) state = 'due';
    return { id: s.id, name: s.name, auto: !!s.auto, every: s.every || 'year (by hand)', at, days, state, detail: s.detail?.() || null, todo: problem || s.todo };
  });
}

/** The read-only AP/IB chart check, recorded for the admin page. */
export async function recordExamChartCheck(check) {
  const { checkExamCharts } = check ? { checkExamCharts: check } : await import('../../scripts/data/credit.js');
  const r = await checkExamCharts();
  const detail = r.changed ? `changed: ${[...r.added.map(x => `new ${x}`), ...r.removed.map(x => `removed ${x}`), ...r.edited.map(x => `edited ${x}`)].join('; ')}` : 'no change';
  getDb().prepare('INSERT OR REPLACE INTO data_runs (name, finished_at, detail) VALUES (?, ?, ?)').run('exam-charts', new Date().toISOString(), detail);
  return r;
}
