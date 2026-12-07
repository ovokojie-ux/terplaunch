// Resume parsing + scoring. Runs entirely in the browser (privacy) and on the server (API).

import { extractSkills, categoryOf } from './skills.js';
import { lines as toLines, isBullet, stripBullet, normalizeWhitespace } from './text.js';
import { myYear } from './classYear.js';

const SECTION_PATTERNS = [
  ['summary', /^(professional )?(summary|profile|objective|career objective|about me)$/i],
  ['education', /^(education|academic background|education & honors|education and honors)$/i],
  ['experience', /^((relevant |professional |work |industry |internship |research |technical |engineering )?experience|employment( history)?|work history|internships?)$/i],
  ['projects', /^((academic |personal |selected |technical |relevant |engineering )?projects?)$/i],
  ['skills', /^((technical |core |relevant |key )?skills|skills (&|and) (interests|tools|certifications|abilities)|technologies|tools|competencies|technical proficiencies)$/i],
  ['leadership', /^(leadership( (&|and) (involvement|activities|service))?|(campus |extracurricular )?(activities|involvement)|extracurriculars?|organizations|community (involvement|service)|volunteer(ing| experience)?|service)$/i],
  ['awards', /^(awards?|honors?( (&|and) awards)?|achievements|scholarships)$/i],
  ['certifications', /^(certifications?|licenses?( (&|and) certifications)?|certificates?)$/i],
  ['coursework', /^(relevant )?course ?work$/i],
  ['publications', /^(publications?|presentations?|research)$/i],
  ['languages', /^languages?$/i],
  ['interests', /^(interests|hobbies)$/i],
];

export function sectionOf(line) {
  const clean = line.replace(/[:|_\-–—=]+$/, '').replace(/\s+/g, ' ').trim();
  if (clean.length > 48) return null;
  for (const [key, re] of SECTION_PATTERNS) if (re.test(clean)) return key;
  return null;
}

const ACTION_VERBS = new Set(`accelerated accomplished achieved acquired adapted addressed administered advised advocated analyzed applied architected arranged assembled assessed audited authored automated balanced boosted briefed budgeted built calculated campaigned captured catalogued chaired championed characterized clarified coached coded collaborated collected compiled completed composed computed conceived conceptualized conducted configured consolidated constructed consulted contributed controlled converted coordinated corrected counseled created cultivated curated customized debugged decreased defined delegated delivered demonstrated deployed designed detected determined developed devised diagnosed directed discovered dispatched documented doubled drafted drove edited educated eliminated enabled engaged engineered enhanced established estimated evaluated examined exceeded executed expanded expedited experimented explained facilitated fabricated finalized forecasted formulated fostered founded generated grew guided handled headed hired identified illustrated implemented improved increased influenced informed initiated innovated inspected installed instituted instructed integrated interpreted interviewed introduced invented investigated launched led leveraged lobbied maintained managed mapped marketed measured mediated mentored merged migrated minimized mobilized modeled moderated modernized monitored motivated negotiated operated optimized orchestrated organized originated outlined overhauled oversaw partnered performed persuaded piloted pioneered planned predicted prepared presented prioritized processed produced programmed promoted proposed prototyped provided published quantified raised ran recommended reconciled recorded recruited redesigned reduced refactored refined regulated rehabilitated reorganized repaired reported represented researched resolved restructured revamped reviewed revised scaled scheduled screened secured selected served shaped simplified simulated sold solved spearheaded standardized started streamlined strengthened structured submitted supervised surveyed sustained synthesized systematized taught tested tracked trained transformed translated tripled troubleshot tutored uncovered unified updated upgraded utilized validated verified visualized volunteered won wrote`.split(/\s+/));

const PRESENT_TO_PAST = { lead: 'led', leading: 'led', run: 'ran', running: 'ran', build: 'built', building: 'built', write: 'wrote', writing: 'wrote', teach: 'taught', teaching: 'taught', make: 'made', making: 'made', manage: 'managed', managing: 'managed', develop: 'developed', developing: 'developed', create: 'created', creating: 'created', design: 'designed', designing: 'designed', analyze: 'analyzed', analyzing: 'analyzed', coordinate: 'coordinated', coordinating: 'coordinated', organize: 'organized', organizing: 'organized', conduct: 'conducted', conducting: 'conducted', assist: 'assisted', assisting: 'assisted', help: 'helped', helping: 'helped', work: 'worked', working: 'worked', support: 'supported', supporting: 'supported', implement: 'implemented', implementing: 'implemented', serve: 'served', serving: 'served', tutor: 'tutored', tutoring: 'tutored', research: 'researched', researching: 'researched', present: 'presented', presenting: 'presented', plan: 'planned', planning: 'planned', train: 'trained', training: 'trained', test: 'tested', testing: 'tested' };

const WEAK = [
  [/^(was |am |is )?responsible for\s+/i, 'Owned', '“Responsible for” describes a duty, not an accomplishment.'],
  [/^(duties|responsibilities) (included|include)\s*:?\s*/i, 'Handled', 'Lead with what you did, not what the job description said.'],
  [/^help(ed|s)? (to |with |in )?/i, 'Supported', '“Helped” undersells your part. Say exactly what you did.'],
  [/^assist(ed|s)? (with |in )?/i, 'Supported', '“Assisted” is vague. Name your own part.'],
  [/^work(ed|s)? (on|with) /i, 'Built', '“Worked on” is vague. Use a verb that shows what you made.'],
  [/^(was )?involved in /i, 'Contributed to', '“Involved in” hides your role.'],
  [/^participated in /i, 'Contributed to', '“Participated in” is passive — what did you contribute?'],
  [/^tasked with /i, 'Delivered', 'Say what you delivered, not what you were assigned.'],
  [/^in charge of /i, 'Led', 'Use a leadership verb directly.'],
  [/^(i |we )/i, '', 'Drop first-person pronouns on resumes.'],
];

const PRESENT_OF = { Owned: 'Own', Handled: 'Handle', Supported: 'Support', Built: 'Build', 'Contributed to': 'Contribute to', Delivered: 'Deliver', Led: 'Lead' };

const BUZZWORDS = /\b(hard[- ]working|hard worker|team player|go[- ]getter|self[- ]motivated|detail[- ]oriented|results[- ]driven|passionate|synergy|think outside the box|dynamic|motivated individual|people person|fast learner|quick learner|proactive|go-getter)\b/gi;

const QUANT_RAW = /(\d|%|\$|\b(?:daily|weekly|biweekly|monthly|every (?:day|week|month|semester))\b|\bper (?:day|week|shift|month|semester)\b|\bone\b|\btwo\b|\bthree\b|\bfour\b|\bfive\b|\bten\b|\bdozens?\b|\bhundreds?\b|\bthousands?\b|\bdoubl|\btripl|\bhalf\b)/i;
const QUANT = { test: t => QUANT_RAW.test(String(t).replace(/\b[A-Z]{2,5}\s?\d{3}[A-Z]?\b|\b(?:19|20)\d{2}\b|[A-Za-z]+\d+\b/g, ' ')) };

const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DATE_RE = new RegExp(`\\b(${MONTH}\\.?\\s+\\d{4}|\\d{1,2}/\\d{4}|(?:spring|summer|fall|winter)\\s+\\d{4}|\\d{4}\\s*[-–—]\\s*(?:\\d{4}|present|current)|present)\\b`, 'gi');


// ---- dates on a role line: "June 2026 – Aug 2026", "Sept 2025 – Present", "Fall 2026", "2024 – 2025"
const MNUM = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const SEASON_END = { spring: 5, summer: 8, fall: 12, winter: 2 };
const POINT = `(?:${MONTH}\\.?,?\\s+(?:19|20)\\d{2}|\\d{1,2}/(?:19|20)\\d{2}|(?:spring|summer|fall|winter)\\s+(?:19|20)\\d{2}|(?:19|20)\\d{2})`;
const ONGOING = '(?:present|current|now|ongoing|today)';
const RANGE_RE = new RegExp(`(${POINT})\\s*(?:[-–—]+|\\bto\\b|\\buntil\\b)\\s*(${POINT}|${ONGOING})?`, 'i');
const POINT_RE = new RegExp(`\\b${POINT}\\b`, 'i');
const ONGOING_RE = new RegExp(`\\b${ONGOING}\\b`, 'i');
function monthOf(p) {
  const t = p.toLowerCase();
  const y = +(t.match(/(?:19|20)\d{2}/) || [])[0];
  if (!y) return null;
  const m = t.match(/^([a-z]{3})/), slash = t.match(/^(\d{1,2})\//), season = t.match(/^(spring|summer|fall|winter)/);
  const month = slash ? +slash[1] : season ? SEASON_END[season[1]] : m && MNUM[m[1]] ? MNUM[m[1]] : 12;
  return y * 12 + month;
}
/** A role's dates and whether it is still going: ends "Present", has no end yet, or ends after this month. */
export function describeEntry(head = [], now = new Date()) {
  const text = head.join('  ');
  const thisMonth = now.getFullYear() * 12 + now.getMonth() + 1;
  let dates = null, current = false, ended = false, endText = null;
  const r = text.match(RANGE_RE);
  if (r) {
    dates = r[0].replace(/\s+/g, ' ').trim();
    if (!r[2] || ONGOING_RE.test(r[2])) current = true;
    else { const end = monthOf(r[2]); current = end != null && end >= thisMonth; ended = !current; endText = r[2]; }
  } else if (ONGOING_RE.test(text) && /[-–—]\s*(present|current|now|ongoing)|^\s*(present|current)\s*$/im.test(text.replace(/\s{2,}/g, '\n'))) {
    current = true; dates = 'Present';
  } else {
    const one = text.match(POINT_RE);
    if (one) { dates = one[0]; const end = monthOf(one[0]); current = end != null && end >= thisMonth; ended = !current; endText = one[0]; }
  }
  const title = (head[0] || '').replace(RANGE_RE, '').replace(/\s*(\||·|•|[-–—])\s*$/, '').replace(/\s{2,}\|?\s*$/, '').trim().slice(0, 90) || null;
  return { title, dates, current, ended, endText };
}

// ---- telling a bullet from a role title ("Research Assistant", "Lead Developer") or a date line ("Present")
const SMALL = new Set(['and', 'of', 'the', 'for', 'in', 'at', 'to', 'on', 'with', 'a', 'an', '&']);
export function titleCase(l) {
  const w = l.replace(/[^A-Za-z&' ]/g, ' ').split(/\s+/).filter(x => x && !SMALL.has(x.toLowerCase()));
  if (w.length < 2) return w.length === 1 && /^[A-Z]/.test(w[0]);
  return w.filter(x => /^[A-Z]/.test(x)).length / w.length >= 0.6;
}
const firstWord = l => l.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, '');
function lineKind(l) {
  if (isBullet(l)) return 'bullet';
  const f = firstWord(l);
  if (ACTION_VERBS.has(f) && l.length > 25) return 'bullet';
  if ((POINT_RE.test(l) || ONGOING_RE.test(l)) && l.length < 130) return 'head';
  if (/\s[|·•]\s|\s[—–]\s/.test(l) && l.length < 110) return 'head';
  if (titleCase(l) && l.length < 90 && !/\.$/.test(l)) return 'head';
  if ((presentToPast(f) || isGerund(f) || /^(responsible|helped|assisted|worked|participated|involved|tasked|duties)$/.test(f)) && l.length > 25) return 'bullet';
  if (/^[a-z(&]/.test(l)) return 'more';
  return 'maybe';
}

// ---- tense
const BASE_TO_PAST = (() => {
  const m = {};
  for (const [k, v] of Object.entries(PRESENT_TO_PAST)) if (!k.endsWith('ing')) m[k] = v;
  for (const past of ACTION_VERBS) {
    if (!past.endsWith('ed')) continue;
    const cands = [past.slice(0, -1), past.slice(0, -2)];
    if (past.endsWith('ied')) cands.push(past.slice(0, -3) + 'y');
    if (/([bdgmnprt])\1ed$/.test(past)) cands.push(past.slice(0, -3));
    for (const c of cands) if (c.length > 2 && !(c in m)) m[c] = past;
  }
  return m;
})();
/** "lead"/"leads" → "led", "manage"/"manages" → "managed"; null when it isn't a present-tense verb we know. */
export function presentToPast(w = '') {
  const x = w.toLowerCase();
  return BASE_TO_PAST[x] || (x.endsWith('es') && BASE_TO_PAST[x.slice(0, -2)]) || (x.endsWith('s') && BASE_TO_PAST[x.slice(0, -1)]) || null;
}
const ING_NOUNS = new Set(['engineering', 'marketing', 'accounting', 'nursing', 'banking', 'consulting', 'advertising', 'housing', 'funding', 'clothing', 'spring', 'string', 'king', 'thing', 'something', 'anything', 'everything', 'during', 'morning', 'evening', 'bring']);
const isGerund = w => /^[a-z]{4,}ing$/.test(w) && !ING_NOUNS.has(w);
function gerundBase(w) {
  const lw = w.toLowerCase();
  if (PRESENT_TO_PAST[lw]) return Object.keys(PRESENT_TO_PAST).find(k => PRESENT_TO_PAST[k] === PRESENT_TO_PAST[lw] && !k.endsWith('ing')) || lw.replace(/ing$/, '');
  let stem = lw.replace(/ing$/, '');
  if (/([bdgmnprt])\1$/.test(stem) && ACTION_VERBS.has(stem + stem.at(-1) + 'ed')) return stem.slice(0, -1); // planning → plan
  if (ACTION_VERBS.has(stem + 'ed')) return stem;            // developing → develop
  if (ACTION_VERBS.has(stem + 'd') || E_WORDS.has(stem + 'e')) return stem + 'e'; // creating → create, grading → grade
  if (/[^aeiou](?:at|iz|ur|ag|ul|lv|rv|rc|dg|rg|bl|dl|tl|pl)$/.test(stem)) return stem + 'e';
  return stem;
}
const E_WORDS = new Set('grade write serve prepare use guide make take raise solve score share store drive hire save give move improve achieve receive arrange change exchange challenge manage engage merge judge charge balance trace source produce introduce reduce place price code decode compete compose describe drive file welcome close shape scope type tune volunteer'.split(' '));
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);

// ---- what to ask, so a bullet says what came of the work, not just the duty. Chosen by what the bullet is about.
export const RESULT_KINDS = [
  { key: 'teach', re: /\b(tutor\w*|taught|teach\w*|mentor\w*|coach\w*|instruct\w*|lessons?|office hours|teaching assistant|grad(?:e|ed|er|ing)\b|workshops?)\b/i,
    ask: ['How many people did you teach or mentor, and how often?', 'What got better because of you: grades, pass rates, test scores, feedback?'],
    scale: '[how many students, how often]', result: '[what improved, e.g. “quiz averages rose from 70% to 85%”]' },
  { key: 'software', re: /\b(apps?|website|web ?apps?|apis?|software|code|coded|program(s|med)?|scripts?|database|pipelines?|bots?|features?|dashboards?|games?|back-?end|front-?end|full[- ]stack|react|python|java|javascript|sql|machine learning|algorithms?|github)\b/i,
    ask: ['Who used it, and how many people?', 'What did it make faster, cheaper or easier, and by how much?', 'Which languages and tools did you use? Name them in the bullet, not only under Skills.'],
    tools: '[built with which tools]', result: '[used by how many people, or what it sped up and by how much]' },
  { key: 'analysis', re: /\b(analy\w+|data|research\w*|surveys?|stud(y|ies|ied)|experiments?|statistic\w*|excel|regression|findings|literature|lab)\b/i,
    ask: ['How much data or how many sources (rows, responses, samples)?', 'What did you find, and who used it to decide something?', 'Which tools did you use (Excel, R, Python, SPSS…)?'],
    scale: '[how much data]', tools: '[with which tools]', result: '[what you found or what it changed]' },
  { key: 'service', re: /\b(customers?|clients?|guests?|patients?|cashier|registers?|orders?|store|restaurant|shifts?|front desk|retail|sales|served|serve|host\w*|barista|camp(ers)?|lifeguard\w*)\b/i,
    ask: ['About how many people did you help per shift or per week?', 'Were you trusted with anything extra: cash, opening or closing, training new staff?', 'Any sales numbers, ratings or praise you can point to?'],
    scale: '[how many people per shift]', result: '[anything extra you were trusted with]' },
  { key: 'media', re: /\b(articles?|posts?|social media|newsletters?|content|blogs?|videos?|instagram|tiktok|youtube|graphics|flyers|podcasts?|marketing|campaigns?)\b/i,
    ask: ['How many pieces did you make, and how often?', 'How many people saw them: views, followers, sign-ups, open rate?'],
    scale: '[how many, how often]', result: '[reach: views, followers or sign-ups gained]' },
  { key: 'lead', re: /\b(events?|club|organiz\w+|led|lead\w*|president|chair\w*|captain|team|members?|meetings?|fundrais\w*|volunteer\w*|recruit\w*|committee|budget)\b/i,
    ask: ['How many people were on the team or came to the event?', 'Any money raised, budget you managed, or growth in members?'],
    scale: '[team or event size]', result: '[money raised, budget or growth]' },
];
const GENERIC_KIND = { key: 'general', ask: ['How many, how much, or how often?', 'What changed because of your work?'], scale: '[how many or how often]', result: '[what changed because of you]' };
/** The kind of work a bullet is about: its own words first, then its role's title. */
export const resultKind = (text, title = '') => RESULT_KINDS.find(k => k.re.test(text)) || RESULT_KINDS.find(k => k.re.test(title)) || GENERIC_KIND;

export function parseResume(rawText = '', { now = new Date() } = {}) {
  const text = String(rawText).replace(/\r/g, '').replace(/[•●▪◦]/g, '•').replace(/\t/g, ' ');
  const lines = toLines(text);
  const contact = {
    email: (text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/) || [])[0] || null,
    phone: (text.match(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/) || [])[0] || null,
    linkedin: (text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w-]+\/?/i) || [])[0] || null,
    github: (text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+\/?/i) || [])[0] || null,
    website: (text.match(/(?<![@\w.])(?:https?:\/\/)?(?:www\.)?(?!linkedin|github|gmail|yahoo|outlook|hotmail|icloud|terpmail|umd\.edu)[\w-]+\.(?:com|io|dev|me|org|net|site|xyz|app)(?:\/[\w\-/]*)?/i) || [])[0] || null,
    location: (text.match(/\b([A-Z][a-zA-Z.]+(?: [A-Z][a-zA-Z.]+)*),\s*(MD|DC|VA|PA|NY|NJ|DE|CA|TX|MA|NC|GA|IL|WA|CO|FL|OH)\b/) || [])[0] || null,
  };
  const name = (() => {
    const first = lines.slice(0, 3).find(l => /^[A-Z][a-zA-Z'’.-]+(?: [A-Z][a-zA-Z'’.-]*){1,3}$/.test(l.replace(/\s*\|.*$/, '').trim()));
    return first ? first.replace(/\s*\|.*$/, '').trim() : null;
  })();

  const sections = {};
  const order = [];
  let cur = 'header';
  sections[cur] = [];
  for (const l of lines) {
    const s = sectionOf(l);
    if (s) { cur = s; if (!sections[cur]) { sections[cur] = []; order.push(cur); } continue; }
    // "Skills: Python, Java" inline
    const inline = l.match(/^(technical skills|skills|languages|tools|certifications|relevant coursework|coursework|interests)\s*:\s*(.+)$/i);
    if (inline) {
      const k = sectionOf(inline[1]) || 'skills';
      (sections[k] ||= []).push(inline[2]);
      if (!order.includes(k)) order.push(k);
      continue;
    }
    sections[cur].push(l);
  }

  // Bullets, grouped under the role or project they belong to ("entries"), so advice can say which role a
  // bullet is from and whether that role is still going ("May 2026 – Present").
  const bulletSections = ['experience', 'projects', 'leadership', 'publications'];
  const bullets = [], entries = [];
  for (const sec of bulletSections) {
    let entry = null, lastWasBullet = false;
    const newEntry = () => { entry = { section: sec, head: [], bullets: [] }; entries.push(entry); return entry; };
    const addBullet = t => { if (!entry) newEntry(); bullets.push({ section: sec, text: t, entry: entries.indexOf(entry) }); entry.bullets.push(bullets.length - 1); lastWasBullet = true; };
    for (const l of sections[sec] || []) {
      const kind = lineKind(l);
      if (kind === 'bullet') addBullet(isBullet(l) ? stripBullet(l) : l);
      else if ((kind === 'more' || (kind === 'maybe' && !titleCase(l))) && lastWasBullet && bullets.at(-1).text.length < 260) bullets.at(-1).text += ' ' + l; // wrapped line
      else { if (!entry || entry.bullets.length) newEntry(); entry.head.push(l); lastWasBullet = false; }
    }
  }
  for (const e of entries) Object.assign(e, describeEntry(e.head, now));
  for (const b of bullets) { const e = entries[b.entry]; b.current = !!e?.current; b.ended = !!e?.ended; }

  const eduText = (sections.education || []).join('\n');
  const gpaM = text.match(/gpa\s*[:\-]?\s*(\d\.\d{1,2})(?:\s*\/\s*4(?:\.0+)?)?|(\d\.\d{1,2})\s*\/\s*4\.0+\s*(?:gpa)?/i);
  const gradM = eduText.match(new RegExp(`(?:expected|anticipated|graduat\\w*|class of)?\\s*:?\\s*(${MONTH}\\.?\\s+20\\d{2}|(?:spring|summer|fall|winter)\\s+20\\d{2}|20\\d{2})`, 'i'));
  const words = normalizeWhitespace(text).split(' ').filter(Boolean).length;
  const skills = extractSkills(text);

  return {
    name,
    contact,
    sections,
    sectionOrder: order,
    bullets,
    entries: entries.map(({ section, title, dates, current, ended, endText, bullets: bl }) => ({ section, title, dates, current, ended, endText, bullets: bl })),
    education: {
      text: eduText,
      umd: /university of maryland|\bumd\b|college park/i.test(eduText || text),
      degree: ((eduText.match(/\b(?:bachelor of (?:science|arts)|b\.\s?[sa]\.?|\bb[sa]\b|master of [a-z ]+|m\.\s?s\.?)(?:\s+(?:in|of)\s+[A-Za-z& ]{3,60})?/i) || [])[0] || '').replace(/[,\s]+$/, '') || null,
      gpa: gpaM ? parseFloat(gpaM[1] || gpaM[2]) : null,
      graduation: gradM ? gradM[1] : null,
      honors: [...new Set((text.match(/dean['’]?s list|honors college|gemstone|scholars program|college park scholars|banneker|presidential scholarship|phi beta kappa|summa cum laude|magna cum laude|cum laude|quest honors|aces|tau beta pi|eta kappa nu/gi) || []).map(s => s.trim()))],
      coursework: /course ?work/i.test(text),
    },
    skills,
    words,
    estPages: Math.max(1, Math.round(((words / 520) + (lines.length / 58)) / 2 * 10) / 10),
    text,
  };
}

function pct(n, d) { return d ? n / d : 0; }

function gerundToPast(w) {
  const lw = w.toLowerCase();
  if (PRESENT_TO_PAST[lw]) return PRESENT_TO_PAST[lw].replace(/^./, c => c.toUpperCase());
  let stem = lw.replace(/ing$/, '');
  if (/([bdgmnprt])\1$/.test(stem)) stem = stem.slice(0, -1);          // planning -> plan
  else if (/[^aeiou][aeiou][kz]$|[^aeiou](?:at|iz|ur|ag|ul|lv|rv|rc|dg|rg)$/.test(stem)) stem += 'e'; // creating -> create
  const past = /e$/.test(stem) ? stem + 'd' : /[^aeiou]y$/.test(stem) ? stem.slice(0, -1) + 'ied' : stem + 'ed';
  return past.replace(/^./, c => c.toUpperCase());
}

/**
 * Advice for one bullet, in the context of its role: weak openings, tense that doesn't fit the role's dates
 * (present tense is right for a role that says "Present"), and, when there's no result, questions picked for
 * what the bullet is about, so the student can add a real one.
 */
function bulletAdvice(b, entry) {
  const issues = [];
  let s = b.text.replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  for (const [re, verb, why] of WEAK) {
    if (re.test(s)) {
      issues.push(why);
      const rest = s.replace(re, '');
      const g = /responsible|tasked|in charge|duties/i.test(re.source) ? rest.match(/^([a-z]+ing)\b/i) : null;
      if (g) s = (entry?.current ? cap(gerundBase(g[1])) : gerundToPast(g[1])) + rest.slice(g[1].length);
      else s = (verb ? (entry?.current ? PRESENT_OF[verb] || verb : verb) + ' ' : '') + rest;
      break;
    }
  }
  const w = s.split(' ')[0], lw = w.toLowerCase().replace(/[^a-z]/g, '');
  const past = presentToPast(lw);
  if (past && entry?.ended) {
    issues.push(`This role ended (${entry.endText}), so use past tense: “${cap(past)}”, not “${w}”.`);
    s = cap(past) + s.slice(w.length);
  } else if (past && entry?.current && /s$/.test(lw) && BASE_TO_PAST[lw.replace(/e?s$/, '')] !== undefined && !BASE_TO_PAST[lw]) {
    const base = BASE_TO_PAST[lw.slice(0, -1)] ? lw.slice(0, -1) : lw.slice(0, -2);
    issues.push(`Resumes drop the “s”: “${cap(base)}”, not “${w}”.`);
    s = cap(base) + s.slice(w.length);
  } else if (isGerund(lw)) {
    const base = gerundBase(lw);
    if (entry?.current) { issues.push(`For a role you still have, start with “${cap(base)}”, not “${w}”.`); s = cap(base) + s.slice(w.length); }
    else { const p = presentToPast(base) || gerundToPast(lw); issues.push(`Start with “${cap(p)}”, not “${w}”.`); s = cap(p) + s.slice(w.length); }
  }
  let questions = [];
  if (!QUANT.test(s)) {
    const kind = resultKind(s, entry?.title || '');
    const namesTools = extractSkills(s, { includeSoft: false }).length > 0;
    issues.push('It says what you did, but not how much or what came of it.');
    questions = namesTools ? kind.ask.filter(q => !/tools/.test(q)) : kind.ask;
    s += `, ${[kind.scale, !namesTools && kind.tools, kind.result].filter(Boolean).join(', ')}`;
  }
  if (b.text.length > 230) issues.push('Too long: aim for one or two lines.');
  s = cap(s);
  return issues.length ? { original: b.text, role: entry?.title || null, dates: entry?.dates || null, current: !!entry?.current, issues, questions, suggestion: s } : null;
}

/**
 * Score a parsed resume. opts.targetSkills: [{name, count}] (most-demanded skills among jobs
 * that match the student's profile) — used for keyword-gap analysis.
 */
export function scoreResume(parsed, { targetSkills = [], profile = {}, targetLabel = '', now = new Date() } = {}) {
  const entries = parsed.entries || [];
  const year = profile.classYear ?? myYear({ stage: profile.stage || (parsed.education.umd ? 'umd' : ''), gradTerm: profile.grad || parsed.education.graduation || '', now }).year;
  const cats = [];
  const add = (key, label, max, items) => {
    const score = Math.max(0, Math.min(max, items.reduce((a, i) => a + (i.points || 0), 0)));
    cats.push({ key, label, max, score, findings: items.filter(i => i.text) });
  };
  const has = k => (parsed.sections[k] || []).length > 0;
  const tech = ['swe', 'data', 'cyber', 'it', 'eng_elec', 'product'].some(f => (profile.families || []).includes(f));

  // 1. Header & contact (10)
  add('contact', 'Header & contact', 10, [
    parsed.name ? { points: 1 } : { points: 0, severity: 'fix', text: 'Put your full name as the first line, in a larger font.' },
    parsed.contact.email ? { points: 3, severity: 'good', text: `Email found (${parsed.contact.email}). Make sure it will still work after graduation.` } : { points: 0, severity: 'fix', text: 'No email address found.' },
    parsed.contact.phone ? { points: 2 } : { points: 0, severity: 'fix', text: 'Add a phone number — recruiters call to schedule interviews.' },
    parsed.contact.linkedin ? { points: 2 } : { points: 0, severity: 'improve', text: 'Add your LinkedIn URL (linkedin.com/in/yourname). Customize it in LinkedIn settings first.' },
    (parsed.contact.github || parsed.contact.website) ? { points: 1 } : (tech ? { points: 0, severity: 'improve', text: 'Add a GitHub or portfolio link — tech recruiters look for proof of projects.' } : { points: 1 }),
    parsed.contact.location ? { points: 1 } : { points: 0, severity: 'improve', text: 'Add City, State (e.g., “College Park, MD”) — many ATS filters use location.' },
  ]);

  // 2. Education (12)
  const ed = parsed.education;
  add('education', 'Education', 12, [
    has('education') ? { points: 2 } : { points: 0, severity: 'fix', text: 'Add an Education section — for new grads it usually goes right below your header.' },
    ed.umd ? { points: 2, severity: 'good', text: 'Lists University of Maryland, College Park.' } : { points: 0, severity: 'fix', text: 'Write the school name in full: “University of Maryland, College Park”.' },
    ed.degree ? { points: 2 } : { points: 0, severity: 'improve', text: 'State your degree and major explicitly, e.g., “B.S. in Mechanical Engineering”.' },
    ed.graduation ? { points: 3 } : { points: 0, severity: 'fix', text: 'Add your (expected) graduation month and year, e.g., “Expected May 2027”. Employers filter new-grad roles by this.' },
    ed.gpa != null ? (ed.gpa >= 3.0 ? { points: 2, severity: 'good', text: `GPA ${ed.gpa} listed.` } : { points: 1, severity: 'improve', text: `Consider removing GPA (${ed.gpa}) unless an application requires it; many employers screen at 3.0.` }) : { points: 1, severity: 'improve', text: 'If your GPA is 3.0 or higher, include it — many employers (especially consulting, finance, federal contractors) screen on it.' },
    (ed.honors.length || ed.coursework) ? { points: 1, severity: 'good', text: ed.honors.length ? `Honors noted: ${ed.honors.join(', ')}.` : 'Relevant coursework listed.' } : { points: 0, severity: 'improve', text: 'Add “Relevant Coursework” (4–6 upper-level courses) and honors (Dean’s List, Honors College, scholarships).' },
  ]);

  // 3. Experience & impact (28)
  const B = parsed.bullets;
  // Present tense counts too for roles that are still going ("Lead weekly meetings").
  const actionStart = B.filter(b => { const f = firstWord(b.text); return ACTION_VERBS.has(f) || (b.current && presentToPast(f) && !/^(help|assist|work)/.test(f)); }).length;
  const quantified = B.filter(b => QUANT.test(b.text)).length;
  const longOnes = B.filter(b => b.text.length > 230).length;
  add('experience', 'Experience & impact', 28, [
    (has('experience') || has('projects')) ? { points: 4 } : { points: 0, severity: 'fix', text: 'Add an Experience and/or Projects section. Internships, research, campus jobs, TA roles, and substantial class projects all count.' },
    B.length >= 8 ? { points: 4, severity: 'good', text: `${B.length} bullet points across experience/projects/leadership.` } : { points: Math.round(B.length / 2), severity: 'improve', text: `Only ${B.length} bullet point${B.length === 1 ? '' : 's'} detected — aim for 3–5 per role/project (8–15 total).` },
    { points: Math.round(8 * pct(actionStart, B.length)), severity: pct(actionStart, B.length) >= 0.8 ? 'good' : 'improve', text: B.length ? `${Math.round(100 * pct(actionStart, B.length))}% of bullets start with a strong action verb (target: 90%+).` : '' },
    { points: Math.round(8 * Math.min(1, pct(quantified, B.length) / 0.6)), severity: pct(quantified, B.length) >= 0.5 ? 'good' : 'fix', text: B.length ? `${Math.round(100 * pct(quantified, B.length))}% of bullets include a number (target: 50%+). Quantify scale, frequency, or results.` : '' },
    longOnes ? { points: 2, severity: 'improve', text: `${longOnes} bullet${longOnes > 1 ? 's are' : ' is'} longer than ~2 lines — tighten them.` } : { points: 4 },
  ]);

  // 4. Skills & keywords (20)
  const resumeSkills = new Set(parsed.skills.map(s => s.name));
  const hard = parsed.skills.filter(s => s.category !== 'soft');
  const top = targetSkills.map(s => ({ ...s, category: s.category || categoryOf(s.name) })).filter(s => s.category !== 'soft').slice(0, 15);
  const present = top.filter(s => resumeSkills.has(s.name));
  const missing = top.filter(s => !resumeSkills.has(s.name));
  const coverage = top.length ? present.length / top.length : null;
  add('skills', 'Skills & keywords', 20, [
    has('skills') ? { points: 4 } : { points: 0, severity: 'fix', text: 'Add a dedicated Skills section (Languages / Tools / Certifications). ATS systems look for exact keywords.' },
    hard.length >= 8 ? { points: 4, severity: 'good', text: `${hard.length} technical/hard skills recognized.` } : { points: Math.round(hard.length / 2), severity: 'improve', text: `Only ${hard.length} hard skill${hard.length === 1 ? '' : 's'} recognized — list the specific tools, languages, and methods you can use.` },
    coverage == null ? { points: 8, severity: 'improve', text: 'Set your major and target roles in your profile to compare your keywords against matching jobs.' } :
      { points: Math.round(12 * coverage), severity: coverage >= 0.6 ? 'good' : 'fix', text: `Covers ${present.length} of the ${top.length} skills most requested in jobs that match your profile.${missing.length ? ' Missing: ' + missing.slice(0, 6).map(s => s.name).join(', ') + '.' : ''}` },
  ]);

  // 5. Involvement & leadership (10)
  const leaderWords = /(president|vice president|chair|captain|founder|co-founder|treasurer|secretary|lead|director|officer|organizer|coordinator|mentor|ta\b|teaching assistant|tutor)/i;
  const umdInvolvement = /(terp|umd|bitcamp|technica|hack4impact|startup shell|gemstone|quest|scholars|diamondback|wmuc|sga|student government|fraternity|sorority|club|society|association|chapter|team)/i;
  add('involvement', 'Involvement & leadership', 10, [
    has('leadership') || leaderWords.test(parsed.text) ? { points: 5, severity: 'good', text: 'Leadership or involvement shown.' } : { points: 0, severity: 'improve', text: 'Add a Leadership & Involvement section — club officer roles, team captain, TA, tutoring, or organizing events all show leadership.' },
    umdInvolvement.test((parsed.sections.leadership || []).join(' ') + (parsed.sections.experience || []).join(' ')) ? { points: 3 } : { points: 0, severity: 'improve', text: 'Include UMD involvement (student orgs, research, hackathons, campus jobs). See recommendations below.' },
    has('projects') ? { points: 2 } : { points: tech ? 0 : 2, severity: tech ? 'improve' : undefined, text: tech ? 'Add a Projects section with 2–3 projects (name, tech used, what it does, link).' : '' },
  ]);

  // 6. Format & ATS (10)
  const pronouns = (parsed.text.match(/\b(I|me|my|we|our)\b/g) || []).length;
  const stdHeadings = ['education', 'experience', 'skills'].filter(has).length;
  add('format', 'Format & ATS readiness', 10, [
    parsed.estPages <= 1.15 ? { points: 4, severity: 'good', text: `Length looks like ~1 page (${parsed.words} words).` } : { points: parsed.estPages <= 1.6 ? 2 : 0, severity: 'fix', text: `Looks longer than one page (~${parsed.estPages} pages, ${parsed.words} words). New grads should almost always fit on one page.` },
    { points: stdHeadings, severity: stdHeadings === 3 ? 'good' : 'improve', text: stdHeadings === 3 ? 'Uses standard section headings ATS systems recognize.' : 'Use standard headings (Education, Experience, Skills) so applicant tracking systems parse your resume correctly.' },
    pronouns > 2 ? { points: 0, severity: 'improve', text: `Found ${pronouns} first-person pronouns (I/me/my). Remove them.` } : { points: 1 },
    /references (available )?(up)?on request/i.test(parsed.text) ? { points: 0, severity: 'improve', text: 'Remove “References available upon request” — it’s assumed and wastes space.' } : { points: 1 },
    has('summary') && /objective/i.test((parsed.sectionOrder || []).join(' ') + parsed.text.slice(0, 600)) ? { points: 0, severity: 'improve', text: 'Replace a generic “Objective” with a 1–2 line targeted summary — or drop it to make room for experience.' } : { points: 1 },
  ]);

  // 7. Language (10)
  const weak = B.filter(b => WEAK.some(([re]) => re.test(b.text)));
  const buzz = [...new Set((parsed.text.match(BUZZWORDS) || []).map(s => s.toLowerCase()))];
  const tenseOff = B.filter(b => { const f = firstWord(b.text); return isGerund(f) || (b.ended && presentToPast(f)); }).length;
  add('language', 'Language & clarity', 10, [
    weak.length ? { points: Math.max(0, 5 - weak.length), severity: 'fix', text: `${weak.length} bullet${weak.length > 1 ? 's use' : ' uses'} weak phrasing (“responsible for”, “helped”, “worked on”…). See rewrites below.` } : { points: 5, severity: 'good', text: 'No weak “responsible for / helped with” phrasing.' },
    buzz.length ? { points: Math.max(0, 3 - buzz.length), severity: 'improve', text: `Buzzwords without evidence: ${buzz.join(', ')}. Show these traits through results instead.` } : { points: 3 },
    tenseOff ? { points: tenseOff > 1 ? 0 : 1, severity: 'improve', text: `${tenseOff} bullet${tenseOff > 1 ? 's don’t' : ' doesn’t'} match the role’s dates: past tense for roles that ended, present tense for ones that say “Present”. See the bullets below.` } : { points: 2 },
  ]);

  const overall = cats.reduce((a, c) => a + c.score, 0);
  const grade = overall >= 90 ? 'A' : overall >= 80 ? 'B' : overall >= 70 ? 'C' : overall >= 60 ? 'D' : 'Needs work';
  const rewrites = B.map(b => bulletAdvice(b, entries[b.entry])).filter(Boolean)
    .sort((a, b) => b.issues.length - a.issues.length).slice(0, 10);

  const actions = topActions(parsed, { B, entries, top, present, missing, quantified, weak, tenseOff, year, profile, targetLabel });
  const priorities = actions.map(a => ({ category: a.key, text: a.title }));

  return {
    overall,
    grade,
    categories: cats,
    priorities,
    rewrites,
    actions,
    year,
    roles: entries.filter(e => e.title).map(e => ({ title: e.title, dates: e.dates, current: e.current, section: e.section, bullets: e.bullets.length })),
    keywords: { present: present.map(s => s.name), missing: missing.map(s => ({ name: s.name, count: s.count, category: s.category })) },
    stats: { bullets: B.length, quantifiedPct: Math.round(100 * pct(quantified, B.length)), actionVerbPct: Math.round(100 * pct(actionStart, B.length)), words: parsed.words, pages: parsed.estPages },
  };
}

/**
 * The few changes most likely to get you more interviews, biggest first, each tied to what's on your resume.
 * Small style points (buzzwords, pronouns) stay in the part-by-part details instead.
 */
function topActions(parsed, { B, entries, top, present, missing, quantified, weak, tenseOff, year, profile, targetLabel }) {
  const out = [];
  const add = (impact, key, title, why, quotes = []) => out.push({ impact, key, title, why, quotes: quotes.filter(Boolean).slice(0, 3) });
  const has = k => (parsed.sections[k] || []).length > 0;
  const forWhat = targetLabel || 'the jobs that fit your profile';
  const c = parsed.contact, ed = parsed.education;

  if (!c.email || !c.phone) add(100, 'contact', `Add your ${!c.email && !c.phone ? 'email and phone number' : !c.email ? 'email' : 'phone number'}`, 'Without it a recruiter who likes your resume can’t reach you.');
  if (!has('experience') && !has('projects') && B.length < 3) add(95, 'experience', year != null && year <= 2 ? 'Add a Projects or Experience section (class projects count)' : 'Add an Experience or Projects section',
    year != null && year <= 2 ? 'Early on, most students have little work experience. A class project, a campus job, a club role or a high school job, with two or three bullets each, gives a recruiter something to judge.' : 'This is the part recruiters read most. Internships, research, campus jobs, TA roles and big class projects all count.');
  if (!ed.graduation) add(90, 'education', 'Add your expected graduation month and year', 'Internships are often for one class year (“rising juniors”, “first-years”). Without a date, a recruiter can’t tell whether you qualify and may skip you.');

  // Relevance: do the bullets show the skills the target jobs ask for?
  const bulletText = B.map(b => b.text).join('\n') + '\n' + entries.map(e => e.title || '').join('\n');
  const shown = new Set(extractSkills(bulletText).map(s => s.name));
  const topNames = top.map(s => s.name);
  if (B.length >= 2 && topNames.length && !topNames.slice(0, 10).some(n => shown.has(n))) {
    add(85, 'relevance', `Show the skills ${forWhat} ask for in your bullets`,
      `None of your bullets mention ${listOf(topNames.slice(0, 3))}, the skills asked for most. If you used any of them, even in a class or a club, say so in that bullet. If not, a small project is the fastest way to get one onto your resume.`);
  }
  const listed = extractSkills((parsed.sections.skills || []).join('\n')).filter(s => s.category !== 'soft').map(s => s.name);
  const unused = [...listed.filter(n => topNames.includes(n)), ...listed.filter(n => !topNames.includes(n))].filter(n => !shown.has(n));
  if (B.length >= 2 && unused.length) {
    add(listed.length && unused.length / listed.length > 0.5 ? 70 : 55, 'proof', `Show where you used ${listOf(unused.slice(0, 3))}`,
      `They’re in your Skills list, but no bullet says what you did with them. Recruiters believe a skill when a bullet shows it, like “…using ${unused[0]}”.`);
  }

  // Results
  const noResult = B.filter(b => !QUANT.test(b.text));
  if (B.length && noResult.length / B.length > 0.5) {
    add(80, 'results', `Add results to ${noResult.length} of your ${B.length} bullets`,
      'Recruiters skim for what came of your work: how many people, how much time or money, what got better. Each bullet below has questions to help you find a real number. Never make one up; “weekly”, “for 30 members” or “first in the club to…” all count.',
      noResult.slice(0, 2).map(b => b.text));
  }

  // Order: the most relevant section near the top
  const secs = (parsed.sectionOrder || []).filter(k => ['experience', 'projects', 'leadership', 'publications'].includes(k) && B.some(b => b.section === k));
  if (secs.length > 1 && topNames.length) {
    const hits = k => extractSkills(B.filter(b => b.section === k).map(b => b.text).join('\n')).filter(s => topNames.includes(s.name)).length;
    const best = secs.reduce((a, k) => (hits(k) > hits(a) ? k : a), secs[0]);
    if (best !== secs[0] && hits(best) >= 2 && hits(secs[0]) === 0) {
      const name = k => ({ experience: 'Experience', projects: 'Projects', leadership: 'Leadership', publications: 'Research' })[k];
      add(60, 'order', `Move ${name(best)} above ${name(secs[0])}`, `${name(best)} is where your ${listOf(extractSkills(B.filter(b => b.section === best).map(b => b.text).join('\n')).filter(s => topNames.includes(s.name)).map(s => s.name).slice(0, 3))} work is. Recruiters spend seconds on a resume, mostly on the top half.`);
    }
  }

  // Missing keywords worth adding, if true
  if (missing.length && B.length) add(missing.length >= top.length / 2 ? 65 : 45, 'keywords', `If you’ve used ${listOf(missing.slice(0, 3).map(s => s.name), 'or')}, put it on your resume`,
    `${forWhat === 'the jobs that fit your profile' ? 'Jobs that fit your profile' : cap(forWhat)} ask for ${missing.length === 1 ? 'it' : 'these'} often, and many employers screen resumes for the exact words. Only add what you can talk about in an interview.`);

  if (parsed.estPages > 1.15) add(75, 'length', 'Cut it to one page', `It looks like about ${parsed.estPages} pages. For students one page is the norm; keep your most relevant roles and trim older or unrelated ones.`);
  if (ed.gpa == null && profile.gpa != null && profile.gpa >= 3.0) add(50, 'gpa', `Add your GPA (${Number(profile.gpa).toFixed(2).replace(/0$/, '')})`, 'Many internships screen on GPA, often at 3.0. Yours clears that, so show it.');
  else if (ed.gpa != null && ed.gpa < 3.0) add(35, 'gpa', 'Think about leaving your GPA off', `Many employers screen at 3.0. Unless an application asks for it, ${ed.gpa} can stay off.`);
  if (year != null && year >= 3 && /high school/i.test(parsed.text)) add(40, 'hs', 'Drop the high school items', 'By junior year, college roles, projects and classes should take that space.');
  if (weak.length >= 2) add(45, 'verbs', `Start ${weak.length} bullets with what you did`, '“Responsible for” and “helped with” hide your part. The bullets below show a stronger start.', weak.slice(0, 2).map(b => b.text));
  const thin = entries.filter(e => e.title && e.bullets.length <= 1 && e.section !== 'publications');
  if (thin.length && B.length) add(40, 'thin', `Add a bullet or two to ${thin.length === 1 ? `“${thin[0].title}”` : `${thin.length} roles`}`, 'One line doesn’t show what you did there. Two or three bullets, each with a result, is the usual.', []);
  if (tenseOff) add(30, 'tense', 'Match each bullet’s tense to its dates', 'Present tense (“Lead”, “Tutor”) for roles that say “Present”; past tense for roles that ended.');
  return out.sort((a, b) => b.impact - a.impact).slice(0, 6);
}
const listOf = (a, joiner = 'and') => a.length <= 1 ? (a[0] || '') : `${a.slice(0, -1).join(', ')} ${joiner} ${a.at(-1)}`;
