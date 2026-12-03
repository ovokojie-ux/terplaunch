// Polite HTTP client: per-host concurrency + spacing, timeouts, retries with backoff,
// and a clear error type so source-health dashboards can show what failed.
import dns from 'node:dns/promises';
import net from 'node:net';
import { config } from './config.js';

const hostState = new Map();
const PER_HOST_CONCURRENCY = 2;
const PER_HOST_SPACING_MS = 350;

export class HttpError extends Error {
  constructor(message, { status, url, body } = {}) {
    super(message);
    this.status = status; this.url = url; this.body = body;
  }
}

async function acquire(host) {
  let s = hostState.get(host);
  if (!s) { s = { active: 0, last: 0, queue: [] }; hostState.set(host, s); }
  if (s.active >= PER_HOST_CONCURRENCY) await new Promise(r => s.queue.push(r));
  s.active++;
  const wait = s.last + PER_HOST_SPACING_MS - Date.now();
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  s.last = Date.now();
  return () => { s.active--; const next = s.queue.shift(); if (next) next(); };
}

/**
 * fetchWithPolicy(url, { method, headers, body, timeoutMs, retries, redirect, json })
 * Returns the Response (not consumed) unless json/text option given.
 */
export async function request(url, opts = {}) {
  const { method = 'GET', headers = {}, body, timeoutMs = +(process.env.HTTP_TIMEOUT_MS || 20000), retries = +(process.env.HTTP_RETRIES ?? 2), redirect = 'follow', as } = opts;
  const host = new URL(url).host;
  let attempt = 0;
  for (;;) {
    const release = await acquire(host);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method, body, redirect, signal: ctrl.signal,
        headers: { 'User-Agent': config.userAgent + (config.crawlerContact ? ` ${config.crawlerContact}` : ''), Accept: as === 'json' ? 'application/json' : '*/*', ...headers },
      });
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        const ra = parseInt(res.headers.get('retry-after') || '0', 10);
        await sleep(Math.max(ra * 1000, 1000 * 2 ** attempt));
        attempt++;
        continue;
      }
      if (!as) return res;
      const text = await res.text();
      if (!res.ok) throw new HttpError(`HTTP ${res.status} for ${url}`, { status: res.status, url, body: text.slice(0, 500) });
      if (as === 'json') {
        try { return JSON.parse(text); } catch { throw new HttpError(`Invalid JSON from ${url}`, { status: res.status, url, body: text.slice(0, 200) }); }
      }
      return text;
    } catch (e) {
      if (e instanceof HttpError) throw e;
      if (attempt < retries) { await sleep(1000 * 2 ** attempt); attempt++; continue; }
      throw new HttpError(`${e.name === 'AbortError' ? 'Timeout' : 'Network error'} for ${url}: ${e.cause?.code || e.message}`, { url });
    } finally {
      clearTimeout(timer);
      release();
    }
  }
}

export const getJson = (url, opts = {}) => request(url, { ...opts, as: 'json' });
export const getText = (url, opts = {}) => request(url, { ...opts, as: 'text' });
export const postJson = (url, data, opts = {}) => request(url, { ...opts, method: 'POST', as: 'json', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });

export function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ---- SSRF-safe fetch for user-supplied URLs (job import by link) ----
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const l = ip.toLowerCase();
  return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80') || l.startsWith('::ffff:127.') || l.startsWith('::ffff:10.') || l.startsWith('::ffff:192.168.');
}

export async function assertPublicUrl(u) {
  const url = new URL(u);
  if (!/^https?:$/.test(url.protocol)) throw new Error('Only http(s) links are supported.');
  if (url.username || url.password) throw new Error('Links with credentials are not allowed.');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true }).catch(() => { throw new Error('That website could not be found.'); });
  if (!addrs.length || addrs.some(a => isPrivateIp(a.address))) throw new Error('That address is not allowed.');
  return url;
}

/** Follow redirects manually, re-validating every hop. Returns the final Response. */
export async function safePublicRequest(u, opts = {}, hops = 5) {
  let url = await assertPublicUrl(u);
  for (let i = 0; i <= hops; i++) {
    const res = await request(url.toString(), { ...opts, redirect: 'manual' });
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      url = await assertPublicUrl(new URL(res.headers.get('location'), url).toString());
      continue;
    }
    Object.defineProperty(res, 'finalUrl', { value: url.toString() });
    return res;
  }
  throw new Error('Too many redirects.');
}
