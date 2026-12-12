// Protections every request goes through. Each one is small and says what it stops.
import crypto from 'node:crypto';
import { config } from './config.js';
import { getDb } from './db.js';

/** Browser protections on every response. */
export function securityHeaders(req, res, next) {
  const https = config.publicUrl.startsWith('https://');
  res.set({
    // Only this site's own scripts run (no inline or injected scripts); nothing loads in a frame; no plugins.
    'Content-Security-Policy': [
      "default-src 'self'", "img-src 'self' data: https:", "style-src 'self' 'unsafe-inline'", "script-src 'self'",
      "worker-src 'self' blob:", "connect-src 'self'", "object-src 'none'", "frame-ancestors 'none'", "base-uri 'self'",
      "form-action 'self'", ...(https ? ['upgrade-insecure-requests'] : []),
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY', // older browsers that don't read frame-ancestors
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
    // Another site's window can't reach into this one, and other sites can't embed our files.
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    // Browsers that have been here once only ever use https (stops someone on café Wi-Fi from downgrading it).
    ...(https ? { 'Strict-Transport-Security': 'max-age=63072000; includeSubDomains' } : {}),
  });
  next();
}

/**
 * Requests that change something (POST, PUT, PATCH, DELETE) must come from this site's own pages: another site
 * can't make a visitor's browser submit a review, a report or a reminder. Their bodies must be JSON, which a
 * plain cross-site form can't send.
 */
export function sameSiteWrites(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const site = req.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return res.status(403).json({ error: 'Blocked a request from another site.' });
  const origin = req.get('origin');
  if (origin) {
    let host = null;
    try { host = new URL(origin).host; } catch { /* a mismatch */ }
    if (host !== req.get('host')) return res.status(403).json({ error: 'Blocked a request from another site.' });
  }
  if (+(req.get('content-length') || 0) > 0 && !req.is('application/json')) return res.status(415).json({ error: 'Send JSON.' });
  next();
}

/**
 * Guessing the admin password: after 8 wrong tries in 15 minutes from one address, that address waits 15 minutes
 * (also on a right guess, so a lucky try can't be told apart).
 */
const adminFails = new Map();
const ADMIN_WINDOW = 15 * 60_000, ADMIN_MAX = 8;
export function adminLocked(ip, now = Date.now()) {
  const fails = (adminFails.get(ip) || []).filter(t => now - t < ADMIN_WINDOW);
  adminFails.set(ip, fails);
  return fails.length >= ADMIN_MAX;
}
export function adminFailed(ip, now = Date.now()) {
  adminFails.set(ip, [...(adminFails.get(ip) || []).filter(t => now - t < ADMIN_WINDOW), now]);
}
setInterval(() => { const now = Date.now(); for (const [k, v] of adminFails) if (!v.some(t => now - t < ADMIN_WINDOW)) adminFails.delete(k); }, 600_000).unref();

/**
 * A random secret made once and kept in the database (codes sent by email are stored only as a hash mixed with it).
 * ADMIN_TOKEN used to stand in, with a fixed fallback anyone could read in the code when it wasn't set.
 */
const secrets = new Map();
export function appSecret(name, d = getDb()) {
  if (secrets.has(name)) return secrets.get(name);
  const read = () => d.prepare('SELECT value FROM app_secrets WHERE name = ?').get(name)?.value;
  if (!read()) d.prepare('INSERT OR IGNORE INTO app_secrets (name, value) VALUES (?, ?)').run(name, crypto.randomBytes(32).toString('hex'));
  const v = read();
  secrets.set(name, v);
  return v;
}

/** Errors no route caught: a short message, never a stack trace. A body that isn't valid JSON is the sender's mistake. */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'That request wasn’t valid JSON.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That’s too much to send at once.' });
  if (err.status && err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'Bad request.' });
  console.error('[error]', req.method, req.path, err);
  res.status(500).json({ error: 'Something went wrong on our side.' });
}

/** For people who find a security problem: where to tell us (the site's own report form). */
export function securityTxt(req, res) {
  const expires = new Date(Date.now() + 180 * 86400_000).toISOString().replace(/\.\d+Z$/, 'Z');
  res.type('text/plain').send([
    `Contact: ${config.publicUrl}/about`,
    `Expires: ${expires}`,
    'Preferred-Languages: en',
    `Canonical: ${config.publicUrl}/.well-known/security.txt`,
    '# TerpLaunch is a student project. Use "Report an issue" at the bottom of any page, choose "Something else",',
    '# and say it is a security problem. Please don\'t test against other people\'s accounts or data.',
    '',
  ].join('\n'));
}
