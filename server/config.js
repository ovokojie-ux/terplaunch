// Configuration from environment (+ optional .env file). No dependency on dotenv.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Read a .env file's text into { KEY: value }. A note after a value ("KEY=value   # note") or in place of
 * one ("KEY=   # note", as in .env.example) is not part of the value. A key listed twice keeps its last
 * filled-in value, so a line added at the bottom wins over the blank copy from .env.example.
 */
export function parseDotEnv(text) {
  const out = {};
  for (const line of String(text).split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    let v = m[2];
    if (v.length > 1 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) v = v.slice(1, -1);
    else v = v.replace(/(^|\s+)#.*$/, '').trim();
    if (v !== '' || !(m[1] in out)) out[m[1]] = v;
  }
  return out;
}

function loadDotEnv() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return;
  // Settings already in the environment win over the file.
  for (const [k, v] of Object.entries(parseDotEnv(fs.readFileSync(file, 'utf8')))) if (process.env[k] === undefined) process.env[k] = v;
}
loadDotEnv();

const env = process.env;
const int = (v, d) => (v === undefined || v === '' ? d : parseInt(v, 10));
const bool = (v, d = false) => (v === undefined || v === '' ? d : /^(1|true|yes|on)$/i.test(v));

export const config = {
  port: int(env.PORT, 3000),
  // Railway fills in RAILWAY_PUBLIC_DOMAIN once the site has a public address.
  publicUrl: (env.PUBLIC_URL || (env.RAILWAY_PUBLIC_DOMAIN ? `https://${env.RAILWAY_PUBLIC_DOMAIN}` : `http://localhost:${int(env.PORT, 3000)}`)).replace(/\/$/, ''),
  dbPath: env.DB_PATH || path.join(ROOT, 'data', 'terplaunch.db'),
  adminToken: env.ADMIN_TOKEN || '',
  issuesEmail: env.ISSUES_EMAIL || '', // optional: where "Report an issue" sends a copy (reports always wait on the admin page)
  reviewSecret: env.REVIEW_SECRET || '',
  userAgent: env.CRAWLER_USER_AGENT || 'TerpLaunchBot/1.0 (+unofficial UMD student career hub; contact: set CRAWLER_CONTACT)',
  crawlerContact: env.CRAWLER_CONTACT || '',
  demo: bool(env.DEMO),
  production: env.NODE_ENV === 'production',
  google: {
    clientId: (env.GOOGLE_CLIENT_ID || '').trim(),
    clientSecret: (env.GOOGLE_CLIENT_SECRET || '').trim(),
  },
  scheduler: {
    enabled: bool(env.SCHEDULER, true),
    ingestEveryMinutes: int(env.INGEST_EVERY_MINUTES, 360),
    eventsEveryMinutes: int(env.EVENTS_EVERY_MINUTES, 180),
    verifyEveryMinutes: int(env.VERIFY_EVERY_MINUTES, 120),
    verifyBatch: int(env.VERIFY_BATCH, 300),
    remindersEverySeconds: int(env.REMINDERS_EVERY_SECONDS, 60),
    seatAlertsEveryMinutes: Math.max(5, int(env.SEAT_ALERTS_EVERY_MINUTES, 10)), // never more often than every 5 minutes
    courses: bool(env.UMD_COURSES, true), // import UMD's Schedule of Classes from Testudo
  },
  ingest: {
    includeInternships: bool(env.INCLUDE_INTERNSHIPS, true), // students before senior year need internships (class-year check)
    usOnly: bool(env.US_ONLY, true),
    maxAgeDays: int(env.MAX_POSTING_AGE_DAYS, 60),
  },
  keys: {
    usajobsKey: env.USAJOBS_API_KEY || '',
    usajobsEmail: env.USAJOBS_EMAIL || '',
    adzunaId: env.ADZUNA_APP_ID || '',
    adzunaKey: env.ADZUNA_APP_KEY || '',
    museKey: env.THEMUSE_API_KEY || '',
    rapidApiKey: env.RAPIDAPI_KEY || '',
    umdCalendarToken: env.UMD_CALENDAR_TOKEN || '',
    anthropicKey: env.ANTHROPIC_API_KEY || '',
    blsKey: env.BLS_API_KEY || '',
    censusKey: env.CENSUS_API_KEY || '',
    onetKey: (env.ONET_API_KEY || '').trim(),
  },
  llm: {
    enabled: bool(env.LLM_ENRICH, !!env.ANTHROPIC_API_KEY),
    model: env.LLM_MODEL || 'claude-opus-5-5',
    effort: env.LLM_EFFORT || 'medium',
    maxPerRun: int(env.LLM_MAX_PER_RUN, 50),
  },
  email: {
    smtpUrl: env.SMTP_URL || '',
    // Simpler alternative to SMTP_URL (defaults suit a Gmail account with an app password).
    smtpHost: env.SMTP_HOST || 'smtp.gmail.com',
    smtpPort: int(env.SMTP_PORT, 465),
    smtpUser: (env.SMTP_USER || '').trim(),
    smtpPass: env.SMTP_PASS || '',
    from: env.EMAIL_FROM || (env.SMTP_USER ? `TerpLaunch <${env.SMTP_USER.trim()}>` : 'TerpLaunch <no-reply@example.com>'),
  },
  sms: {
    twilioSid: env.TWILIO_ACCOUNT_SID || '',
    twilioToken: env.TWILIO_AUTH_TOKEN || '',
    twilioFrom: env.TWILIO_FROM || '',
    twilioMessagingServiceSid: env.TWILIO_MESSAGING_SERVICE_SID || '',
  },
  sourcesFile: env.SOURCES_FILE || path.join(ROOT, 'config', 'sources.json'),
};

export function loadSourcesConfig() {
  return JSON.parse(fs.readFileSync(config.sourcesFile, 'utf8'));
}
