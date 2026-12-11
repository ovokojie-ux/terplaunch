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
  // Campus life (asked Dec 11: search should know what an event is about, not just its exact words)
  music: ['concert', 'band', 'choir', 'orchestra', 'a cappella', 'jazz', 'recital', 'open mic'],
  art: ['arts', 'gallery', 'exhibit', 'painting', 'drawing', 'studio', 'museum'],
  dance: ['ballet', 'hip hop', 'salsa', 'choreograph'],
  theater: ['theatre', 'musical', 'improv', 'acting'],
  film: ['movie', 'screening', 'cinema', 'documentary'],
  sports: ['sport', 'game', 'tournament', 'intramural', 'athletic', 'fitness', 'soccer', 'basketball', 'football', 'volleyball'],
  fitness: ['workout', 'yoga', 'gym', 'exercise', 'wellness'],
  wellness: ['mental health', 'stress', 'mindful', 'meditat', 'yoga', 'counsel', 'self-care'],
  volunteer: ['volunteering', 'service', 'community service', 'nonprofit', 'charity', 'donat'],
  service: ['volunteer', 'community service', 'nonprofit'],
  environment: ['sustainab', 'climate', 'recycl', 'nature', 'garden'],
  sustainability: ['sustainab', 'climate', 'environment', 'recycl'],
  culture: ['cultural', 'heritage', 'international', 'diversity', 'festival'],
  diversity: ['inclusion', 'equity', 'multicultural', 'heritage', 'identity'],
  international: ['global', 'study abroad', 'culture', 'exchange'],
  religion: ['faith', 'church', 'bible', 'muslim', 'jewish', 'hillel', 'christian', 'prayer', 'spiritual'],
  faith: ['religio', 'church', 'bible', 'prayer', 'spiritual', 'ministry'],
  writing: ['writer', 'poetry', 'author', 'essay', 'journal', 'literary'],
  journalism: ['news', 'reporting', 'media', 'press', 'reporter'],
  politics: ['political', 'election', 'vote', 'government', 'debate', 'policy'],
  science: ['scien', 'biology', 'chemistry', 'physics', 'lab', 'research', 'stem'],
  biology: ['bio', 'life science', 'genetic', 'ecology'],
  chemistry: ['chem'],
  math: ['mathematic', 'statistic', 'calculus'],
  psychology: ['psych', 'mental health', 'behavior'],
  education: ['teach', 'tutor', 'school'],
  gaming: ['video game', 'esports', 'game night', 'board game'],
  game: ['gaming', 'esports', 'game night'],
  social: ['mixer', 'meet and greet', 'game night', 'party', 'hangout', 'social'],
  leadership: ['leader', 'officer', 'student government', 'mentor'],
  scholarship: ['funding', 'grant', 'fellowship', 'award'],
  abroad: ['study abroad', 'international', 'exchange'],
};
// Phrases people type as one idea (event search only: keywordScorer). Looked up whole before the words are split, so "computer science" finds
// a coding night even when the words "computer" and "science" aren't both there.
export const PHRASES = {
  'computer science': ['computer', 'coding', 'programming', 'software', 'developer', 'hackathon', 'cmsc', 'cs club', 'artificial intelligence', 'machine learning'],
  'data science': ['machine learning', 'analytic', 'statistic', 'python', 'sql'],
  'artificial intelligence': ['ai', 'machine learning', 'neural', 'llm'],
  'machine learning': ['ai', 'artificial intelligence', 'neural', 'data science'],
  'mental health': ['wellness', 'stress', 'counsel', 'mindful', 'meditat', 'self-care'],
  'free food': ['food', 'pizza', 'snack', 'lunch', 'dinner', 'breakfast', 'refreshment'],
  'study abroad': ['abroad', 'international', 'exchange'],
  'grad school': ['graduate school', 'graduate program', 'phd', 'master', 'gre'],
  'graduate school': ['grad school', 'graduate program', 'phd', 'master', 'gre'],
  'pre med': ['pre-med', 'medical school', 'mcat', 'health', 'physician', 'clinic'],
  'pre-med': ['pre med', 'medical school', 'mcat', 'health', 'physician', 'clinic'],
  'pre law': ['pre-law', 'law school', 'lsat', 'legal', 'attorney'],
  'pre-law': ['pre law', 'law school', 'lsat', 'legal', 'attorney'],
  'career fair': ['fair', 'employer', 'recruit', 'hiring', 'networking'],
  'public health': ['health', 'epidemiolog', 'community health'],
  'social justice': ['justice', 'equity', 'activism', 'advocacy', 'diversity'],
  'climate change': ['climate', 'sustainab', 'environment'],
};
const TOPIC_BY_ROOT = new Map(Object.entries(TOPICS).map(([k, v]) => [stem(k), v]));

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Long roots match the start of a word ("account" → accountant). Short ones must be the whole word, so "law"
// doesn't find "lawn"; a plural is fine.
const wordRe = w => new RegExp(`(^|[^a-z0-9])${esc(w)}${w.length <= 4 && /[a-z]$/.test(w) ? '(s|es)?(?![a-z])' : ''}`);

/** The words to look for, as alternatives: [[{word, root, also}], ...]. Exposed so pages can show them. */
export function parseQuery(query, { phrases = false } = {}) {
  return String(query || '').toLowerCase().split(/\s+or\s+|,|\|/)
    .map(alt => {
      const words = alt.replace(/[^a-z0-9+#&' -]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w)).slice(0, 8);
      const phrase = words.join(' ');
      if (phrases && words.length > 1 && PHRASES[phrase]) return [{ word: phrase, root: phrase, also: PHRASES[phrase] }];
      return words.map(word => { const root = stem(word); return { word, root, also: TOPIC_BY_ROOT.get(root) || [] }; });
    })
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

// The whole word a pattern matched in a text ("mindful" → "mindfulness"), to quote it back.
function wordAt(re, text) {
  const m = re.exec(text);
  if (!m) return '';
  const start = m.index + m[1].length;
  return (/^[a-z0-9][a-z0-9'-]*(?: [a-z0-9][a-z0-9'-]*)?/.exec(text.slice(start))?.[0] || '').split(' ').slice(0, re.source.includes(' ') ? 2 : 1).join(' ');
}

/**
 * How well a thing matches the query, for ranking: fields is { title, org, tags, body } (any can be missing).
 * Your own words count more than related ones, and the title counts more than the description.
 * -> { score (0 = no match), why: 'the title says “coding”' }
 */
export function keywordScorer(query) {
  const alts = parseQuery(query, { phrases: true }).map(alt => alt.map(t => ({ t, own: wordRe(t.root), also: t.also.map(w => [w, wordRe(w)]) })));
  if (!alts.length) return () => ({ score: 1, why: '' });
  const WEIGHT = { title: 3, tags: 2, org: 2, body: 1 };
  const SAYS = { title: 'the title says', tags: 'it’s tagged', org: 'the group’s name says', body: 'the description says' };
  const MENTIONS = { title: 'the title mentions', tags: 'it’s tagged', org: 'the group’s name mentions', body: 'the description mentions' };
  return fields => {
    const f = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, String(v || '').toLowerCase()]));
    let best = { score: 0, why: '' };
    for (const alt of alts) {
      let score = 0, why = '', ok = true;
      for (const { t, own, also } of alt) {
        let termBest = 0, termWhy = '';
        for (const [k, w] of Object.entries(WEIGHT)) {
          if (!f[k]) continue;
          if (own.test(f[k]) && w > termBest) { termBest = w; termWhy = `${SAYS[k]} “${t.word}”`; }
          const hit = also.find(([, re]) => re.test(f[k]));
          if (hit && w * 0.6 > termBest) { termBest = w * 0.6; termWhy = `${MENTIONS[k]} “${wordAt(hit[1], f[k]) || hit[0]}” (related to “${t.word}”)`; }
        }
        if (!termBest) { ok = false; break; }
        score += termBest;
        why ||= termWhy;
      }
      if (ok && score > best.score) best = { score, why };
    }
    return best;
  };
}
