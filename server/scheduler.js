// Keeps everything fresh: re-ingests jobs and events, re-verifies listings, and sends reminders.
import { config } from './config.js';
import { getDb } from './db.js';
import { runJobIngest } from './pipeline/ingest.js';
import { verifyJobs } from './pipeline/verify.js';
import { enrichPending } from './pipeline/llm.js';
import { runEventIngest } from './events/ingest.js';
import { dispatchDue } from './notify/reminders.js';
import { invalidateJobsCache } from './routes/api.js';
import { currentTerm, importTerm, refreshSeats, courseTerms } from './data/testudo.js';
import { importPlanetTerp, lastPlanetTerpRun } from './data/planetterp.js';

const locks = new Set();
async function guarded(name, fn) {
  if (locks.has(name)) return;
  locks.add(name);
  const t0 = Date.now();
  try { await fn(); }
  catch (e) { console.error(`[scheduler] ${name} failed:`, e.message); }
  finally { locks.delete(name); if (name !== 'reminders') console.log(`[scheduler] ${name} finished in ${Math.round((Date.now() - t0) / 1000)}s`); invalidateJobsCache(); }
}

const log = m => console.log(`[ingest] ${m}`);

// UMD courses: re-import the term Testudo shows by default once a week (or as soon as a new term
// appears), and refresh open seats once a day. Checked hourly; most checks make one small request.
const DAY = 86_400_000;
async function keepCoursesFresh() {
  const term = await currentTerm();
  if (!term) return;
  const have = courseTerms().find(t => t.term === term);
  const age = iso => (iso ? Date.now() - Date.parse(iso) : Infinity);
  if (!have || age(have.fetchedAt) > 7 * DAY) {
    const r = await importTerm(term, { log: m => console.log(`[courses]${m}`) });
    console.log(`[courses] ${r.label}: ${r.courses} courses, ${r.sections} sections`);
  } else if (age(have.seatsAt) > DAY) await refreshSeats(term);
  // PlanetTerp's course GPAs and professor ratings change each semester; refresh monthly.
  if (age(lastPlanetTerpRun()?.at) > 30 * DAY) {
    const r = await importPlanetTerp();
    console.log(`[courses] PlanetTerp: ${r.courses} courses, ${r.professors} professors`);
  }
}

export function startScheduler() {
  if (!config.scheduler.enabled) { console.log('[scheduler] disabled (SCHEDULER=0)'); return; }
  const s = config.scheduler;
  const every = (min, fn) => setInterval(fn, min * 60_000).unref();

  every(s.ingestEveryMinutes, () => guarded('jobs', async () => { await runJobIngest({ log }); await enrichPending({ log }); }));
  every(s.eventsEveryMinutes, () => guarded('events', () => runEventIngest({ log })));
  every(s.verifyEveryMinutes, () => guarded('verify', () => verifyJobs({ limit: s.verifyBatch, log })));
  setInterval(() => guarded('reminders', () => dispatchDue()), s.remindersEverySeconds * 1000).unref();
  if (s.courses && !config.demo) {
    every(60, () => guarded('courses', keepCoursesFresh));
    setTimeout(() => guarded('courses', keepCoursesFresh), 15_000).unref();
  }

  // First run shortly after boot if the database is empty (real sources only; never in demo mode).
  if (!config.demo) {
    const n = getDb().prepare('SELECT COUNT(*) n FROM jobs WHERE demo = 0').get().n;
    if (!n) setTimeout(() => guarded('jobs', async () => { await runJobIngest({ log }); await runEventIngest({ log }); await verifyJobs({ limit: s.verifyBatch, log }); }), 3000).unref();
  }
  console.log(`[scheduler] jobs every ${s.ingestEveryMinutes}m, events every ${s.eventsEveryMinutes}m, verification every ${s.verifyEveryMinutes}m, reminders every ${s.remindersEverySeconds}s${s.courses && !config.demo ? ', UMD courses daily (seats) and weekly (catalog), PlanetTerp monthly' : ''}`);
}
