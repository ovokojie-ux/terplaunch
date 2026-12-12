// Isomorphic text helpers (browser + Node). No dependencies.

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', bull: '•', hellip: '…', middot: '·',
  trade: '™', reg: '®', copy: '©', eacute: 'é', egrave: 'è', ntilde: 'ñ', uuml: 'ü',
};

export function decodeEntities(s = '') {
  return String(s)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => safeChar(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => safeChar(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

function safeChar(code) {
  try { return String.fromCodePoint(code); } catch { return ''; }
}

/**
 * Convert job-board HTML into readable plain text while preserving
 * structure: headings become their own lines, list items become "• " bullets.
 * Greenhouse returns HTML that is itself entity-escaped, so decode first if needed.
 */
export function htmlToText(html = '') {
  let s = String(html || '');
  if (/&lt;\/?[a-z]/i.test(s) && !/<\/?[a-z]/i.test(s)) s = decodeEntities(s);
  s = s
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/(p|div|section|ul|ol|li|tr|table|h[1-6])>/gi, '\n')
    .replace(/<(h[1-6])[^>]*>/gi, '\n\n')
    .replace(/<(p|div|section|ul|ol|tr|table)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  s = decodeEntities(s);
  return s
    .replace(/\r/g, '')
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n• *\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function escapeHtml(s = '') {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function normalizeWhitespace(s = '') {
  return String(s).replace(/\s+/g, ' ').trim();
}

const STOP = new Set('a an and are as at be by for from has have in is it its of on or our that the their this to we will with you your who what when where which within across into about job role team work position candidate candidates'.split(' '));

export function tokenize(s = '', { keepStop = false } = {}) {
  return String(s).toLowerCase()
    .replace(/[^a-z0-9+#.\s/-]/g, ' ')
    .split(/[\s/]+/)
    .map(t => t.replace(/^[.-]+|[.-]+$/g, ''))
    .filter(t => t && (keepStop || !STOP.has(t)));
}

export function jaccard(a, b) {
  const A = a instanceof Set ? a : new Set(a);
  const B = b instanceof Set ? b : new Set(b);
  if (!A.size && !B.size) return 1;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

/** Word n-gram shingles for near-duplicate description detection. */
export function shingles(text, n = 4) {
  const toks = tokenize(text);
  const out = new Set();
  for (let i = 0; i + n <= toks.length; i++) out.add(toks.slice(i, i + n).join(' '));
  return out;
}

/** 64-bit SimHash as a hex string (two 32-bit halves) for cheap near-dupe lookups. */
export function simhash(text) {
  const v = new Array(64).fill(0);
  for (const sh of shingles(text, 3)) {
    const [h1, h2] = fnv2(sh);
    for (let i = 0; i < 32; i++) {
      v[i] += (h1 >>> i) & 1 ? 1 : -1;
      v[32 + i] += (h2 >>> i) & 1 ? 1 : -1;
    }
  }
  let a = 0, b = 0;
  for (let i = 0; i < 32; i++) {
    if (v[i] > 0) a |= (1 << i);
    if (v[32 + i] > 0) b |= (1 << i);
  }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

export function simhashDistance(x, y) {
  if (!x || !y) return 64;
  let d = 0;
  for (let i = 0; i < 16; i += 8) {
    let z = (parseInt(x.slice(i, i + 8), 16) ^ parseInt(y.slice(i, i + 8), 16)) >>> 0;
    while (z) { d += z & 1; z >>>= 1; }
  }
  return d;
}

function fnv2(str) {
  let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c; h1 = Math.imul(h1, 0x01000193);
    h2 ^= c; h2 = Math.imul(h2, 0x5bd1e995); h2 ^= h2 >>> 15;
  }
  return [h1 >>> 0, h2 >>> 0];
}

export function hashString(str) {
  const [a, b] = fnv2(String(str));
  return a.toString(36) + b.toString(36);
}

export function slugify(s = '') {
  return String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

export function truncate(s = '', n = 200) {
  s = String(s);
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), n - 20)).replace(/[,;:.\s]+$/, '') + '…';
}

export function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Split plain text into lines and identify bullet-ish lines. */
export function lines(text = '') {
  return String(text).split(/\n+/).map(l => l.trim()).filter(Boolean);
}

export function isBullet(line) {
  return /^([•·▪◦‣∙●○■□➢➤►\-–—*]|\d+[.)])\s+/.test(line);
}

export function stripBullet(line) {
  return line.replace(/^([•·▪◦‣∙●○■□➢➤►\-–—*]|\d+[.)])\s+/, '').trim();
}

export function timeAgo(dateLike, now = Date.now()) {
  const t = new Date(dateLike).getTime();
  if (!t) return '';
  const s = Math.round((now - t) / 1000);
  const future = s < 0;
  const a = Math.abs(s);
  const units = [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']];
  for (const [secs, name] of units) {
    if (a >= secs) {
      const n = Math.floor(a / secs);
      return future ? `in ${n} ${name}${n > 1 ? 's' : ''}` : `${n} ${name}${n > 1 ? 's' : ''} ago`;
    }
  }
  return future ? 'soon' : 'just now';
}

export function formatMoney(n) {
  if (n == null || isNaN(n)) return '';
  if (n >= 1000) return '$' + Math.round(n / 1000) + 'k';
  return '$' + Math.round(n);
}

const DATE_FORMATS = new Map();
/** One shared Intl.DateTimeFormat per locale and options. Making one is slow (a phone spends milliseconds on each);
 *  formatting with one is fast, so lists of dates reuse them. */
export function dateFormat(opts = {}, locale = 'en-US') {
  const key = locale + JSON.stringify(opts);
  let f = DATE_FORMATS.get(key);
  if (!f) DATE_FORMATS.set(key, (f = new Intl.DateTimeFormat(locale, opts)));
  return f;
}
