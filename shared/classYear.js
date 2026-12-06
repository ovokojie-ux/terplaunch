// Who can apply to a job or internship (class years, graduation date, minimum GPA), read from the posting's
// own words, and whether that's you. Nothing is guessed: when a posting doesn't say, we say it doesn't say.
//
//   const who = whoCanApply(title + '\n' + description);  → { years, all, gradFrom, gradTo, gpa, gradOnly, said } | null
//   const me = myYear({ stage, gradTerm, now });          → { year: 0 (high school) … 4 (senior), 5 (graduated) | null, grad }
//   const fit = yearFit(who, { ...me, gpa }, { level });   → { status, tag, text, applyIn, firstYear }
//
// Class years are counted as "your year right now, while you apply". A "rising junior" is a sophomore now.

const MONTH = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, spring: 5, summer: 8, fall: 12, autumn: 12, winter: 12 };
const MONTH_NAMES = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const YEAR_NAMES = ['high school student', 'freshman', 'sophomore', 'junior', 'senior', 'graduate'];
const YEAR_PLURAL = ['high school students', 'freshmen', 'sophomores', 'juniors', 'seniors', 'graduates'];

/** "May 2030", "Spring 2030", "Dec. 2029", "2030", "Graduated 2025" → { y, m, done? } */
export function parseTerm(s) {
  const t = String(s || '').toLowerCase();
  if (/graduated/.test(t)) { const y = +(t.match(/20\d\d/) || [])[0]; return y ? { y, m: 5, done: true } : null; }
  const m = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|spring|summer|fall|autumn|winter)[a-z]*\.?,?\s*(20\d\d)\b/);
  if (m) return { y: +m[2], m: MONTH[m[1]] };
  const y = t.match(/\b(20\d\d)\b/);
  return y ? { y: +y[1], m: 5 } : null;
}
const ord = t => t.y * 12 + t.m;
const fmtTerm = t => `${MONTH_NAMES[t.m]} ${t.y}`;
/** The school year (named by the spring it ends in) a graduation date belongs to. December 2029 → 2030. */
const schoolYearOf = t => (t.m > 8 ? t.y + 1 : t.y);
/** The school year we're in now. From June on, students count as their next year ("rising"). */
export const schoolYearNow = (now = new Date()) => (now.getMonth() >= 5 ? now.getFullYear() + 1 : now.getFullYear());

/** Your class year now, from your expected graduation (Me page, or your resume). */
export function myYear({ stage = '', gradTerm = '', now = new Date() } = {}) {
  if (stage === 'hs') return { year: 0, grad: parseTerm(gradTerm) };
  const grad = parseTerm(gradTerm);
  if (!grad) return { year: stage === 'grad' ? 5 : null, grad: null };
  const left = schoolYearOf(grad) - schoolYearNow(now);
  if (grad.done || left < 0) return { year: 5, grad };
  const year = 4 - left;
  return { year: year >= 1 ? year : stage === 'umd' ? 1 : 0, grad };
}

// ---------------------------------------------------------------- reading a posting
const YWORD = '(?:freshm[ae]n|sophomores?|juniors?|seniors?|(?:first|second|third|fourth)[- ]years?)';
const SEQ = `${YWORD}(?:\\s*(?:,\\s*(?:and|or)?|\\/|&|and|or)\\s*${YWORD})*`;
const yearOf = w => {
  const x = w.toLowerCase();
  if (/fresh|first/.test(x)) return 1;
  if (/soph|second/.test(x)) return 2;
  if (/junior|third/.test(x)) return 3;
  return 4;
};
const wordsIn = seq => seq.match(new RegExp(YWORD, 'gi')) || [];
const STUDENT_TAIL = /^\s*(?:(?:class\s+)?standing|students?|undergrad\w*|(?:college|university|undergraduate)\s+students?|level\s+students?|year\s+students?|in college|majoring|pursuing|enrolled|who\b|graduating|or (?:above|higher|beyond|later)|and (?:above|up|higher))/i;
const MIN_TAIL = /^\s*(?:(?:class\s+)?standing\s+)?(?:or|and)\s+(?:above|higher|beyond|later|up)\b/i;
const YEAR_PREFIX = /(?:current(?:ly)?(?:\s+enrolled)?(?:\s+as)?|open (?:only )?to|must be (?:a|an)|enrolled as (?:a|an)|available to|eligible:?|for|at least (?:a|an)?)\s+(?:(?:undergraduate|college|university)\s+)?$/i;
const TERM = '(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|spring|summer|fall|autumn|winter)[a-z]*\\.?,?\\s+)?20\\d\\d';
const termRange = s => {
  const t = parseTerm(s);
  if (!t) return null;
  // A year by itself ("class of 2028", "New Grad 2027") covers that year's December, May and August graduates.
  return /[a-z]/i.test(s) ? { from: t, to: t } : { from: { y: t.y - 1, m: 12 }, to: { y: t.y, m: 8 } };
};
const sentenceAround = (text, i, len) => {
  const start = Math.max(text.lastIndexOf('\n', i) + 1, text.lastIndexOf('. ', i) + 2, 0);
  let end = text.slice(i + len).search(/\.(?=\s|$)|\n/); // a sentence ends at ". ", not at the dot in "3.0"
  end = end < 0 ? text.length : i + len + end + 1;
  return text.slice(start, end).trim().replace(/^[•\-*·\s]+/, '').slice(0, 200);
};

/** The minimum GPA a posting asks for, or null. */
export function parseGpa(text = '') {
  const m = String(text).match(/(?:minimum|min\.?|cumulative|overall)?\s*gpa\s*(?:of|:)?\s*(\d\.\d{1,2})|(\d\.\d{1,2})\s*(?:\/\s*4\.0\s*)?(?:cumulative\s*|minimum\s*|or (?:higher|above|better)\s*)?gpa/i) || [];
  const g = m.slice(1).find(Boolean);
  return g && +g > 0 && +g <= 4.5 ? parseFloat(g) : null;
}

export function whoCanApply(raw = '') {
  let text = String(raw).slice(0, 20000);
  const years = new Set();
  const said = [];
  const quote = [];
  let all = false, gradFrom = null, gradTo = null, gradOnly = false;
  const note = (m, label, src = text) => { said.push(label || m[0].trim()); quote.push(sentenceAround(src, m.index, m[0].length)); };

  // "rising juniors and seniors" → sophomores and juniors now
  for (const m of text.matchAll(new RegExp(`\\brising\\s+(${SEQ})`, 'gi'))) {
    for (const w of wordsIn(m[1])) years.add(yearOf(w) - 1);
    note(m);
  }
  const rest = text.replace(new RegExp(`\\brising\\s+(${SEQ})`, 'gi'), s => ' '.repeat(s.length));

  // "open to sophomores and juniors", "junior standing or above", "first- and second-year students"
  const norm = rest.replace(/\b(first|second|third|fourth)-\s*(and|or)\s+/gi, '$1-year $2 '); // "first- and second-year"
  for (const m of norm.matchAll(new RegExp(SEQ, 'gi'))) {
    const ws = wordsIn(m[0]);
    const before = norm.slice(Math.max(0, m.index - 40), m.index);
    const after = norm.slice(m.index + m[0].length, m.index + m[0].length + 40);
    const plural = ws.length >= 2 && ws.every(w => /s$|men$/i.test(w));
    if (!(YEAR_PREFIX.test(before) || STUDENT_TAIL.test(after) || plural)) continue; // "Senior Software Engineer", "senior and junior engineers"
    const minTail = after.match(MIN_TAIL)?.[0] || '';
    if (/\bat least\s+(?:a|an)?\s*$/i.test(before) || minTail) {
      for (let y = Math.min(...ws.map(yearOf)); y <= 4; y++) years.add(y);
    } else for (const w of ws) years.add(yearOf(w));
    const label = `${/\bat least\s+(?:a|an)?\s*$/i.test(before) ? 'at least ' : ''}${m[0]}${minTail}${/^\s*(?:undergraduate\s+)?students?/i.test(after) ? ' students' : ''}`;
    note(m, label.replace(/\s+/g, ' ').trim(), norm);
  }

  // "completed at least one year of college", "completed your sophomore year"
  const done = rest.match(/\b(?:have\s+)?completed\s+(?:at least\s+)?(?:(one|two|three|1|2|3)\s+(?:full\s+)?(?:academic\s+)?years?|(?:your|their|the)?\s*(freshman|sophomore|junior|first|second|third)\s+year)\s+(?:of\s+(?:college|university|undergraduate|study|studies))?/i);
  if (done) {
    const n = { one: 1, two: 2, three: 3, 1: 1, 2: 2, 3: 3 }[(done[1] || '').toLowerCase()] || yearOf(done[2]);
    for (let y = n; y <= 4; y++) years.add(y);
    note(done);
  }

  if (/\b(?:all|any)\s+(?:class\s+|academic\s+)?(?:years|levels|class years)\b|\bstudents of all (?:class )?years\b|\bany year in school\b/i.test(rest)) {
    all = true;
    const m = rest.match(/\b(?:all|any)\s+(?:class\s+|academic\s+)?(?:years|levels|class years)\b|\bstudents of all (?:class )?years\b|\bany year in school\b/i);
    note(m);
  }

  // Graduation dates
  const between = text.match(new RegExp(`graduat\\w*(?:\\s+date)?\\s+(?:between|from)\\s+(${TERM})\\s+(?:and|to|through|-|–)\\s+(${TERM})`, 'i'));
  const inYear = text.match(new RegExp(`(?:\\bclass of|\\bnew grad(?:uate)?s?(?: class of)?|expected graduation(?: date)?(?:\\s*(?:of|in|:|-))?|graduat(?:ing|e|ion)(?: date)?\\s+(?:in|of))\\s+(${TERM})(?:\\s+(?:or|and|through|to|-|–)\\s+(${TERM}))?(\\s+or\\s+(?:later|after|earlier|before|sooner))?`, 'i'));
  const by = text.match(new RegExp(`(?:graduat\\w*(?:\\s+date)?|degree\\s+(?:completed|conferred)|bachelor['’]?s(?: degree)?\\s+(?:completed|conferred))\\s+(?:no later than|by|before|prior to)\\s+(${TERM})`, 'i'));
  const after = text.match(new RegExp(`graduat\\w*(?:\\s+date)?\\s+(?:after|no earlier than|on or after)\\s+(${TERM})`, 'i'));
  if (between) {
    const a = termRange(between[1]), b = termRange(between[2]);
    if (a && b) { gradFrom = a.from; gradTo = b.to; note(between); }
  } else if (inYear) {
    const a = termRange(inYear[1]), b = inYear[2] ? termRange(inYear[2]) : a;
    if (a && b) {
      const tail = (inYear[3] || '').toLowerCase();
      if (/later|after/.test(tail)) gradFrom = a.from;
      else if (/earlier|before|sooner/.test(tail)) gradTo = b.to;
      else { gradFrom = a.from; gradTo = b.to; }
      note(inYear);
    }
  }
  if (by && !gradTo) { const t = termRange(by[1]); if (t) { gradTo = t.to; note(by); } }
  if (after && !gradFrom) { const t = termRange(after[1]); if (t) { gradFrom = t.from; note(after); } }

  const gpa = parseGpa(text);
  if (gpa) { const i = text.search(/gpa/i); if (i >= 0) quote.push(sentenceAround(text, i, 3)); }

  if (/\b(?:currently\s+)?(?:pursuing|enrolled in)\s+(?:a\s+|an\s+)?(?:master['’]?s|ph\.?\s?d|doctoral|doctorate|mba|graduate degree|graduate program)\b/i.test(text)
    && !/\b(?:bachelor|undergrad|b\.\s?s\.|b\.\s?a\.)/i.test(text)) {
    gradOnly = true;
    const m = text.match(/\b(?:currently\s+)?(?:pursuing|enrolled in)\s+(?:a\s+|an\s+)?(?:master['’]?s|ph\.?\s?d|doctoral|doctorate|mba|graduate degree|graduate program)\b/i);
    note(m);
  }

  if (!years.size && !all && !gradFrom && !gradTo && !gpa && !gradOnly) return null;
  return {
    years: all ? [1, 2, 3, 4] : years.size ? [...years].filter(y => y >= 0 && y <= 4).sort() : null,
    all, gradFrom, gradTo, gpa, gradOnly,
    said: [...new Set(said)].slice(0, 3),
    quote: [...new Set(quote.filter(Boolean))].slice(0, 3),
  };
}

// ---------------------------------------------------------------- comparing it with you
const listWords = arr => (arr.length <= 1 ? arr.join('') : `${arr.slice(0, -1).join(', ')} and ${arr.at(-1)}`);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/** What a posting says about who can apply, in plain words. */
export function describeWho(who) {
  if (!who) return 'The posting doesn’t say which class years can apply.';
  const bits = [];
  if (who.all) bits.push('Open to all class years');
  else if (who.said?.length && who.years) bits.push(cap(who.said.filter(s => !/graduat|class of|new grad|gpa|pursuing|enrolled in|degree|bachelor/i.test(s))[0] || `${listWords(who.years.map(y => YEAR_PLURAL[y]))}`));
  if (who.gradFrom && who.gradTo) bits.push(ord(who.gradFrom) === ord(who.gradTo) ? `for students graduating in ${fmtTerm(who.gradFrom)}` : `for students graduating ${fmtTerm(who.gradFrom)} to ${fmtTerm(who.gradTo)}`);
  else if (who.gradTo) bits.push(`for students graduating by ${fmtTerm(who.gradTo)}`);
  else if (who.gradFrom) bits.push(`for students graduating ${fmtTerm(who.gradFrom)} or later`);
  if (who.gradOnly) bits.push('for graduate students (master’s or PhD)');
  if (who.gpa) bits.push(`GPA ${who.gpa.toFixed(1)} or higher`);
  return cap(bits.join('; '));
}

/**
 * status: 'open' (you can apply now) · 'notyet' (later in college) · 'past' (for students earlier than you)
 *         'gpa' (your GPA is under the minimum) · 'gradonly' · 'later' (a full-time job for after you graduate)
 *         'unknown' (the posting doesn't say) · 'nome' (we don't know your year)
 */
export function yearFit(who, me = {}, { level = null, now = new Date() } = {}) {
  const desc = describeWho(who);
  const fall = schoolYearNow(now) - 1; // this school year's fall
  const yr = me.year;
  const firstYear = !!(who?.all || who?.years?.includes(1));
  const base = { desc, firstYear, applyIn: null };
  if (yr == null) return { ...base, status: who ? 'nome' : 'unknown', tag: null, text: who ? `${desc}. Add your graduation date on the Me page to see if that’s you.` : desc };
  const you = YEAR_NAMES[yr];
  if (who?.gradOnly && yr <= 4) return { ...base, status: 'gradonly', tag: 'Grad students', text: `${desc}. You’re an undergraduate, so this one isn’t for you yet.` };
  if (who?.years && !who.years.includes(yr)) {
    const min = Math.min(...who.years);
    if (yr < min) {
      const applyIn = `Fall ${fall + (min - yr)}`;
      return { ...base, status: 'notyet', applyIn, tag: `Not yet for ${YEAR_PLURAL[yr]}`, text: `${desc}. You’re a ${you} now, so you can’t apply yet. If they run it again, you could apply around ${applyIn}.` };
    }
    return { ...base, status: 'past', tag: `For ${listWords(who.years.map(y => YEAR_PLURAL[y]))}`, text: `${desc}. It’s meant for students earlier in college than you.` };
  }
  if (me.grad && (who?.gradFrom || who?.gradTo)) {
    if (who.gradTo && ord(me.grad) > ord(who.gradTo)) {
      const applyIn = `Fall ${fall + Math.max(1, schoolYearOf(me.grad) - schoolYearOf(who.gradTo))}`;
      return { ...base, status: 'notyet', applyIn, tag: `Not yet for ${YEAR_PLURAL[yr]}`, text: `${desc}. You graduate ${fmtTerm(me.grad)}, so not this time. If they hire again, you could apply around ${applyIn}.` };
    }
    if (who.gradFrom && ord(me.grad) < ord(who.gradFrom)) return { ...base, status: 'past', tag: 'Later grads only', text: `${desc}. You graduate ${fmtTerm(me.grad)}, earlier than they want.` };
  }
  if (who?.gpa && me.gpa != null && me.gpa < who.gpa) return { ...base, status: 'gpa', tag: `GPA ${who.gpa.toFixed(1)}+`, text: `${desc}. Your GPA (${me.gpa}) is under their minimum.` };
  const gpaNote = who?.gpa && me.gpa == null ? ` It asks for a GPA of ${who.gpa.toFixed(1)} or higher.` : '';
  if (who?.years || who?.gradFrom || who?.gradTo) {
    const tag = firstYear && yr === 1 ? 'Open to freshmen' : yr === 0 ? null : `Open to ${YEAR_PLURAL[yr]}`;
    return { ...base, status: 'open', tag: tag || 'Open to you', text: `${desc}. That includes you (${you}).${gpaNote}` };
  }
  if (level && !['intern', 'unspecified'].includes(level) && yr <= 3) {
    return { ...base, status: 'later', tag: 'After you graduate', text: `A full-time job for people who have finished their degree.${me.grad ? ` You graduate ${fmtTerm(me.grad)}.` : ''} Internships are the way in before then.${gpaNote}` };
  }
  if (who?.gpa) return { ...base, status: 'open', tag: me.gpa != null ? `GPA ${who.gpa.toFixed(1)}+ ✓` : null, text: `${desc}.${me.gpa != null ? ` Your GPA (${me.gpa}) meets it.` : ' Add your GPA on the Me page to check.'} The posting doesn’t say which class years can apply.` };
  return { ...base, status: 'unknown', tag: null, text: 'The posting doesn’t say which class years can apply. Check with the employer if you’re early in college.' };
}

/** Statuses that mean "you can't apply to this one now". */
export const BLOCKED = new Set(['notyet', 'past', 'gradonly', 'gpa', 'later']);
