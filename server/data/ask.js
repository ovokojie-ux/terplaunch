// Ask-a-Terp (S2), free version: no AI. A question is answered only from the data this site already has:
// UMD's Schedule of Classes, the registrar's dates and AP/IB charts, the Career Center's fairs, majors and their
// four-year plans, and careers (O*NET, BLS pay, job outlook). Every answer names its source. When nothing in
// that data fits, the answer says so; nothing is guessed or made up.
//
// answer(q) → { q, answers: [card] }. A card: { kind, title, sub?, text?, facts: [{ label, value }],
//   rows?: [{ label, value, note? }], links: [{ label, href }], source: { name, url, when? } }
import { MAJORS, PROGRAMS_SOURCE } from '../../shared/umd.js';
import { plansFor } from '../../shared/fourYearPlans.js';
import { REQUIREMENTS } from '../../shared/data/requirements/index.js';
import { examList, lookup, plainAward, EXAM_CREDIT_SOURCE, AP_CHART, IB_CHART } from '../../shared/examCredit.js';
import { CAREER_FAIRS, FAIRS_SOURCE, weekdayOf } from '../../shared/data/careerFairs.js';
import { CLEARANCE_TIMES } from '../../shared/data/clearanceTimes.js';
import { PROGRAM_DESCRIPTIONS } from '../../shared/data/program-descriptions.js';
import { GEN_ED_TITLES } from '../../shared/requirements.js';
import { stem } from '../../shared/search.js';
import { getDb } from '../db.js';
import { getCourse, courseTerms } from './testudo.js';
import { courseGpa, courseUrl } from './planetterp.js';
import { allTermDates, DATES_PAGE } from './termDates.js';
import { searchCareers, getCareer, careersForMajor, jobNames } from './careers.js';

export const ASK_MAX = 200;

const lower = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/&/g, ' and ');
const wordsOf = s => lower(s).replace(/[^a-z0-9+#' ]+/g, ' ').replace(/'s\b/g, '').split(/\s+/).filter(Boolean);
const LITTLE = new Set('a an the and or of for to in on at with about is are was be do does did i me my im i\'m you your can could would should will what whats what\'s when where which who how much many get got take taking there it this that if from by as any some tell know need'.split(' '));
const content = s => wordsOf(s).filter(w => !LITTLE.has(w));
const money = n => (n == null ? null : `$${Math.round(n).toLocaleString('en-US')}`);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayText = iso => { const [y, m, d] = iso.split('-').map(Number); return `${weekdayOf(iso)}, ${MONTHS[m - 1]} ${d}, ${y}`; };
const spanText = (from, to) => (!to || to === from ? dayText(from) : `${dayText(from)} to ${dayText(to)}`);
const shortDate = iso => { const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
const time12 = hm => { const [h, m] = hm.split(':').map(Number); return `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'a.m.' : 'p.m.'}`; };

// ------------------------------------------------------------------ courses

const COURSE_RE = /\b([a-z]{4})\s?-?\s?(\d{3}[a-z]?)\b/gi;
const termName = term => { const m = /^(\d{4})(\d{2})$/.exec(String(term || '')); return m ? `${{ '01': 'Spring', '05': 'Summer', '08': 'Fall', 12: 'Winter' }[m[2]] || 'Term'} ${m[1]}` : ''; };

function courseCards(q, src) {
  // Only real department codes count, so "make 100k" isn't read as a course. Without the department
  // list (a new install), only codes typed in capitals ("CMSC131").
  const depts = src.depts();
  const real = m => (depts.size ? depts.has(m[1].toUpperCase()) : m[1] === m[1].toUpperCase());
  const ids = [...new Set([...q.matchAll(COURSE_RE)].filter(real).map(m => (m[1] + m[2]).toUpperCase()))].slice(0, 3);
  if (!ids.length) return [];
  const term = src.term();
  const label = term?.label || termName(term?.term);
  return ids.map(id => {
    const c = src.course(id);
    if (!c) {
      return { kind: 'course-missing', title: id, text: term ? `${id} isn’t in UMD’s Schedule of Classes for ${label}. It may not be offered that term, or the code may be different.` : 'This copy of the site hasn’t loaded UMD’s Schedule of Classes yet.',
        facts: [], links: [{ label: 'Search Testudo', href: 'https://app.testudo.umd.edu/soc/' }, { label: 'Course finder', href: '/plan/courses' }],
        source: { name: `UMD Schedule of Classes${label ? `, ${label}` : ''}`, url: 'https://app.testudo.umd.edu/soc/' } };
    }
    const facts = [{ label: 'Credits', value: String(c.credits ?? '') }];
    if (c.genEd?.length) facts.push({ label: 'Gen Ed', value: c.genEd.map(g => `${g} (${GEN_ED_TITLES[g] || g})`).join(', ') });
    for (const [k, v] of Object.entries(c.reqs || {})) facts.push({ label: k, value: String(v) });
    const sections = c.sections?.length || 0;
    facts.push({ label: `In ${label}`, value: sections ? `${sections} section${sections > 1 ? 's' : ''}, ${c.openSeats} open seat${c.openSeats === 1 ? '' : 's'} when last checked` : 'No sections listed' });
    const gpa = src.gpa(id);
    if (gpa != null) facts.push({ label: 'Average GPA', value: `${gpa.toFixed(2)} (PlanetTerp, unofficial)` });
    return { kind: 'course', title: `${c.id}: ${c.title}`, text: c.description || '', facts,
      links: [{ label: 'On Testudo', href: c.testudo }, { label: 'Grades on PlanetTerp', href: courseUrl(id) }, { label: 'Add to your schedule', href: `/plan/schedule?add=${encodeURIComponent(id)}` }],
      source: { name: `UMD Schedule of Classes, ${label}`, url: c.testudo, when: term?.fetchedAt ? `read ${shortDate(term.fetchedAt)}` : undefined } };
  });
}

// ------------------------------------------------------------------ AP and IB credit

// Everyday names for exams. Each maps a word people type to the words in the registrar's exam names.
const EXAM_WORDS = {
  calc: ['calculus'], bio: ['biology'], chem: ['chemistry'], psych: ['psychology'], gov: ['government'], govt: ['government'],
  apush: ['history', 'united', 'states'], ush: ['history', 'united', 'states'], us: ['united', 'states'], american: ['united', 'states'],
  euro: ['european'], apes: ['environmental', 'science'], enviro: ['environmental'], csa: ['computer', 'science', 'a'], csp: ['computer', 'science', 'principles'],
  lang: ['language'], lit: ['literature'], stats: ['statistics'], stat: ['statistics'], precalc: ['precalculus'], mech: ['mechanics'],
  em: ['electricity', 'magnetism'], 'e+m': ['electricity', 'magnetism'], comp: ['comparative'], macroeconomics: ['macro'], microeconomics: ['micro'],
  econ: ['economics'], aa: ['analysis', 'approaches'], ai: ['applications', 'interpretation'], math: ['math', 'mathematics'], maths: ['math', 'mathematics'],
  sci: ['science'], art: ['art', 'arts'], world: ['world'], hug: ['geography', 'human'], human: ['human'], seminar: ['seminar'], research: ['research'],
};
const EXAM_SKIP = new Set(['ap', 'ib', 'advanced', 'placement', 'international', 'baccalaureate', 'exam', 'exams', 'test', 'score', 'scored', 'credit', 'credits', 'worth', 'earn', 'counts', 'count', 'umd', 'umd\'s', 'hl', 'sl', 'higher', 'standard', 'level', 'give', 'gives', 'mean', 'means', 'out', 'five', 'four', 'three', 'two', 'one', 'seven', 'six']);
const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };

function examCards(q) {
  const ws = wordsOf(q);
  const kind = ws.includes('ib') || /international baccalaureate/.test(lower(q)) ? 'ib' : ws.includes('ap') || /advanced placement/.test(lower(q)) ? 'ap' : null;
  if (!kind) return null;
  const level = ws.includes('hl') || /higher level/.test(lower(q)) ? 'HL' : ws.includes('sl') || /standard level/.test(lower(q)) ? 'SL' : null;
  const asked = ws.filter(w => !EXAM_SKIP.has(w) && !LITTLE.has(w) && !/^\d+$/.test(w)).flatMap(w => EXAM_WORDS[w] || [w]);
  const digits = ws.filter(w => /^[1-7]$/.test(w)).map(Number).concat(ws.filter(w => NUMBER_WORDS[w]).map(w => NUMBER_WORDS[w]));
  const exams = examList(kind).map(e => {
    const tokens = wordsOf(`${e.name} ${e.subject || ''}`.replace(/[-/]/g, ' '));
    const hits = asked.filter(w => tokens.some(t => t === w || (w.length >= 4 && t.startsWith(w)))).length;
    const nameDigits = tokens.filter(t => /^[1-7]$/.test(t)).map(Number);
    return { e, hits: hits + (hits ? nameDigits.filter(d => digits.includes(d)).length : 0), size: tokens.length, nameDigits };
  }).filter(x => x.hits > 0 && asked.length);
  if (!exams.length) {
    return [{ kind: 'exam-missing', title: `${kind.toUpperCase()} credit`, text: asked.length ? `I couldn’t find a ${kind.toUpperCase()} exam called “${asked.join(' ')}” on UMD’s chart.` : `Which ${kind.toUpperCase()} exam? For example “AP Calculus BC 5”.`,
      facts: [], links: [{ label: 'Every exam on the AP and IB credit page', href: '/find/ap-credit' }], source: { name: 'UMD Registrar, Prior Learning Credit', url: EXAM_CREDIT_SOURCE.page, when: `checked ${shortDate(EXAM_CREDIT_SOURCE.checked)}` } }];
  }
  const best = Math.max(...exams.map(x => x.hits));
  const top = exams.filter(x => x.hits === best).sort((a, b) => a.size - b.size);
  // "Calculus BC" also matches "Calculus BC w/AB Subscore"; keep the closest name when one is a clear fit.
  const picks = top.filter(x => x.size === top[0].size).slice(0, 4).length === 1 ? [top[0]] : top.slice(0, 4);
  return picks.map(({ e, nameDigits }) => {
    // A digit that's part of the exam's name ("Physics 1") isn't the score.
    const left = [...digits];
    for (const d of nameDigits) { const i = left.indexOf(d); if (i >= 0) left.splice(i, 1); }
    const score = left.length ? left.at(-1) : null;
    const levels = kind === 'ib' ? (level && e.levels.includes(level) ? [level] : e.levels) : [null];
    const name = `${kind.toUpperCase()} ${e.name}${kind === 'ib' && e.subject && e.subject !== e.name ? ` (${e.subject})` : ''}`;
    const rows = [];
    for (const lv of levels) {
      const scores = score ? [score] : e.scores.slice().sort((a, b) => b - a);
      for (const s of scores) {
        const r = lookup({ kind, exam: e.id, score: s, level: lv });
        const p = plainAward(r);
        rows.push({ label: lv ? `${lv}, score of ${s}` : `Score of ${s}`, value: r.credits ? `${r.credits} credits. ${p.what}${p.genEd.length ? `. Gen Ed: ${p.genEd.map(g => g.name).join(', ')}` : ''}` : (r.award || 'No credit'), note: p.notes.join(' ') });
      }
    }
    return { kind: 'exam', title: score ? `${name}: a score of ${score}` : name, sub: `From UMD’s chart for ${(kind === 'ib' ? IB_CHART : AP_CHART).effective.replace(/^Exams/, 'exams')}. An estimate: the registrar decides when your scores arrive.`, facts: [], rows,
      links: [{ label: 'Add up all your exams', href: '/find/ap-credit' }], source: { name: 'UMD Registrar, Prior Learning Credit charts', url: EXAM_CREDIT_SOURCE.page, when: `checked ${shortDate(EXAM_CREDIT_SOURCE.checked)}` } };
  });
}

// ------------------------------------------------------------------ registrar dates

// What people ask about → the registrar's names for those dates. First match wins for each phrase.
const DATE_TOPICS = [
  { ask: /\bspring break\b/, name: /^Spring Break$/i, title: 'Spring break' },
  { ask: /\bfall break\b/, name: /^Fall Break$/i, title: 'Fall break' },
  { ask: /\bthanksgiving\b/, name: /^Thanksgiving Break$/i, title: 'Thanksgiving break' },
  { ask: /\bwinter break\b|\bchristmas break\b|\bholiday break\b/, name: /^Winter Break$/i, title: 'Winter break' },
  { ask: /\blabor day\b/, name: /^Labor Day$/i, title: 'Labor Day' },
  { ask: /\breading day\b/, name: /^Reading Day$/i, title: 'Reading Day' },
  { ask: /\bfinals?\b|\bfinal exams?\b|\bexam week\b/, name: /^Final exams$/i, title: 'Final exams' },
  { ask: /\bfinal grades?\b|\bgrades? (come out|posted|due|available)\b/, name: /final grades|transcripts available with .* grades/i, title: 'Final grades' },
  { ask: /\bmid-?terms? grades?\b/, name: /^Mid-term grades/i, title: 'Midterm grades' },
  { ask: /\bfirst day\b|\b(classes|class|school|semester) (start|starts|begin|begins)\b|\bstart of (classes|the semester)\b/, name: /^First day of classes$/i, title: 'First day of classes' },
  { ask: /\blast day of (classes|class|school)\b|\b(classes|class|semester) (end|ends)\b|\bend of (classes|the semester)\b/, name: /^Last day of classes$/i, title: 'Last day of classes' },
  { ask: /\bdrop\b|\bdropping\b/, name: /drop a course/i, title: 'Dropping a class' },
  { ask: /\bwithdraw/, name: /withdraw from all courses/i, title: 'Withdrawing from all classes' },
  { ask: /\bcancel(ing)?( my| your)?( registration)?\b/, name: /cancel registration/i, title: 'Canceling registration' },
  { ask: /\bwaitlist/, name: /waitlist/i, title: 'Waitlist' },
  { ask: /\bschedule adjustment\b|\badd (a )?class(es)?\b|\badding (a )?class/, name: /^Schedule adjustment period$/i, title: 'Adding and changing classes' },
  { ask: /\bschedule of classes\b|\bclass schedule (comes out|is out|available)\b/, name: /^Schedule of Classes available$/i, title: 'Schedule of Classes' },
  { ask: /\bregist(er|ration)\b/, name: /^(Registration appointment|Priority registration|Early registration|General registration)/i, title: 'Registration' },
  { ask: /\bapply (for|to) graduat|\bgraduation application\b|\bapply to graduate\b/, name: /^Last day to apply for .* graduation$/i, title: 'Applying to graduate' },
  { ask: /\bcommencement\b|\bgraduation\b|\bgraduate\b(?! student)/, name: /^(Commencement|Degree conferral date)$/i, title: 'Graduation', terms: 2 },
  { ask: /\btranscripts?\b/, name: /^Official transcripts available/i, title: 'Official transcripts' },
  { ask: /\bbreaks?\b|\bdays? off\b|\bno class(es)?\b|\bholidays?\b/, name: /\b(Break|Labor Day)\b/i, title: 'Days with no classes' },
];

function dateCards(q, src) {
  let text = lower(q);
  const topics = [];
  for (const t of DATE_TOPICS) {
    if (t.ask.test(text) && !topics.some(x => x.name.source === t.name.source)) { topics.push(t); text = text.replace(t.ask, ' '); }
  }
  // "breaks" alone shouldn't also list spring break twice.
  if (topics.length > 1) topics.splice(0, topics.length, ...topics.filter(t => t.title !== 'Days with no classes'));
  if (!topics.length) return [];
  // The term asked about, if any ("spring 2027", "next fall"); its name words were used up by "spring break".
  const tm = /\b(spring|summer|fall|winter)\b(?:\s*(?:semester|term))?\s*(20\d\d)?/.exec(text) || /\b(20\d\d)\b/.exec(text);
  const want = tm ? { season: /^\d/.test(tm[1]) ? null : tm[1], year: /^\d/.test(tm[1]) ? tm[1] : tm[2] || null } : null;
  const today = src.today();
  const terms = src.terms();
  const events = [];
  // Repeats count once, under the latest term that lists them: the registrar puts May's Commencement on the
  // Fall page too, and it belongs to Spring.
  const at = new Map();
  for (const t of [...terms].sort((a, b) => String(a.term).localeCompare(String(b.term)))) {
    for (const e of [...(t.events || []), ...(t.noClasses || [])]) {
      if (!e.from) continue;
      const k = `${e.name}|${e.from}`;
      if (at.has(k)) events.splice(at.get(k), 1, null);
      at.set(k, events.length);
      events.push({ ...e, to: e.to || e.from, term: t.term, label: t.label, fetchedAt: t.fetchedAt });
    }
  }
  for (let i = events.length - 1; i >= 0; i--) if (!events[i]) events.splice(i, 1);
  const fitsTerm = e => !want || ((!want.season || lower(e.label).startsWith(want.season)) && (!want.year || e.label.endsWith(want.year)));
  return topics.slice(0, 3).map(t => {
    const all = events.filter(e => t.name.test(e.name) && fitsTerm(e));
    // One term's worth: the term asked about, else the next term that still has one of these dates ahead.
    const ahead = all.filter(e => e.to >= today).sort((a, b) => a.from.localeCompare(b.from));
    const pick = want ? all.sort((a, b) => b.term.localeCompare(a.term)) : ahead.length ? ahead : all.sort((a, b) => b.from.localeCompare(a.from));
    if (!pick.length) {
      return { kind: 'date-missing', title: t.title, text: want ? `The registrar’s dates I have don’t include ${t.title.toLowerCase()} for ${[want.season, want.year].filter(Boolean).join(' ')}.` : `The registrar’s dates I have don’t include ${t.title.toLowerCase()}.`,
        facts: [], links: [{ label: 'Registrar’s dates and deadlines', href: DATES_PAGE }], source: { name: 'UMD Registrar, Registration Dates & Deadlines', url: DATES_PAGE } };
    }
    const inTerms = [...new Set(pick.map(e => e.term))].slice(0, want ? 1 : t.terms || 1);
    const label = inTerms.map(x => pick.find(e => e.term === x).label);
    const rows = pick.filter(e => inTerms.includes(e.term)).sort((a, b) => a.from.localeCompare(b.from))
      .map(e => ({ label: inTerms.length > 1 ? `${e.label}: ${e.name}` : e.name, value: spanText(e.from, e.to), note: e.note || '' }));
    const past = pick[0].to < today;
    return { kind: 'date', title: `${t.title}, ${label.join(' and ')}`, sub: !past ? '' : want ? 'This date has passed.' : 'This date has passed; the registrar hasn’t posted a later one yet.', facts: [], rows,
      links: [{ label: 'Get an email before it', href: '/me/reminders' }], source: { name: 'UMD Registrar, Registration Dates & Deadlines', url: DATES_PAGE, when: pick[0].fetchedAt ? `read ${shortDate(pick[0].fetchedAt)}` : undefined } };
  });
}

// ------------------------------------------------------------------ career fairs and clearances

function fairCards(q, src) {
  const text = lower(q);
  if (!/\b(career|job|internship|recruiting|hiring)\s+(fairs?|expos?|events?)\b|\bfairs?\b|\bexpo\b/.test(text)) return [];
  const asked = content(q).filter(w => !/^(career|careers|job|jobs|internship|internships|fair|fairs|expo|recruiting|hiring|event|events|next|umd|umd's|spring|upcoming|happen|happening)$/.test(w)).map(stem);
  const today = src.today();
  const named = asked.length ? CAREER_FAIRS.filter(f => asked.every(w => wordsOf(`${f.name} ${f.who}`).some(t => stem(t) === w || t.startsWith(w)))) : [];
  const list = (named.length ? named : CAREER_FAIRS).filter(f => !f.start || (f.end || f.start) >= today);
  const rows = list.sort((a, b) => (a.start || '9999').localeCompare(b.start || '9999')).map(f => ({
    label: f.name,
    value: f.start ? `${spanText(f.start, f.end)}${f.from ? `, ${time12(f.from)} to ${time12(f.to)}` : ''}` : 'Date not posted yet',
    note: [f.place, f.who, f.note].filter(Boolean).map(x => x.replace(/\.$/, '')).join('. ') + '.',
  }));
  return [{ kind: 'fairs', title: named.length ? 'That career fair' : `UMD career fairs, ${FAIRS_SOURCE.term}`, sub: named.length || !asked.length ? '' : 'I didn’t find a fair with that name, so here are all of them.',
    facts: [], rows, text: rows.length ? '' : 'The fairs I have have all happened. The Career Center posts the next semester’s fairs on its page.',
    links: [{ label: 'Which fairs fit you', href: '/plan/recruiting' }], source: { name: FAIRS_SOURCE.name, url: FAIRS_SOURCE.url, when: `read ${shortDate(FAIRS_SOURCE.read)}` } }];
}

function clearanceCards(q) {
  if (!/\bclearances?\b|\btop secret\b|\bbackground (check|investigation)s?\b/.test(lower(q))) return [];
  const c = CLEARANCE_TIMES;
  return [{ kind: 'clearance', title: 'How long a security clearance takes', sub: `Average days to finish the background investigation, ${c.quarter}. The whole process (forms, investigation, decision) takes longer.`,
    facts: [], rows: [
      { label: `Top Secret (${c.topSecret.tier} cases)`, value: `${c.topSecret.allCases} days on average`, note: `The fastest 90% took ${c.topSecret.fastest90} days. The government’s goal is ${c.topSecret.goal}.` },
      { label: `Secret (${c.secret.tier} cases)`, value: `${c.secret.allCases} days on average`, note: `The fastest 90% took ${c.secret.fastest90} days. The government’s goal is ${c.secret.goal}.` },
    ], text: `About ${c.startBeforeFinal}% of people start work before the final decision, on a preliminary one.`,
    links: [{ label: 'Recruiting calendar', href: '/plan/recruiting' }], source: { name: c.source, url: c.url, when: `read ${shortDate(c.read)}` } }];
}

// ------------------------------------------------------------------ majors

// Short names people use. Each must point at a real major id; anything else is dropped at load.
const MAJOR_WORDS = { cs: 'computer-science', compsci: 'computer-science', econ: 'economics', psych: 'psychology', bio: 'biological-sciences', biology: 'biological-sciences',
  'poli sci': 'government-and-politics', polisci: 'government-and-politics', 'info sci': 'information-science', infosci: 'information-science', kines: 'kinesiology',
  'mech e': 'mechanical-engineering', 'mechanical engineering': 'mechanical-engineering', 'aero': 'aerospace-engineering', 'comm': 'communication', chem: 'chemistry' };
const MAJOR_ID = new Map(MAJORS.map(m => [m.id, m]));
const MAJOR_NAMES = MAJORS.map(m => ({ m, re: new RegExp(`\\b${lower(m.name).replace(/[^a-z0-9 ]+/g, ' ').trim().replace(/\s+/g, '\\s+')}\\b`) }))
  .concat(Object.entries(MAJOR_WORDS).filter(([, id]) => MAJOR_ID.has(id)).map(([w, id]) => ({ m: MAJOR_ID.get(id), re: new RegExp(`\\b${w.replace(/\s+/g, '\\s+')}\\b`), short: true })));

function majorCards(q, src, { short = true } = {}) {
  const text = lower(q).replace(/[^a-z0-9 ]+/g, ' ');
  const hits = MAJOR_NAMES.filter(x => (short || !x.short) && x.re.test(text)).map(x => ({ ...x, len: x.re.source.length }));
  // The longest name wins where names overlap ("Computer Engineering" over "Engineering").
  const ids = [];
  for (const h of hits.sort((a, b) => b.len - a.len)) if (!ids.some(id => id === h.m.id || lower(MAJOR_ID.get(id).name).includes(lower(h.m.name)))) ids.push(h.m.id);
  return ids.slice(0, 2).map(id => {
    const m = MAJOR_ID.get(id);
    const c = src.majorCareers(id);
    const plans = plansFor(id);
    const facts = [{ label: 'College', value: m.college || '' }];
    if (m.lep) facts.push({ label: 'Admission', value: 'Limited Enrollment Program (extra requirements to get in or stay in)' });
    if (c?.umd?.earnings1yr) facts.push({ label: 'UMD grads earn', value: `${money(c.umd.earnings1yr)} a year, one year after graduating (middle value, ${c.umd.field}${c.umd.sharedWith?.length ? ', shared with similar majors' : ''})` });
    const rows = (c?.careers || []).slice(0, 5).map(x => ({ label: x.title, value: x.medianPay ? `${money(x.medianPay.annual)} a year` : 'Pay not reported', note: '' }));
    const links = [];
    if (m.url) links.push({ label: 'UMD’s page for this major', href: m.url });
    for (const p of (plans?.plans || []).slice(0, 2)) links.push({ label: p.label ? `Four-year plan: ${p.label}` : 'UMD’s four-year plan', href: p.url });
    links.push({ label: REQUIREMENTS[id] ? 'Plan your four years here' : 'Four-year plan', href: '/plan/four-year' }, { label: 'Compare majors', href: '/find/compare' });
    return { kind: 'major', title: `${m.name} major`, rowsTitle: rows.length ? 'Common jobs for this major (O*NET; typical pay in the U.S. from BLS)' : undefined, facts, rows, text: PROGRAM_DESCRIPTIONS[id] || '', textBy: PROGRAM_DESCRIPTIONS[id] ? 'UMD Admissions' : undefined,
      links, source: { name: 'UMD Admissions program list; jobs from O*NET; UMD earnings from College Scorecard', url: PROGRAMS_SOURCE.url } };
  });
}

// ------------------------------------------------------------------ careers

const CAREER_CUE = /\b(pay|pays|paid|salary|salaries|make|makes|making|earn|earns|income|wage|wages|outlook|demand|growing|growth|become|becoming|career|careers|how much)\b/;
const CAREER_SKIP = new Set('pay pays paid salary salaries make makes making earn earns income wage wages outlook demand growing growth become becoming career careers much average typical starting good job jobs field future year per hour hourly money maryland md us u.s. dc does do how most best highest lowest top least which kind kinds type types'.split(' '));

function careerCards(q, src, { cued, majorWords }) {
  const words = content(q).filter(w => !CAREER_SKIP.has(w) && !/^\$?\d/.test(w));
  if (!words.length) return [];
  // The major card already lists its jobs and their pay ("mechanical engineering salary").
  if (majorWords.size && words.every(w => majorWords.has(w))) return [];
  const same = (t, w) => t === w || stem(t) === stem(w);
  const named = (code, w) => src.jobNames(code).some(n => n.split(/[^a-z0-9+#]+/).some(t => same(t, w)));
  let list = src.careerSearch(words.join(' ')).results || [];
  if (cued) {
    // Every word has to be in one of the job's names, not just its description ("what jobs pay the most").
    list = list.filter(x => words.every(w => named(x.code, w)));
  } else {
    // Without "pay", "become" and the like, the words have to be a name of the job ("nurse"), not a field ("engineering").
    const phrase = words.join(' ');
    const forms = new Set([phrase, phrase.replace(/s$/, ''), phrase.replace(/es$/, ''), `${phrase}s`, `${phrase}es`]);
    list = list.filter(x => src.jobNames(x.code).some(n => forms.has(n)));
  }
  if (!list.length) return [];
  const c = src.career(list[0].code);
  if (!c) return [];
  const facts = [];
  if (c.pay?.us?.median) facts.push({ label: 'Typical pay, U.S.', value: `${money(c.pay.us.median)} a year (middle value)` });
  if (c.pay?.us?.p25 && c.pay?.us?.p75) facts.push({ label: 'Middle half earns', value: `${money(c.pay.us.p25)} to ${money(c.pay.us.p75)}` });
  if (c.pay?.md?.median) facts.push({ label: 'Maryland', value: `${money(c.pay.md.median)} a year` });
  if (c.pay?.dc?.median) facts.push({ label: 'Washington, DC area', value: `${money(c.pay.dc.median)} a year` });
  if (c.pay?.shared) facts.push({ label: 'Note', value: 'BLS reports this pay for a group of similar jobs.' });
  const o = c.outlook;
  if (o?.us?.percent != null) facts.push({ label: `Jobs, ${o.from} to ${o.to}`, value: `${o.us.percent > 0 ? '+' : ''}${o.us.percent}% in the U.S. (all jobs: ${o.allJobs?.us > 0 ? '+' : ''}${o.allJobs?.us}%), about ${o.us.openings.toLocaleString('en-US')} openings a year` });
  if (o?.md?.percent != null) facts.push({ label: 'Maryland', value: `${o.md.percent > 0 ? '+' : ''}${o.md.percent}% (all jobs: ${o.allJobs?.md > 0 ? '+' : ''}${o.allJobs?.md}%)` });
  if (c.education?.level) facts.push({ label: 'Usual education', value: `${c.education.level}${c.education.percent != null ? ` (${c.education.percent}% of workers)` : ''}` });
  const others = list.slice(1, 4).map(x => ({ label: x.title, value: x.medianPay ? `${money(x.medianPay.annual)} typical pay` : 'Pay not reported', note: '' }));
  const sources = [c.pay && `BLS pay (${c.pay.survey})`, o && `job outlook ${o.from} to ${o.to} (Projections Central)`, 'O*NET 31.0 (USDOL/ETA, CC BY 4.0)'].filter(Boolean);
  return [{ kind: 'career', title: c.title, text: c.description || '', textBy: c.description ? 'O*NET' : undefined, facts, rows: others, rowsTitle: others.length ? 'Close matches' : undefined,
    links: [{ label: 'Make it your dream job', href: '/plan/dream-job' }, { label: 'On O*NET', href: c.onetUrl }, ...(c.pay?.url ? [{ label: 'BLS pay', href: c.pay.url }] : [])],
    source: { name: sources.join('; '), url: c.pay?.url || c.onetUrl } }];
}

// ------------------------------------------------------------------ putting it together

export const DEFAULT_SOURCES = {
  term: () => courseTerms()[0] || null,
  depts: () => new Set(getDb().prepare('SELECT code FROM course_depts').all().map(r => r.code)),
  course: id => getCourse(id),
  gpa: id => courseGpa(id),
  terms: () => allTermDates(),
  today: () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }),
  majorCareers: id => careersForMajor(id),
  careerSearch: q => searchCareers({ q, limit: 10 }),
  jobNames: code => jobNames(code),
  career: code => getCareer(code),
};

/** Answer a question from the site's data. `sources` swaps the data (tests). */
export function answer(question, sources = {}) {
  const src = { ...DEFAULT_SOURCES, ...sources };
  const q = String(question || '').slice(0, ASK_MAX).trim();
  if (!q) return { q, answers: [] };
  const cards = [];
  cards.push(...courseCards(q, src));
  const exams = examCards(q);
  if (exams) cards.push(...exams);
  cards.push(...dateCards(q, src), ...fairCards(q, src), ...clearanceCards(q));
  // An AP exam's subject ("AP Psychology") isn't a question about the major, and a course code's
  // department isn't either. Majors are named in full there, or not at all.
  if (!exams) cards.push(...majorCards(q, src, { short: !cards.length }));
  const cued = CAREER_CUE.test(lower(q));
  const askingWhere = /^\s*(where|who)\b/i.test(q);
  const specific = cards.some(c => c.kind !== 'major');
  if (!exams && !specific && !askingWhere && (cued || !cards.length)) {
    const majorWords = new Set(cards.filter(c => c.kind === 'major').flatMap(c => wordsOf(c.title)).filter(w => w !== 'major'));
    cards.push(...careerCards(q, src, { cued, majorWords }));
  }
  return { q, answers: cards.slice(0, 6) };
}
