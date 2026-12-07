// O*NET Web Services keyword search (U.S. Department of Labor, Employment and Training Administration).
// It knows what people mean by everyday words ("help animals" → Animal Caretakers, "cybersecurity" →
// Information Security Analysts), which a word match can't. Only used when ONET_API_KEY is set; free key:
// https://services.onetcenter.org/developer/signup. Terms: show the O*NET credit near the results (the pages
// do), don't change what O*NET says, and register the site's address with O*NET before it goes public.
//
// Any problem (no key, slow, refused, daily limit) → null, and the site's own search answers alone.
import { config } from '../config.js';
import { request } from '../http.js';

const BASE = 'https://api-v2.onetcenter.org';
export const ONET_TOP = 10;            // O*NET's best matches; further down its list they get loose
const CACHE_MAX = 2000, CACHE_MS = 24 * 3600_000;
const DAILY_CAP = 45_000;              // O*NET allows 50,000 a day; stay under it
const DEADLINE_MS = 3500;              // a search waits at most this long for O*NET

const cache = new Map();               // keyword → { at, codes }
const inflight = new Map();
let pausedUntil = 0, day = '', used = 0, warned = false;

export const onetSearchOn = () => !!config.keys.onetKey;

/** Forget cached answers and pauses (tests). */
export function resetOnetSearch() { cache.clear(); inflight.clear(); pausedUntil = 0; day = ''; used = 0; warned = false; }

/**
 * The O*NET codes O*NET's keyword search returns for `keyword`, best first (at most ONET_TOP), or null when
 * O*NET can't be asked right now.
 */
export async function onetKeywordSearch(keyword) {
  const key = String(keyword || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!config.keys.onetKey || key.replace(/[^a-z0-9]/g, '').length < 3) return null;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.codes;
  if (inflight.has(key)) return inflight.get(key);
  if (Date.now() < pausedUntil) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; used = 0; }
  if (used >= DAILY_CAP) return null;
  used++;

  const ask = (async () => {
    try {
      const r = await request(`${BASE}/online/search?keyword=${encodeURIComponent(key)}&start=1&end=${ONET_TOP}`, {
        headers: { 'X-API-Key': config.keys.onetKey }, timeoutMs: DEADLINE_MS, retries: 0, as: 'json',
      });
      const codes = (Array.isArray(r?.occupation) ? r.occupation : []).map(o => o?.code).filter(c => /^\d{2}-\d{4}\.\d{2}$/.test(c || '')).slice(0, ONET_TOP);
      if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
      cache.set(key, { at: Date.now(), codes });
      return codes;
    } catch (e) {
      // A wrong key or the daily limit won't fix itself in a second: stop asking for a while.
      const s = e.status;
      pausedUntil = Date.now() + (s === 401 || s === 403 ? 3600_000 : s === 429 ? 600_000 : 60_000);
      if (!warned || s === 401 || s === 403) {
        warned = true;
        console.warn(`O*NET search unavailable (${s === 401 || s === 403 ? 'the O*NET key was refused; check ONET_API_KEY' : e.message}); using TerpLaunch's own career search for now.`);
      }
      return null;
    } finally { inflight.delete(key); }
  })();
  inflight.set(key, ask);
  // Never keep a student waiting on O*NET: past the deadline, answer without it (the reply still gets cached).
  return Promise.race([ask, new Promise(r => setTimeout(() => r(null), DEADLINE_MS + 250).unref?.())]);
}
