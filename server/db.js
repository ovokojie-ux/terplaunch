// SQLite storage via Node's built-in node:sqlite (Node >= 22.13). No native build step.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';

let db;

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA secure_delete = ON;

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  company_norm TEXT NOT NULL,
  title_norm TEXT NOT NULL,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  company_domain TEXT,
  location TEXT,
  lat REAL, lng REAL,
  description TEXT,
  apply_url TEXT,
  employment_type TEXT,
  posted_at TEXT,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  analysis_json TEXT,
  ties_json TEXT,
  trust_json TEXT,
  llm_json TEXT,
  simhash TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  status_reason TEXT,
  last_verified_at TEXT,
  repost_of TEXT,
  demo INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS jobs_company ON jobs(company_norm);
CREATE INDEX IF NOT EXISTS jobs_fp ON jobs(fingerprint);
CREATE INDEX IF NOT EXISTS jobs_verified ON jobs(last_verified_at);

CREATE TABLE IF NOT EXISTS job_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  platform TEXT NOT NULL,
  source_job_id TEXT NOT NULL,
  url TEXT,
  apply_url TEXT,
  url_norm TEXT,
  is_direct INTEGER NOT NULL DEFAULT 0,
  priority INTEGER NOT NULL DEFAULT 0,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  last_checked_at TEXT,
  check_detail TEXT,
  raw_json TEXT,
  UNIQUE(source, source_job_id)
);
CREATE INDEX IF NOT EXISTS job_sources_job ON job_sources(job_id);
CREATE INDEX IF NOT EXISTS job_sources_url ON job_sources(url_norm);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  dedupe_key TEXT NOT NULL,
  name TEXT NOT NULL,
  organization TEXT,
  description TEXT,
  starts_at TEXT NOT NULL,
  ends_at TEXT,
  location TEXT,
  url TEXT,
  image_url TEXT,
  categories_json TEXT,
  perks_json TEXT,
  tags_json TEXT,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  demo INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS events_start ON events(starts_at);
CREATE INDEX IF NOT EXISTS events_key ON events(dedupe_key);

CREATE TABLE IF NOT EXISTS event_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  source_id TEXT NOT NULL,
  url TEXT,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  UNIQUE(source, source_id)
);
CREATE INDEX IF NOT EXISTS event_sources_event ON event_sources(event_id);

CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  submitter TEXT,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  reviewed_at TEXT,
  note TEXT
);

CREATE TABLE IF NOT EXISTS source_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  kind TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  ok INTEGER,
  fetched INTEGER DEFAULT 0,
  created INTEGER DEFAULT 0,
  merged INTEGER DEFAULT 0,
  closed INTEGER DEFAULT 0,
  skipped INTEGER DEFAULT 0,
  error TEXT
);
CREATE INDEX IF NOT EXISTS source_runs_src ON source_runs(source, started_at);

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL,
  address TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  code_hash TEXT,
  code_expires_at TEXT,
  code_attempts INTEGER NOT NULL DEFAULT 0,
  token_hash TEXT,
  unsubscribe_token TEXT NOT NULL,
  consent_at TEXT,
  disabled INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE(channel, address)
);

CREATE TABLE IF NOT EXISTS reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  item_id TEXT NOT NULL,
  item_title TEXT,
  item_url TEXT,
  item_time TEXT,
  offset_minutes INTEGER NOT NULL,
  send_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  attempts INTEGER NOT NULL DEFAULT 0,
  sent_at TEXT,
  error TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(contact_id, kind, item_id, offset_minutes)
);
CREATE INDEX IF NOT EXISTS reminders_due ON reminders(status, send_at);

-- "Tell me when a seat opens": one row per person and section ('' = any section of the class).
-- Checked every few minutes while status = 'watching'; one message, then status = 'sent'.
CREATE TABLE IF NOT EXISTS seat_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  term TEXT NOT NULL,
  course_id TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'watching',
  created_at TEXT NOT NULL,
  checked_at TEXT,
  sent_at TEXT,
  error TEXT,
  UNIQUE(contact_id, term, course_id, section)
);
CREATE INDEX IF NOT EXISTS seat_alerts_watching ON seat_alerts(status, term);

-- TerpLaunch's own reviews of a class, optionally with the professor who taught it. Anonymous: a review
-- doesn't point to an account. "author" is a keyed hash of the account (see authorKey below), enough to
-- keep one review per person per class + professor and let them edit it, not to tell who wrote it.
-- status: visible, hidden (reported, waiting for a moderator), removed (a moderator took it down).
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  author TEXT NOT NULL,
  course_id TEXT NOT NULL,
  professor TEXT NOT NULL DEFAULT '',
  term TEXT,
  rating INTEGER NOT NULL,
  difficulty INTEGER,
  grade TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible',
  reports INTEGER NOT NULL DEFAULT 0,
  moderator_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(author, course_id, professor)
);
CREATE INDEX IF NOT EXISTS reviews_course ON reviews(course_id, status);
CREATE INDEX IF NOT EXISTS reviews_professor ON reviews(professor, status);
CREATE TABLE IF NOT EXISTS review_reports (
  review_id INTEGER NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  reporter TEXT NOT NULL,          -- a keyed hash of the account, or of the address for someone signed out
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (review_id, reporter)
);

-- Secrets the server makes for itself the first time it needs one (only when not set in .env).
CREATE TABLE IF NOT EXISTS app_secrets (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Optional accounts (sign in with Google or an emailed code). Only the profile and appearance settings sync.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  google_sub TEXT UNIQUE,
  created_at TEXT NOT NULL,
  last_login_at TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS login_codes (
  email TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS user_data (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  profile_json TEXT,
  profile_updated_at TEXT,
  appearance_json TEXT,
  appearance_updated_at TEXT
);

CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL,
  to_addr TEXT NOT NULL,
  subject TEXT,
  body TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_id TEXT,
  status TEXT NOT NULL,
  error TEXT,
  created_at TEXT NOT NULL
);

-- UMD Schedule of Classes (Testudo), one copy per term. See server/data/testudo.js.
CREATE TABLE IF NOT EXISTS course_terms (
  term TEXT PRIMARY KEY,           -- e.g. 202701 = Spring 2027
  label TEXT NOT NULL,
  fetched_at TEXT NOT NULL,
  seats_at TEXT,                   -- when open seats were last refreshed
  course_count INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS course_depts (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS courses (
  term TEXT NOT NULL,
  id TEXT NOT NULL,                -- CMSC131
  dept TEXT NOT NULL,
  level INTEGER NOT NULL,          -- 100, 200, ...
  title TEXT NOT NULL,
  credits_min REAL,
  credits_max REAL,
  gen_ed_json TEXT NOT NULL,       -- [["DSSP","Distributive Studies - Scholarship in Practice"], ...]
  grading_json TEXT NOT NULL,
  reqs_json TEXT NOT NULL,         -- {"Prerequisite": "...", "Restriction": "...", ...}
  prereq_ids_json TEXT NOT NULL,   -- course ids named in the prerequisite text
  description TEXT NOT NULL,
  PRIMARY KEY (term, id)
);
CREATE INDEX IF NOT EXISTS courses_dept ON courses(term, dept);
CREATE TABLE IF NOT EXISTS course_sections (
  term TEXT NOT NULL,
  course_id TEXT NOT NULL,
  section TEXT NOT NULL,
  instructors_json TEXT NOT NULL,
  seats INTEGER, open_seats INTEGER, waitlist INTEGER, holdfile INTEGER,
  delivery TEXT,                   -- f2f, blended, online
  meetings_json TEXT NOT NULL,     -- [{"days":"MWF","start":"1:00pm","end":"1:50pm","building":"IRB","room":"0324","type":""}]
  PRIMARY KEY (term, course_id, section)
);

-- PlanetTerp (student-run, unofficial): average GPA per course, professor ratings, grade breakdowns.
CREATE TABLE IF NOT EXISTS pt_courses (
  id TEXT PRIMARY KEY,             -- CMSC131
  avg_gpa REAL,
  fetched_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pt_professors (
  name TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  rating REAL,                     -- 1-5 average review rating, or null
  fetched_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pt_grades (
  course_id TEXT PRIMARY KEY,
  summary_json TEXT NOT NULL,      -- see summarizeGrades() in server/data/planetterp.js
  fetched_at TEXT NOT NULL
);
-- Semester dates from the registrar (first/last day of classes, breaks). See server/data/termDates.js.
CREATE TABLE IF NOT EXISTS term_dates (
  term TEXT PRIMARY KEY,           -- 202701
  label TEXT NOT NULL,
  first_day TEXT NOT NULL,         -- 2027-01-27
  last_day TEXT NOT NULL,
  data_json TEXT NOT NULL,         -- parseTermDates() result
  fetched_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS data_runs (
  name TEXT PRIMARY KEY,           -- planetterp, ...
  finished_at TEXT NOT NULL,
  detail TEXT
);
`;

export function getDb() {
  if (db) return db;
  if (config.dbPath !== ':memory:') fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
  db = new DatabaseSync(config.dbPath);
  db.exec(SCHEMA);
  anonymizeOldReviews(db);
  return db;
}

// ---------------------------------------------------------------- anonymous reviews
// The key behind review authors. REVIEW_SECRET in .env if set (then the database alone can't link a review
// to an account); otherwise one made once and kept in the database. Changing it later means people can't
// edit reviews they already wrote.
let reviewKey;
function reviewSecret(d = getDb()) {
  if (reviewKey) return reviewKey;
  if (config.reviewSecret) return (reviewKey = config.reviewSecret);
  const row = d.prepare(`SELECT value FROM app_secrets WHERE name = 'reviews'`).get();
  if (row) return (reviewKey = row.value);
  const made = crypto.randomBytes(32).toString('hex');
  d.prepare(`INSERT OR IGNORE INTO app_secrets (name, value) VALUES ('reviews', ?)`).run(made);
  return (reviewKey = d.prepare(`SELECT value FROM app_secrets WHERE name = 'reviews'`).get().value);
}
const keyed = (what, d) => crypto.createHmac('sha256', reviewSecret(d)).update(what).digest('hex');
/** The anonymous author code for an account: the same every time, and not reversible without the key. */
export const authorKey = (userId, d) => keyed(`author:${userId}`, d);
/** The code stored for someone who reports a review: their account, or their address when signed out. */
export const reporterKey = ({ userId, ip }, d) => (userId ? `u:${keyed(`reporter:${userId}`, d)}` : `ip:${keyed(`ip:${ip}`, d).slice(0, 32)}`);

// Reviews written before they were anonymous were stored with the account id. Swap it for the author code
// (and the same for reports), once.
function anonymizeOldReviews(d) {
  const cols = d.prepare('PRAGMA table_info(reviews)').all().map(c => c.name);
  if (!cols.includes('user_id')) return;
  const rows = d.prepare('SELECT * FROM reviews').all();
  const reports = d.prepare('SELECT * FROM review_reports').all();
  d.exec('PRAGMA foreign_keys = OFF');
  d.exec('BEGIN');
  try {
    d.exec(`CREATE TABLE reviews_anon (
      id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT NOT NULL, course_id TEXT NOT NULL, professor TEXT NOT NULL DEFAULT '',
      term TEXT, rating INTEGER NOT NULL, difficulty INTEGER, grade TEXT, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'visible',
      reports INTEGER NOT NULL DEFAULT 0, moderator_note TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      UNIQUE(author, course_id, professor))`);
    const put = d.prepare(`INSERT INTO reviews_anon (id, author, course_id, professor, term, rating, difficulty, grade, body, status, reports, moderator_note, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    for (const r of rows) put.run(r.id, authorKey(r.user_id, d), r.course_id, r.professor, r.term, r.rating, r.difficulty, r.grade, r.body, r.status, r.reports, r.moderator_note, r.created_at, r.updated_at);
    d.exec('DROP TABLE reviews');
    d.exec('ALTER TABLE reviews_anon RENAME TO reviews');
    d.exec('CREATE INDEX IF NOT EXISTS reviews_course ON reviews(course_id, status)');
    d.exec('CREATE INDEX IF NOT EXISTS reviews_professor ON reviews(professor, status)');
    const fix = d.prepare('UPDATE OR IGNORE review_reports SET reporter = ? WHERE review_id = ? AND reporter = ?');
    for (const x of reports) if (!/^(ip|u):/.test(x.reporter)) fix.run(reporterKey({ userId: x.reporter }, d), x.review_id, x.reporter);
    d.exec(`DELETE FROM review_reports WHERE reporter NOT LIKE 'ip:%' AND reporter NOT LIKE 'u:%'`);
    d.exec('COMMIT');
  } catch (e) { d.exec('ROLLBACK'); throw e; }
  finally { d.exec('PRAGMA foreign_keys = ON'); }
  d.exec('VACUUM'); // don't leave the old account ids in free pages of the file
  d.exec('PRAGMA wal_checkpoint(TRUNCATE)');
}

export function nowIso() { return new Date().toISOString(); }

export function tx(fn) {
  const d = getDb();
  d.exec('BEGIN');
  try { const r = fn(d); d.exec('COMMIT'); return r; }
  catch (e) { d.exec('ROLLBACK'); throw e; }
}

export function parseJson(s, fallback = null) {
  if (s == null) return fallback;
  try { return JSON.parse(s); } catch { return fallback; }
}

export function closeDb() { if (db) { db.close(); db = undefined; } }
