// Optional accounts. Students can sign in with Google or with a 6-digit code sent to their email.
// Signing in only adds syncing: the profile and Appearance settings follow them across devices.
// Everything else on the site works the same without an account.
//
// Sessions: a random 32-byte token in an HttpOnly, SameSite=Lax cookie; only its SHA-256 is stored.
// Google: OAuth 2.0 authorization-code flow with PKCE and a state check, so no Google script runs on
// our pages. The ID token comes straight from Google's token endpoint over TLS, which OpenID Connect
// Core §3.1.3.7 allows in place of checking its signature; we still check issuer, audience, expiry,
// and that Google verified the email.
import express from 'express';
import crypto from 'node:crypto';
import { getDb, nowIso, parseJson } from './db.js';
import { config } from './config.js';
import { sendEmail, emailConfigured } from './notify/providers.js';
import { rateLimit } from './ratelimit.js';
import { sanitizeProfile } from '../shared/profile.js';
import { sanitizeAppearance } from '../shared/appearance.js';
import { escapeHtml } from '../shared/text.js';
import { appSecret } from './security.js';

const SESSION_COOKIE = 'tl_session';
const OAUTH_COOKIE = 'tl_oauth';
const SESSION_MS = 60 * 86400_000;
const CODE_MS = 10 * 60_000;
const MAX_TRIES = 5;
const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';

const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const SECRET = () => appSecret('login-codes');
const random = n => crypto.randomBytes(n).toString('base64url');
const cookieOpts = maxAge => ({ httpOnly: true, sameSite: 'lax', secure: config.publicUrl.startsWith('https://'), path: '/', maxAge });

export class AuthError extends Error { constructor(m, status = 400) { super(m); this.status = status; } }

// Test hooks: capture codes instead of emailing, and fake Google's token endpoint.
let codeSink = null;
let googleFetch = (...a) => fetch(...a);
export function __setAuthTestHooks({ codeSink: sink, fetchImpl } = {}) {
  if (sink !== undefined) codeSink = sink;
  if (fetchImpl) googleFetch = fetchImpl;
}

export function authOptions() {
  return {
    google: !!(config.google.clientId && config.google.clientSecret),
    // Without email set up, a developer's own computer prints the code in the server window instead.
    email: emailConfigured() ? 'smtp' : config.production ? false : 'console',
  };
}

// ------------------------------------------------------------------ helpers
function readCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i < 1) continue;
    try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch { /* skip a malformed cookie */ }
  }
  return out;
}

export function normalizeEmail(raw) {
  const e = String(raw ?? '').trim().toLowerCase();
  if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e)) throw new AuthError('Enter a valid email address.');
  return e;
}
const mask = e => e.replace(/^(.)[^@]*(@.*)$/, '$1•••$2');

/** Accept an ISO time from a browser, but never one from the future (it would always win a sync). */
function clientTime(v) {
  const t = Date.parse(v);
  if (!Number.isFinite(t)) return nowIso();
  return new Date(Math.min(t, Date.now())).toISOString();
}

function findOrCreateUser({ email, googleSub = null, name = '' }) {
  const db = getDb();
  let u = googleSub ? db.prepare('SELECT * FROM users WHERE google_sub = ?').get(googleSub) : null;
  u ||= db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const now = nowIso();
  if (!u) {
    const id = crypto.randomUUID();
    db.prepare('INSERT INTO users (id, email, name, google_sub, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, email, name ? name.slice(0, 40) : null, googleSub, now, now);
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  }
  // The same email signing in with Google links Google to that account (Google has verified the email).
  db.prepare('UPDATE users SET last_login_at = ?, google_sub = COALESCE(google_sub, ?), name = COALESCE(name, ?) WHERE id = ?')
    .run(now, googleSub, name ? name.slice(0, 40) : null, u.id);
  return db.prepare('SELECT * FROM users WHERE id = ?').get(u.id);
}

function startSession(res, userId, method) {
  const token = random(32);
  const now = Date.now();
  getDb().prepare('INSERT INTO sessions (token_hash, user_id, method, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(sha(token), userId, method, nowIso(), nowIso(), new Date(now + SESSION_MS).toISOString());
  res.cookie(SESSION_COOKIE, token, cookieOpts(SESSION_MS));
}

/** The signed-in user for this request, or null. Renews the session at most once a day. */
export function sessionUser(req, res) {
  const token = readCookies(req)[SESSION_COOKIE];
  if (!token || token.length > 100) return null;
  const db = getDb();
  const s = db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(sha(token));
  if (!s) return null;
  if (Date.parse(s.expires_at) < Date.now()) { db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(s.token_hash); return null; }
  if (res && Date.now() - Date.parse(s.last_seen_at) > 86400_000) {
    db.prepare('UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?').run(nowIso(), new Date(Date.now() + SESSION_MS).toISOString(), s.token_hash);
    res.cookie(SESSION_COOKIE, token, cookieOpts(SESSION_MS));
  }
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(s.user_id);
  return u ? { ...u, method: s.method, tokenHash: s.token_hash } : null;
}

function accountPayload(u) {
  const d = getDb().prepare('SELECT * FROM user_data WHERE user_id = ?').get(u.id) || {};
  return {
    user: { email: u.email, name: u.name || '', google: !!u.google_sub, method: u.method || null, since: u.created_at },
    data: {
      profile: parseJson(d.profile_json), profileUpdatedAt: d.profile_updated_at || null,
      appearance: parseJson(d.appearance_json), appearanceUpdatedAt: d.appearance_updated_at || null,
    },
  };
}

// ------------------------------------------------------------------ email codes
const recentCodes = new Map(); // email -> [timestamps]

export async function startEmailCode(rawEmail) {
  const email = normalizeEmail(rawEmail);
  const mode = authOptions().email;
  if (!mode) throw new AuthError('Email sign-in isn’t set up on this server yet.', 503);
  const hits = (recentCodes.get(email) || []).filter(t => Date.now() - t < 3600_000);
  if (hits.length && Date.now() - hits.at(-1) < 30_000) throw new AuthError('A code was just sent. Wait 30 seconds before asking for another.', 429);
  if (hits.length >= 5) throw new AuthError('Too many codes for this email. Try again in an hour.', 429);
  recentCodes.set(email, [...hits, Date.now()]);

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const db = getDb();
  db.prepare('DELETE FROM login_codes WHERE expires_at < ?').run(nowIso());
  db.prepare(`INSERT INTO login_codes (email, code_hash, expires_at, attempts, created_at) VALUES (?, ?, ?, 0, ?)
    ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, created_at = excluded.created_at`)
    .run(email, sha(`login:${email}:${code}:${SECRET()}`), new Date(Date.now() + CODE_MS).toISOString(), nowIso());

  if (codeSink) codeSink(email, code);
  else if (mode === 'console') {
    console.log(`\n[sign-in] Email isn’t set up yet, so the code is shown here instead of being emailed.\n[sign-in] ${email}: ${code}  (expires in 10 minutes)\n`);
  } else {
    const text = `Your TerpLaunch sign-in code is ${code}\n\nIt expires in 10 minutes. If you didn’t ask for this, ignore this email. Nobody can sign in without the code.\n\nTerpLaunch is an unofficial, student-built site. It is not affiliated with the University of Maryland.`;
    const html = `<div style="font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:520px;color:#22304F">
      <p style="font-weight:700;margin:0 0 12px">TerpLaunch</p>
      <p style="margin:0 0 8px">Your sign-in code is</p>
      <p style="font:700 30px/1.2 ui-monospace,Consolas,monospace;letter-spacing:6px;margin:0 0 14px">${escapeHtml(code)}</p>
      <p style="margin:0 0 10px">It expires in 10 minutes. If you didn’t ask for this, ignore this email. Nobody can sign in without the code.</p>
      <p style="font-size:12px;color:#666;margin-top:18px">TerpLaunch is an unofficial, student-built site. It is not affiliated with the University of Maryland.</p></div>`;
    try {
      await sendEmail({ to: email, subject: `${code} is your TerpLaunch sign-in code`, text, html, logAs: { subject: 'TerpLaunch sign-in code', body: '[sign-in code not stored]' } });
    } catch (e) {
      console.error('[sign-in] Could not send the code email:', e.message);
      throw new AuthError('We couldn’t send the email. Try again in a minute.', 502);
    }
  }
  return { ok: true, masked: mask(email), via: mode };
}

export function verifyEmailCode(rawEmail, rawCode) {
  const email = normalizeEmail(rawEmail);
  const code = String(rawCode ?? '').replace(/\D/g, '');
  const db = getDb();
  const row = db.prepare('SELECT * FROM login_codes WHERE email = ?').get(email);
  if (!row) throw new AuthError('Ask for a new code.');
  if (row.attempts >= MAX_TRIES) throw new AuthError('Too many tries. Ask for a new code.', 429);
  if (Date.parse(row.expires_at) < Date.now()) {
    db.prepare('DELETE FROM login_codes WHERE email = ?').run(email);
    throw new AuthError('That code expired. Ask for a new one.');
  }
  db.prepare('UPDATE login_codes SET attempts = attempts + 1 WHERE email = ?').run(email);
  const ok = code.length === 6 && crypto.timingSafeEqual(Buffer.from(sha(`login:${email}:${code}:${SECRET()}`)), Buffer.from(row.code_hash));
  if (!ok) {
    const left = MAX_TRIES - row.attempts - 1;
    throw new AuthError(left > 0 ? 'That code isn’t right. Check the email and try again.' : 'That code isn’t right, and that was the last try. Ask for a new code.');
  }
  db.prepare('DELETE FROM login_codes WHERE email = ?').run(email);
  return findOrCreateUser({ email });
}

// ------------------------------------------------------------------ Google
const googleRedirect = () => `${config.publicUrl}/api/auth/google/callback`;
const safeReturn = p => (typeof p === 'string' && p.length < 100 && /^\/(?!\/)[\w\-/]*$/.test(p) ? p : '/me');

export function checkGoogleIdToken(idToken, clientId = config.google.clientId, now = Date.now()) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('malformed ID token');
  let c;
  try { c = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')); } catch { throw new Error('malformed ID token'); }
  if (!['https://accounts.google.com', 'accounts.google.com'].includes(c.iss)) throw new Error('wrong issuer');
  if (c.aud !== clientId) throw new Error('wrong audience');
  if (!Number.isFinite(c.exp) || c.exp * 1000 < now - 60_000) throw new Error('expired ID token');
  if (!c.sub || !c.email || c.email_verified !== true) throw new Error('Google email not verified');
  return c;
}

// ------------------------------------------------------------------ routes
export const authRouter = express.Router();

const wrap = fn => (req, res) => Promise.resolve(fn(req, res)).catch(e => {
  if (e instanceof AuthError) return res.status(e.status).json({ error: e.message });
  console.error(e);
  res.status(500).json({ error: 'Something went wrong on our side.' });
});

// Requests that change something must come from this site (blocks cross-site form posts).
export function sameOrigin(req, res, next) {
  const origin = req.get('origin');
  if (origin) {
    let host = null;
    try { host = new URL(origin).host; } catch { /* treated as a mismatch */ }
    if (host !== req.get('host')) return res.status(403).json({ error: 'Blocked a request from another site.' });
  }
  next();
}
function requireUser(req, res, next) {
  const u = sessionUser(req, res);
  if (!u) return res.status(401).json({ error: 'You’re signed out. Sign in again to sync.' });
  req.user = u;
  next();
}

authRouter.get('/auth/options', (req, res) => res.json(authOptions()));

authRouter.post('/auth/email/start', sameOrigin, rateLimit('auth-start', 12, 3600_000), wrap(async (req, res) => {
  res.json(await startEmailCode(req.body?.email));
}));

authRouter.post('/auth/email/verify', sameOrigin, rateLimit('auth-verify', 30, 3600_000), wrap(async (req, res) => {
  const user = verifyEmailCode(req.body?.email, req.body?.code);
  startSession(res, user.id, 'email');
  res.json(accountPayload({ ...user, method: 'email' }));
}));

authRouter.get('/auth/google/start', rateLimit('auth-google', 30, 3600_000), (req, res) => {
  const ret = safeReturn(req.query.return);
  if (!authOptions().google) return res.redirect(302, `${ret}?signin_error=google-off`);
  const state = random(24), verifier = random(48);
  res.cookie(OAUTH_COOKIE, JSON.stringify({ state, verifier, ret }), { ...cookieOpts(10 * 60_000), path: '/api/auth/google' });
  const url = new URL(GOOGLE_AUTH);
  url.search = new URLSearchParams({
    client_id: config.google.clientId, redirect_uri: googleRedirect(), response_type: 'code', scope: 'openid email profile',
    state, code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account',
  }).toString();
  res.redirect(302, url.toString());
});

authRouter.get('/auth/google/callback', wrap(async (req, res) => {
  let saved = null;
  try { saved = JSON.parse(readCookies(req)[OAUTH_COOKIE] || 'null'); } catch { /* missing or tampered */ }
  res.clearCookie(OAUTH_COOKIE, { ...cookieOpts(), path: '/api/auth/google' });
  const ret = safeReturn(saved?.ret);
  if (req.query.error) return res.redirect(302, `${ret}?signin_error=cancelled`);
  if (!saved?.state || typeof req.query.state !== 'string' || req.query.state !== saved.state || typeof req.query.code !== 'string') {
    return res.redirect(302, `${ret}?signin_error=expired`);
  }
  try {
    const r = await googleFetch(GOOGLE_TOKEN, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code: req.query.code, client_id: config.google.clientId, client_secret: config.google.clientSecret, redirect_uri: googleRedirect(), grant_type: 'authorization_code', code_verifier: saved.verifier }).toString(),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.id_token) throw new Error(data.error_description || data.error || `token endpoint HTTP ${r.status}`);
    const claims = checkGoogleIdToken(data.id_token);
    const user = findOrCreateUser({ email: normalizeEmail(claims.email), googleSub: String(claims.sub), name: claims.given_name || '' });
    startSession(res, user.id, 'google');
    res.redirect(302, `${ret}?signed_in=google`);
  } catch (e) {
    console.error('[sign-in] Google sign-in failed:', e.message);
    res.redirect(302, `${ret}?signin_error=google`);
  }
}));

authRouter.post('/auth/logout', sameOrigin, (req, res) => {
  const u = sessionUser(req);
  if (u) getDb().prepare('DELETE FROM sessions WHERE token_hash = ?').run(u.tokenHash);
  res.clearCookie(SESSION_COOKIE, cookieOpts());
  res.json({ ok: true });
});

// Signed-out visitors get { user: null } (not an error) so the browser console stays clean.
authRouter.get('/account', (req, res) => {
  const u = sessionUser(req, res);
  res.set('Cache-Control', 'no-store');
  res.json(u ? accountPayload(u) : { user: null });
});

authRouter.put('/account/data', sameOrigin, rateLimit('account-data', 600, 3600_000), requireUser, (req, res) => {
  const { profile, appearance, appearanceUpdatedAt } = req.body || {};
  const db = getDb();
  db.prepare('INSERT INTO user_data (user_id) VALUES (?) ON CONFLICT(user_id) DO NOTHING').run(req.user.id);
  if (profile && typeof profile === 'object') {
    const p = sanitizeProfile(profile);
    p.updatedAt = clientTime(p.updatedAt);
    db.prepare('UPDATE user_data SET profile_json = ?, profile_updated_at = ? WHERE user_id = ?').run(JSON.stringify(p), p.updatedAt, req.user.id);
  }
  if (appearance && typeof appearance === 'object') {
    db.prepare('UPDATE user_data SET appearance_json = ?, appearance_updated_at = ? WHERE user_id = ?')
      .run(JSON.stringify(sanitizeAppearance(appearance)), clientTime(appearanceUpdatedAt), req.user.id);
  }
  res.json({ ok: true });
});

// Other parts of the site that keep data without a direct link to the account (anonymous reviews) add a
// clean-up here; each gets the account id just before the account is deleted.
export const onAccountDelete = [];

authRouter.delete('/account', sameOrigin, requireUser, (req, res) => {
  const db = getDb();
  for (const fn of onAccountDelete) fn(req.user.id);
  db.prepare('DELETE FROM login_codes WHERE email = ?').run(req.user.email);
  db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id); // sessions and synced data go with it
  res.clearCookie(SESSION_COOKIE, cookieOpts());
  res.json({ ok: true });
});

// Tidy up expired sessions and codes every few hours.
setInterval(() => {
  try {
    const db = getDb(), now = nowIso();
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
    db.prepare('DELETE FROM login_codes WHERE expires_at < ?').run(now);
  } catch { /* database closed during shutdown */ }
}, 6 * 3600_000).unref();
