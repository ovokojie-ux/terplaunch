// Loose keyword search for lists people browse (campus events, clubs, the jobs board).
//   const ok = keywordMatcher('accounting or sales');  ok('Meet the Big Four accountants') → true
// - Each word matches by its root, so "accounting" finds "accountant" and "accounts".
// - A few career topics also match their everyday names ("accounting" finds "CPA" and "audit").
// - "or", a comma or "|" separates alternatives: any one of them is enough.
// - Within one alternative, every word has to be there ("data science" needs both).
// - Little words ("events about", "something with") are ignored.

const STOP = new Set(['a', 'an', 'and', 'the', 'of', 'for', 'to', 'in', 'on', 'at', 'with', 'about', 'event', 'events', 'something', 'stuff', 'things', 'thing', 'related', 'anything', 'any', 'some', 'i', 'want', 'go', 'like', 'that', 'has', 'do', 'is']);
const SUFFIXES = ['ancies', 'ancy', 'ance', 'ants', 'ant', 'ings', 'ing', 'ists', 'ist', 'isms', 'ism', 'ers', 'er', 'ions', 'ion', 'ies', 'ied', 'es', 'ed', 'al', 's', 'y'];

/** The root of a word: "accounting" → "account", "sales" → "sale", "consultants" → "consult". One ending only. */
export function stem(word) {
  const w = String(word).toLowerCase();
  for (const suf of SUFFIXES) if (w.endsWith(suf) && w.length - suf.length >= 4) return w.slice(0, -suf.length);
  return w;
}

// Topics and other words people use for the same thing. Only obvious, everyday equivalents.
// Keyed by a plain word; looked up by its root, so "accountant" and "accounting" share a topic.
export const TOPICS = {
  accounting: ['cpa', 'audit', 'tax', 'bookkeep', 'big four', 'big 4'],
  sales: ['selling', 'business development', 'account executive', 'sdr'],
  marketing: ['advertis', 'brand', 'social media', 'seo'],
  finance: ['financial', 'invest', 'bank', 'fintech', 'wall street', 'trading'],
  financial: ['finance', 'invest', 'bank', 'fintech'],
  consulting: ['consultant', 'case interview', 'advisory'],
  computer: ['coding', 'programming', 'software', 'developer'],
  software: ['coding', 'programming', 'developer'],
  coding: ['programming', 'software', 'hackathon', 'developer', 'code'],
  programming: ['coding', 'software', 'developer'],
  data: ['analytic', 'machine learning', 'statistic', 'sql'],
  cybersecurity: ['cyber', 'security', 'infosec', 'capture the flag', 'ctf'],
  health: ['medic', 'nurs', 'clinic', 'pre-med', 'public health'],
  medicine: ['medic', 'health', 'clinic', 'pre-med', 'physician'],
  medical: ['medicine', 'health', 'clinic', 'pre-med', 'physician'],
  law: ['legal', 'pre-law', 'attorney', 'lsat'],
  research: ['lab', 'undergraduate research'],
  career: ['job', 'intern', 'recruit', 'hiring', 'resume', 'interview', 'networking', 'career fair'],
  job: ['career', 'intern', 'recruit', 'hiring'],
  internship: ['intern', 'co-op', 'summer analyst', 'summer associate'],
  resume: ['cv', 'cover letter'],
  networking: ['career fair', 'mixer', 'meet the', 'employer'],
  food: ['free food', 'pizza', 'snack', 'lunch', 'dinner', 'breakfast'],
  design: ['ux', 'ui', 'graphic', 'figma'],
  engineering: ['engineer', 'robotic', 'mechanical', 'electrical', 'civil'],
  entrepreneurship: ['entrepreneur', 'startup', 'start-up', 'founder', 'pitch'],
  startup: ['entrepreneur', 'start-up', 'founder', 'pitch'],
  government: ['federal', 'public service', 'policy', 'agency'],
  policy: ['government', 'public service', 'advocacy'],
};
const TOPIC_BY_ROOT = new Map(Object.entries(TOPICS).map(([k, v]) => [stem(k), v]));

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Long roots match the start of a word ("account" → accountant). Short ones must be the whole word, so "law"
// doesn't find "lawn"; a plural is fine.
const wordRe = w => new RegExp(`(^|[^a-z0-9])${esc(w)}${w.length <= 4 && /[a-z]$/.test(w) ? '(s|es)?(?![a-z])' : ''}`);

/** The words to look for, as alternatives: [[{word, root, also}], ...]. Exposed so pages can show them. */
export function parseQuery(query) {
  return String(query || '').toLowerCase().split(/\s+or\s+|,|\|/)
    .map(alt => alt.replace(/[^a-z0-9+#&' -]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w)).slice(0, 8)
      .map(word => { const root = stem(word); return { word, root, also: TOPIC_BY_ROOT.get(root) || [] }; }))
    .filter(alt => alt.length);
}

/** A function that says whether a piece of text matches the query. An empty query matches everything. */
export function keywordMatcher(query) {
  const alts = parseQuery(query).map(alt => alt.map(t => [wordRe(t.root), ...t.also.map(wordRe)]));
  if (!alts.length) return () => true;
  return text => {
    const t = String(text || '').toLowerCase();
    return alts.some(alt => alt.every(res => res.some(re => re.test(t))));
  };
}
