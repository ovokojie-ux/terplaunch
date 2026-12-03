// Turns a raw posting (title, company, description text, location...) into structured,
// student-friendly analysis. Pure functions; isomorphic.

import { extractSkills } from './skills.js';
import { ROLE_FAMILIES, classifyRole } from './roles.js';
import { MAJORS, majorsForFamily } from './umd.js';
import { lines as toLines, isBullet, stripBullet, normalizeWhitespace, truncate } from './text.js';

const H = {
  responsibilities: /^(?:key |primary |core |essential )?(?:responsibilities|duties|accountabilities|functions)|what (?:you['’]ll|you will|you['’]ll be) (?:do|doing|work on)|the (?:role|job|opportunity|position)\b|your (?:role|impact|day)|day[- ]to[- ]day|in this role|job (?:description|summary|overview)|position (?:summary|overview|description)|about (?:the|this) (?:role|job|position|team|opportunity)|role (?:overview|summary)|overview$|summary$|what you['’]ll achieve/i,
  required: /(?:basic|minimum|required|must[- ]have|essential|mandatory) (?:qualifications|requirements|skills)|^requirements|^qualifications|what (?:you['’]ll|you will) need|what we['’]re looking for|who you are|^you have|^you are|skills (?:and|&) (?:experience|qualifications)|what you (?:bring|have)|you['’]ll bring|^required|^education (?:and|&) experience|knowledge, skills,? (?:and|&) abilities|^ksas?\b|^about you/i,
  preferred: /preferred|nice[- ]to[- ]have|bonus|desired|^plus(?:es)?\b|additional (?:qualifications|skills)|it would be great|we['’]d love|ideal candidate|extra credit|stand out/i,
  benefits: /benefits|perks|what we offer|why (?:join|work)|compensation|pay (?:range|transparency)|salary|total rewards|our offer/i,
  about: /^about (?:us|the company|[A-Z0-9]|our)|^who we are|^our (?:mission|story|company|culture)|^company (?:overview|description)|^life at/i,
  eeo: /equal (?:employment )?opportunity|^eeo|accommodations?|diversity (?:statement|and inclusion)|e-verify|pay transparency (?:policy|nondiscrimination)|know your rights/i,
  logistics: /^(?:clearance|security clearance|location|work (?:location|schedule|arrangement)|travel|physical requirements|schedule)/i,
};

function headingType(line) {
  const clean = line.replace(/[:\-–—*#•]+\s*$/, '').replace(/^[#*\s]+/, '').trim();
  if (!clean || clean.length > 90) return null;
  const words = clean.split(/\s+/).length;
  const looksHeading = /:$/.test(line.trim()) || words <= 8 || /^[A-Z0-9 &/,'’()-]+$/.test(clean);
  if (!looksHeading) return null;
  // Preferred must be checked before required: "Preferred Qualifications" contains "Qualifications".
  for (const key of ['eeo', 'preferred', 'required', 'responsibilities', 'benefits', 'about', 'logistics']) {
    if (H[key].test(clean)) return key;
  }
  return null;
}

/** Split description into labelled sections. Unlabelled leading text → 'intro'. */
export function splitSections(text = '') {
  const out = { intro: [], responsibilities: [], required: [], preferred: [], benefits: [], about: [], eeo: [], logistics: [] };
  let cur = 'intro';
  for (const raw of toLines(text)) {
    // Inline heading: "Preferred Qualifications: Python, AWS"
    const inline = raw.match(/^([^:]{3,60}):\s+(.{3,})$/);
    const ht = headingType(inline ? inline[1] + ':' : raw);
    if (ht) {
      cur = ht;
      if (inline) out[cur].push(inline[2]);
      continue;
    }
    out[cur].push(raw);
  }
  // Heuristic: no explicit "required" header but intro has bullet-y requirement lines.
  if (!out.required.length && !out.responsibilities.length) {
    const req = out.intro.filter(l => /\b(degree|years?|experience (?:with|in)|proficien|knowledge of|ability to|must)\b/i.test(l) && (isBullet(l) || l.length < 220));
    if (req.length >= 2) out.required = req;
  }
  return out;
}

const WORD_NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const YEARS_RE = /(\d{1,2}|zero|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:\(\d+\)\s*)?(?:\+|plus)?\s*(?:(?:-|–|to)\s*(\d{1,2})\s*)?\+?\s*years?['’]?(?:\s+of)?(?:\s+(?:relevant|professional|related|industry|work|full[- ]time|hands[- ]on|demonstrated|progressive|post[- ]graduate|technical|practical|equivalent|direct))*(?:\s+\w+){0,3}?\s+(?:experience|exp\b|working)/gi;

export function parseYears(text = '') {
  const vals = [];
  for (const m of String(text).matchAll(YEARS_RE)) {
    const a = WORD_NUM[m[1].toLowerCase()] ?? parseInt(m[1], 10);
    if (!isNaN(a) && a <= 20) vals.push(a);
  }
  return vals.length ? Math.min(...vals) : null;
}

const SENIOR_TITLE = /\b(senior|sr\.?|lead|principal|staff|manager|director|head of|vice president|vp|chief|iii|iv|v\b|level (?:3|4|5)|expert|distinguished|supervisor)\b/i;
const INTERN_TITLE = /\b(intern|internship|co-?op|summer (?:analyst|associate) 20\d\d|externship)\b/i;
const ENTRY_TITLE = /\b(new grad(?:uate)?|recent grad(?:uate)?|graduate|university grad|entry[- ]level|junior|jr\.?|associate|assistant|analyst i\b|engineer i\b|developer i\b|scientist i\b|level (?:1|i)\b|early career|early[- ]talent|apprentice|trainee|rotational|development program|leadership program|ldp|fellow(?:ship)?|campus|class of 20\d\d|20\d\d start)\b/i;
const ENTRY_TEXT = /\b(new grad(?:uate)?s?|recent (?:college )?grad(?:uate)?s?|entry[- ]level|early[- ]career|no (?:prior )?(?:professional )?experience (?:is )?(?:required|necessary)|0\s*(?:-|–|to)\s*[12]\s*years|class of 20\d\d|graduating (?:in|by|between)|upcoming graduates?|bachelor['’]?s degree (?:completed|conferred) (?:by|between))\b/i;

export function classifyLevel({ title: rawTitle = '', text = '', years = null }) {
  let title = rawTitle;
  if (INTERN_TITLE.test(title)) return 'intern';
  // Explicit entry markers in the title win; "staff accountant/auditor/writer" are entry-level titles.
  if (/\b(entry[- ]level|new grad(?:uate)?|recent grad(?:uate)?|early career|university grad(?:uate)?)\b/i.test(title)) return years != null && years >= 3 ? 'mid' : 'entry';
  const t2 = title.replace(/\b(staff (?:accountant|auditor|assistant|associate|writer|nurse|scientist i\b|engineer i\b)|(?:tax|audit|assurance|advisory) staff)\b/gi, 'associate');
  title = t2;
  const seniorTitle = SENIOR_TITLE.test(title) && !/\b(associate|assistant) (?:to|manager)\b/i.test(title);
  if (seniorTitle && !/\b(senior (?:associate|analyst) (?:i|1)\b)/i.test(title)) return 'senior';
  if (ENTRY_TITLE.test(title) || ENTRY_TEXT.test(text)) return years != null && years >= 3 ? 'mid' : 'entry';
  if (/\bii\b|level 2\b/i.test(title)) return 'early';
  if (years == null) return 'unspecified';
  if (years <= 1) return 'entry';
  if (years <= 2) return 'early';
  if (years <= 4) return 'mid';
  return 'senior';
}

export const LEVEL_LABELS = { entry: 'Entry level / new grad', early: 'Early career (1–2 yrs)', mid: 'Mid level (3–4 yrs)', senior: 'Senior', intern: 'Internship', unspecified: 'Level not stated' };

export function parseClearance(text = '') {
  const t = String(text);
  let level = null;
  if (/ts\s*\/\s*sci|top secret\s*\/\s*sci|ts-sci/i.test(t)) level = 'TS/SCI';
  else if (/top[- ]secret/i.test(t)) level = 'Top Secret';
  else if (/\bsecret(?:\s+(?:security\s+)?clearance|\s+level|\s+or\s+higher)|clearance(?:\s+level)?:?\s*secret|active\s+secret|(?:obtain|maintain|hold)\s+(?:a\s+|an\s+)?secret\b|interim secret/i.test(t)) level = 'Secret';
  else if (/public[- ]trust/i.test(t)) level = 'Public Trust';
  else if (/security clearance/i.test(t)) level = 'Clearance (level unspecified)';
  if (!level) return null;
  const poly = /poly(?:graph)?\b/i.test(t) ? (/full[- ]scope|fs ?poly/i.test(t) ? 'Full-scope polygraph' : 'Polygraph') : null;
  const obtainable = /(ability|able|eligib\w*|willing(?:ness)?)\s+(?:to\s+)?(?:obtain|be granted|get|acquire)|must be able to obtain|obtain and maintain|eligible for/i.test(t);
  const activeRequired = /\b(active|current)\s+(?:dod\s+)?(?:ts|top secret|secret|clearance|ts\/sci)/i.test(t) && !obtainable;
  return { level, poly, obtainable, activeRequired };
}

export function parseCitizenship(text = '') {
  return /(u\.?s\.? citizenship (?:is )?(?:required|mandatory)|must be (?:a )?(?:u\.?s\.?|united states) citizen|(?:only )?u\.?s\.? citizens (?:only|are eligible)|requires? u\.?s\.? citizenship|citizenship:?\s*u\.?s\.?\s*(?:citizen)?\s*(?:required|only))/i.test(text);
}

export function parseSponsorship(text = '') {
  const t = String(text);
  if (/(?:not|unable to|will not|won['’]t|cannot|can['’]t|does not|do not|no)\s+(?:currently\s+|be\s+|able\s+to\s+|consider\s+)*(?:provide|offer|support|providing|offering)?\s*(?:visa\s+|employment\s+|immigration\s+|work\s+|h-?1b\s+)?sponsor|without (?:the need for )?(?:current or future |now or in the future )?(?:employer |visa |employment |immigration )?sponsorship|sponsorship (?:is|will) not (?:be )?(?:available|provided|offered)|not eligible for (?:visa )?sponsorship|no (?:visa )?sponsorship/i.test(t)) return 'no';
  if (/(?:visa|h-?1b|employment|immigration) sponsorship (?:is |may be )?(?:available|offered|provided)|will(?: consider)? sponsor|open to sponsor|sponsorship available|opt\s*\/\s*cpt (?:candidates )?(?:welcome|accepted)|stem opt/i.test(t)) return 'yes';
  return 'unknown';
}

function toNumber(s, kFlag) {
  if (s == null) return null;
  let n = parseFloat(String(s).replace(/[,$\s]/g, '').replace(/k$/i, ''));
  if (/k$/i.test(String(s)) || kFlag) n *= 1000;
  return isNaN(n) ? null : n;
}

export function parseSalaryText(text = '') {
  const re = /\$\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+(?:\.\d+)?k?)\s*(k)?\s*(?:usd)?\s*(?:-|–|—|to)\s*\$?\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+(?:\.\d+)?k?)\s*(k)?\s*(?:usd)?\s*(?:per|\/|an?|annually|a)?\s*(hour|hr|year|yr|annum|annually|annual|week|month)?/i;
  const m = String(text).match(re);
  if (!m) {
    const single = String(text).match(/\$\s?(\d{1,3}(?:,\d{3})+|\d{2,3}(?:\.\d{1,2})?)\s*(k)?\s*(?:per|\/|an)\s*(hour|hr|year|yr)/i);
    if (!single) return null;
    const v = toNumber(single[1], single[2]);
    const interval = /h/i.test(single[3]) ? 'hour' : 'year';
    return normalizeSalary(v, v, interval);
  }
  const min = toNumber(m[1], m[2] || m[4]);
  const max = toNumber(m[3], m[4]);
  let interval = m[5] ? m[5].toLowerCase() : null;
  if (!interval) interval = max && max < 300 ? 'hour' : 'year';
  interval = /^h/.test(interval) ? 'hour' : /^w/.test(interval) ? 'week' : /^mo/.test(interval) ? 'month' : 'year';
  return normalizeSalary(min, max, interval);
}

export function normalizeSalary(min, max, interval = 'year', currency = 'USD') {
  if (min == null && max == null) return null;
  const mult = { hour: 2080, week: 52, month: 12, year: 1 }[interval] || 1;
  const lo = min ?? max, hi = max ?? min;
  if (lo * mult < 15000 || hi * mult > 1000000) return null; // implausible -> ignore
  return { min: lo, max: hi, interval, currency, annualMin: Math.round(lo * mult), annualMax: Math.round(hi * mult) };
}

export function parseWorkMode(text = '', location = '') {
  const t = `${location}\n${text}`;
  if (/\bhybrid\b/i.test(t)) return 'hybrid';
  if (/\b(fully remote|100% remote|remote[- ]first|remote(?:,| -|\s*\()?\s*(?:us|united states|usa)|work from (?:home|anywhere)|telework(?:ing)? (?:eligible|available)|remote position|remote role|position is remote)\b/i.test(t) || /^\s*remote\b/i.test(location)) return 'remote';
  if (/\b(on[- ]?site|in[- ]office|in[- ]person|onsite)\b/i.test(t)) return 'onsite';
  return 'unspecified';
}

const MONTHS = 'january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec';
export function parseDeadline(text = '') {
  const re = new RegExp(`(?:apply by|applications? (?:are |will be )?(?:due|close[sd]?|accepted (?:through|until))|deadline(?: to apply)?(?: is)?|closing date|close date|open until|posting (?:closes|end date))[:\\s]*(?:on\\s*)?((?:${MONTHS})\\.? \\d{1,2}(?:st|nd|rd|th)?,? \\d{4}|\\d{1,2}/\\d{1,2}/\\d{2,4}|\\d{4}-\\d{2}-\\d{2})`, 'i');
  const m = String(text).match(re);
  if (!m) return null;
  const d = new Date(m[1].replace(/(\d)(st|nd|rd|th)/, '$1'));
  return isNaN(d) ? null : d.toISOString().slice(0, 10);
}

export function parseStart(text = '') {
  const m = String(text).match(new RegExp(`(?:start(?:ing)? date|start(?:s|ing)? (?:in|on)|anticipated start|program begins|begin(?:ning)? in)[:\\s]+((?:${MONTHS}|summer|fall|spring|winter)\\.?,? (?:of )?\\d{4})`, 'i'));
  return m ? m[1].replace(/\s+of\s+/i, ' ') : null;
}

export function parseEducation(text = '') {
  const t = String(text);
  const levels = [];
  if (/\b(high school diploma|ged)\b/i.test(t)) levels.push("High school");
  if (/\b(associate['’]?s? degree)\b/i.test(t)) levels.push("Associate");
  if (/\b(bachelor['’]?s?|b\.\s?s\.|b\.\s?a\.|\bbs\b|\bba\b|undergraduate degree|four[- ]year degree|4[- ]year degree|college degree)/i.test(t)) levels.push("Bachelor's");
  if (/\b(master['’]?s?|m\.\s?s\.|\bms\b|\bmba\b|graduate degree)\b/i.test(t)) levels.push("Master's");
  if (/\b(ph\.?\s?d|doctorate|doctoral)\b/i.test(t)) levels.push('PhD');
  const fieldsMatch = t.match(/degree (?:in|from an accredited [^,.]+ in)\s+([^.;\n]{3,200})/i);
  let fields = [];
  if (fieldsMatch) {
    fields = fieldsMatch[1].split(/,|\bor\b|\band\b|\//).map(s => s.replace(/\b(a |an |the |related (?:field|discipline)s?|similar|equivalent|technical field|quantitative field|etc\.?)\b/gi, '').trim()).filter(s => s.length > 2 && s.length < 50);
  }
  const gpa = (t.match(/(?:minimum|min\.?|cumulative|overall)?\s*gpa\s*(?:of|:)?\s*(\d\.\d{1,2})|(\d\.\d{1,2})\s*(?:\/\s*4\.0\s*)?(?:cumulative\s*|minimum\s*|or (?:higher|above|better)\s*)?gpa/i) || []).slice(1).find(Boolean);
  return { levels: [...new Set(levels)], fields: [...new Set(fields)].slice(0, 8), gpa: gpa ? parseFloat(gpa) : null };
}

/** Map degree fields mentioned in a posting ("Computer Science, Engineering") onto UMD majors. */
export function majorsFromFields(fields = [], family = null) {
  const out = new Set();
  for (const f of fields) {
    const fl = f.toLowerCase();
    for (const m of MAJORS) {
      const ml = m.name.toLowerCase();
      if (ml === fl || ml.includes(fl) || (fl.length > 5 && fl.includes(ml))) out.add(m.name);
      else if (fl === 'engineering' && m.college === 'Engineering') out.add(m.name);
      else if (/^(stem|science)$/.test(fl) && /Computer, Mathematical|Engineering/.test(m.college)) out.add(m.name);
      else if (/business/.test(fl) && m.college === 'Business') out.add(m.name);
    }
  }
  if (!out.size && family) majorsForFamily(family).slice(0, 8).forEach(n => out.add(n));
  return [...out].slice(0, 12);
}

function firstSentences(textLines, maxChars = 380) {
  const text = normalizeWhitespace(textLines.filter(l => !isBullet(l)).join(' '));
  if (!text) return '';
  const sentences = text.match(/[^.!?]+[.!?]+(?=\s|$)/g) || [text];
  let out = '';
  for (const s of sentences) {
    if ((out + s).length > maxChars && out) break;
    out += s;
  }
  return truncate(out.trim(), maxChars);
}

const EXPERIENCE_LINE = /\b(experience|familiar|exposure|knowledge|internship|project|coursework|course work|degree|certif|portfolio|research|background in|proficien|understanding of)\b/i;

function cleanBullets(arr, n = 8) {
  return arr.map(l => stripBullet(l)).filter(l => l.length > 12 && l.length < 400).slice(0, n);
}

/**
 * Main entry. job: { title, company, description, location, salary?, postedAt?, lat?, lng? }
 */
export function analyzeJob(job) {
  const text = job.description || '';
  const sec = splitSections(text);
  const reqText = [...sec.required, ...sec.logistics].join('\n');
  const prefText = sec.preferred.join('\n');
  const bodyText = [...sec.intro, ...sec.responsibilities].join('\n');
  const allRelevant = [bodyText, reqText, prefText].join('\n');

  const reqSkills = extractSkills(reqText);
  const prefSkills = extractSkills(prefText);
  const bodySkills = extractSkills(bodyText);
  const reqNames = new Set(reqSkills.map(s => s.name));
  let required = reqSkills.map(s => s.name);
  let preferred = prefSkills.map(s => s.name).filter(n => !reqNames.has(n));
  if (!required.length) {
    // No explicit requirements section: treat skills in the body as required signals.
    required = bodySkills.map(s => s.name).filter(n => !preferred.includes(n));
  } else {
    // Skills only mentioned in responsibilities count as "used on the job" -> preferred.
    for (const s of bodySkills) if (!reqNames.has(s.name) && !preferred.includes(s.name)) preferred.push(s.name);
  }
  const cat = n => extractSkills(n)[0]?.category;
  const soft = new Set(extractSkills(allRelevant).filter(s => s.category === 'soft').map(s => s.name));
  const hardRequired = required.filter(n => !soft.has(n));
  const hardPreferred = preferred.filter(n => !soft.has(n));

  const yearsReq = parseYears(reqText || bodyText);
  const yearsPref = parseYears(prefText);
  const level = classifyLevel({ title: job.title, text: allRelevant, years: yearsReq });
  const clearance = parseClearance(allRelevant);
  const citizenship = parseCitizenship(allRelevant) || !!(clearance && clearance.level !== 'Public Trust');
  const sponsorship = citizenship && parseSponsorship(text) === 'unknown' ? 'no' : parseSponsorship(text);
  const education = parseEducation(reqText || allRelevant);
  const family = classifyRole(job.title, bodyText);
  const majors = majorsFromFields(education.fields, family);
  const salary = job.salary || parseSalaryText(text);
  const workMode = job.workMode || parseWorkMode(text, job.location);
  const deadline = job.deadline || parseDeadline(text);
  const startDate = parseStart(text);

  const summary = firstSentences(sec.responsibilities.length ? sec.responsibilities : sec.intro) || firstSentences(sec.intro);
  const responsibilities = cleanBullets(sec.responsibilities.filter(isBullet).length ? sec.responsibilities.filter(isBullet) : sec.responsibilities, 8);
  const requirements = cleanBullets(sec.required, 10);
  const preferredQuals = cleanBullets(sec.preferred, 8);
  const benefits = cleanBullets(sec.benefits.filter(isBullet), 8);

  // Preferred experiences: posting-provided first, then generated from the role family.
  const fromPosting = preferredQuals.filter(l => EXPERIENCE_LINE.test(l)).map(t => ({ text: t, source: 'posting' }));
  const generated = [];
  const fam = family ? ROLE_FAMILIES[family] : null;
  if (fam) {
    const focus = (hardRequired.length ? hardRequired : hardPreferred.length ? hardPreferred : fam.coreSkills).slice(0, 3);
    const skillsPhrase = focus.length > 1 ? focus.slice(0, -1).join(', ') + ' and ' + focus.at(-1) : focus[0] || 'the core tools for this role';
    for (const tpl of fam.experiences) generated.push({ text: tpl.replace('{skills}', skillsPhrase), source: 'generated' });
  }
  if (clearance && !generated.some(g => /clearance/i.test(g.text))) {
    generated.push({ text: clearance.activeRequired ? `An active ${clearance.level} clearance (required by this posting)` : `Eligibility to obtain a ${clearance.level} clearance${clearance.poly ? ' with ' + clearance.poly.toLowerCase() : ''} (U.S. citizenship and a clean background check)`, source: 'generated' });
  }
  const preferredExperiences = [...fromPosting.slice(0, 4), ...generated].slice(0, 7);

  return {
    family,
    familyLabel: fam?.label || null,
    level,
    levelLabel: LEVEL_LABELS[level],
    yearsRequired: yearsReq,
    yearsPreferred: yearsPref,
    skills: {
      required: hardRequired.slice(0, 14),
      preferred: hardPreferred.slice(0, 12),
      soft: [...soft].slice(0, 6),
    },
    skillCategories: [...new Set([...hardRequired, ...hardPreferred].map(cat).filter(Boolean))],
    clearance,
    citizenshipRequired: citizenship,
    sponsorship,
    education,
    majors,
    salary,
    workMode,
    deadline,
    startDate,
    summary,
    responsibilities,
    requirements,
    preferredQualifications: preferredQuals,
    preferredExperiences,
    benefits,
  };
}
