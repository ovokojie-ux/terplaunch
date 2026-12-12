// Reading AP and IB results and college (dual enrollment) classes out of a transcript or score report.
// Works on plain text (from pdf.js, a .docx, or a paste), in the browser, so the transcript never leaves the device.
//
// The main job is telling an exam SCORE apart from a class GRADE:
//   "Calculus BC 5"            AP exam score (1–5) → UMD credit
//   "Biology HL 6"             IB exam score (1–7) → UMD credit
//   "AP Biology  A  1.0"       a high school class grade → no credit by itself; only the exam score counts
//   "PSY 101 Intro Psych 3.00 A"  a college class with its grade → transfer credit if the grade is high enough
import { examList } from './examCredit.js';

// Extra names people and score reports use for each exam, as regex sources over normalized text
// (lowercase, & → and, punctuation → spaces). The official chart names are added automatically.
const AP_ALIASES = {
  'african-american-studies': ['african american studies'],
  'art-history': ['art history', 'history of art'],
  'art-studio-drawing': ['(studio art|art and design) drawing', 'drawing (portfolio)?'],
  'art-studio-2d-design': ['2 ?d (art and )?design', 'studio art 2 ?d( design)?', 'art and design 2 ?d'],
  'art-studio-3d-design': ['3 ?d (art and )?design', 'studio art 3 ?d( design)?', 'art and design 3 ?d'],
  'chinese-language-and-culture': ['chinese( language)?'],
  'computer-science-a': ['comp(uter)? sci(ence)? a', 'csa'],
  'computer-science-principles': ['comp(uter)? sci(ence)? principles', 'csp'],
  'economics-macro': ['macro ?economics', 'macro'],
  'economics-micro': ['micro ?economics', 'micro'],
  'biology': ['bio'],
  'chemistry': ['chem'],
  'english-language-and-composition': ['lang', 'english lang(uage)?( and comp(osition)?)?', 'lang(uage)? and comp(osition)?'],
  'english-literature-and-composition': ['lit', 'english lit(erature)?( and comp(osition)?)?', 'lit(erature)? and comp(osition)?'],
  'environmental-science': ['environmental science', 'enviro(nmental)? sci', 'apes'],
  'french-language-and-culture': ['french( language)?'],
  'geography-human': ['human geography', 'human geo'],
  'german-language-and-culture': ['german( language)?'],
  'government-and-politics-us': ['(u ?s|united states|american) gov(ernment|t)?( and politics)?', 'gov(ernment|t)? and politics (u ?s|united states)', 'us gov'],
  'government-and-politics-comparative': ['comp(arative)? gov(ernment|t)?( and politics)?', 'gov(ernment|t)? and politics comparative'],
  'history-united-states': ['(u ?s|united states|american) history', 'apush'],
  'history-european': ['european history', 'euro history'],
  'history-world': ['world history( modern)?'],
  'italian-language-and-culture': ['italian( language)?'],
  'japanese-language-and-culture': ['japanese( language)?'],
  'latin': ['latin( vergil)?'],
  'math-precalculus': ['pre ?calc(ulus)?'],
  'math-calculus-ab': ['calc(ulus)? ab'],
  'math-calculus-bc': ['calc(ulus)? bc'],
  'math-calculus-bc-w-ab-subscore': ['calc(ulus)? ab sub ?score( grade)?', 'ab sub ?score'],
  'music-theory': ['music theory'],
  'physics-c-mechanics': ['physics c mech(anics)?'],
  'physics-c-electricity-and-magnetism': ['physics c (electricity and magnetism|e and m|e ?m)'],
  'physics-1': ['physics 1( algebra based)?'],
  'physics-2': ['physics 2( algebra based)?'],
  'psychology': ['psych(ology)?'],
  'spanish-language-and-culture': ['spanish lang(uage)?( and culture)?'],
  'spanish-literature-and-culture': ['spanish lit(erature)?( and culture)?'],
  'statistics': ['stat(istic)?s?'],
  'ap-research': ['research'],
  'ap-seminar': ['seminar'],
};

const IB_ALIASES = {
  'biology': ['bio'],
  'chemistry': ['chem'],
  'social-and-cultural-anthropology-anthropology': ['(social and cultural )?anthropology'],
  'design-technology-architecture': ['design tech(nology)?'],
  'visual-arts-art': ['visual arts?'],
  'business-management-business': ['business( management)?'],
  'computer-science': ['comp(uter)? sci(ence)?'],
  'english-a-literature-english': ['english a lit(erature)?', '(language a )?literature english', 'english literature'],
  'english-a-language-and-literature-english': ['english a lang(uage)? and lit(erature)?', '(language a )?lang(uage)? and lit(erature)? english', 'english lang(uage)? and lit(erature)?'],
  'english-literature-and-performance-english': ['(english )?lit(erature)? and performance'],
  'english-b-english': ['english b'],
  'english-ab-initio-english': ['english ab initio'],
  'environmental-systems-and-societies-environmental-studies': ['environmental systems( and societies)?', 'ess'],
  'global-politics-government': ['global politics'],
  'greek-modern-a-language-and-literature-greek': ['modern greek'],
  'classical-languages-greek-greek': ['classical greek'],
  'history': ['history( route [12])?'],
  'history-africa-history': ['history (of )?(africa|africa and the middle east)'],
  'history-americas-history': ['history (of )?(the )?americas'],
  'history-europe-history': ['history (of )?europe'],
  'history-asia-and-oceania-history': ['history (of )?asia( and oceania)?'],
  'information-technology-in-a-global-society-information-technology': ['itgs', 'information technology( in a global society)?'],
  'sports-exercise-and-health-science-kinesiology': ['sports exercise and health science', 'sehs'],
  'classical-languages-latin-latin': ['latin'],
  'analysis-approaches-mathematics': ['math(ematics)? (analysis and approaches|aa)', 'analysis and approaches'],
  'applications-interpretation-mathematics': ['math(ematics)? (applications and interpretation|ai)', 'applications and interpretation'],
  'persian-a-literature-persian': ['persian'],
  'world-religions-religion': ['world religions'],
};

// IB language exams: "Spanish B", "French ab initio", "Chinese A: Language and Literature", "Mandarin B".
const IB_LANGS = { arabic: 'arabic', chinese: 'chinese|mandarin|cantonese', french: 'french', german: 'german', hebrew: 'hebrew', hindi: 'hindi', italian: 'italian', japanese: 'japanese', korean: 'korean', portuguese: 'portuguese', russian: 'russian', spanish: 'spanish', swahili: 'swahili', thai: 'thai' };
const IB_LANG_TAIL = '( (a|b))?( ab initio)?( (language and literature|lang and lit|literature|lit))?( (a|b))?';

const norm = s => ' ' + String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9+]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
const official = name => name.replace(/\s*\(\d+\)\s*$/, '').replace(/^Math-/, '').replace(/^AP /, '');

let MATCHERS = null;
function matchers() {
  if (MATCHERS) return MATCHERS;
  const build = (kind, aliases) => examList(kind).map(e => {
    const short = e.id.slice(kind.length + 1);
    const pats = [...(aliases[short] || [])];
    const off = norm(official(e.name)).trim();
    pats.push(off.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (kind === 'ib') {
      const lang = Object.keys(IB_LANGS).find(l => short.startsWith(l + '-all-exam-types'));
      if (lang) pats.push(`(${IB_LANGS[lang]})${IB_LANG_TAIL}`);
    }
    return { kind, id: e.id, name: e.name, levels: e.levels, re: new RegExp(` (${pats.join('|')}) `, 'g') };
  });
  MATCHERS = { ap: build('ap', AP_ALIASES), ib: build('ib', IB_ALIASES) };
  return MATCHERS;
}

/** Every exam named in a normalized line, longest first, without overlaps: [{ m, start, end }]. */
function findExams(n, kind) {
  const hits = [];
  for (const m of matchers()[kind]) {
    m.re.lastIndex = 0;
    for (let r; (r = m.re.exec(n));) { hits.push({ m, start: r.index, end: r.index + r[0].length - 1 }); m.re.lastIndex = r.index + 1; }
  }
  hits.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const out = [];
  for (const h of hits) if (!out.some(o => h.start < o.end && o.start < h.end)) out.push(h);
  return out.sort((a, b) => a.start - b.start);
}

const LETTER = /^[a-f][+-]?$/i;
// Lines that look like AP/IB but aren't exams that earn credit.
const IGNORE = /\b(theory of knowledge|tok|extended essay|creativity activity|cas|total points|diploma points|bonus points|ap scholar|capstone diploma|ib diploma|diploma programme|predicted|anticipated|international scholar|national ap)\b/;
const DATES = /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{1,2}[/-](19|20)\d{2}\b|\b(19|20)\d{2}\b|\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b\.?|\b(grade|gr)\.?\s*\d{1,2}\b|\b\d{1,2}(st|nd|rd|th)\b|\b(s|q|t|sem|term|semester|quarter)\s?[1-4]\b/gi;
// Words that may sit on a score line without making it something else.
const FILLER = new Set(['score', 'scores', 'exam', 'exams', 'ap', 'ib', 'hl', 'sl', 'higher', 'standard', 'level', 'advanced', 'placement', 'the', 'final', 'grade', 'result', 'results', 'session', 'subject', 'n', 'a', 'and', 'of', 'in', 'on', 'extremely', 'well', 'qualified', 'possibly', 'no', 'recommendation']);

/** Tokens of the text left over in one part of a line: scores (1–7), class grades (letters or 50–100), and leftover words. */
function readTail(s) {
  const out = { score: null, grade: null, words: [] };
  for (const raw of s.replace(/\|/g, ' ').split(/\s+/).filter(Boolean)) {
    const t = raw.replace(/^[([{"'*]+|[)\]}"',.;:*]+$/g, '');
    if (!/[a-z0-9]/i.test(t)) continue;
    if (/^[1-7]$/.test(t)) { out.score ??= +t; continue; }
    if (/^\d{2,3}(\.\d+)?%?$/.test(t) && +t.replace('%', '') >= 50 && +t.replace('%', '') <= 100) { out.grade ??= t; continue; }
    if (/^\d+(\.\d+)?%$/.test(t)) { out.grade ??= t; continue; }
    if (LETTER.test(t) && t === t.toUpperCase()) { out.grade ??= t; continue; }
    if (/^\d*\.\d+$/.test(t) || /^\d+$/.test(t)) continue; // credits, GPA points, grade levels
    out.words.push(t.toLowerCase());
  }
  return out;
}

// College course codes: "PSY 101", "ENGL1010", "MATH-181H". Not "AP 101", not "SP 2024".
const COURSE = /\b([A-Z]{2,5})[ -]?(\d{3,4}[A-Z]?)\b/;
const NOT_PREFIX = /^(AP|IB|HL|SL|GR|SEM|FA|SP|SU|WI|FALL|SPR|SPRG|SUM|WIN|TERM|ID|NO|PG|PAGE|GPA|SAT|ACT|PSAT|CEEB|USA|MD|DC|VA|ZIP)$/;
const COLLEGE_GRADE = /^([A-F][+-]?|P|S|CR|NC|W|WD|WF|I|IP|U|AU|TR|T)$/;
const NO_CREDIT_GRADES = /^(F|W|WD|WF|I|IP|U|NC|AU|IP)$/;
const HS_CUE = /\b(ap|ib|honors|hon|hnrs|pre ap|gt|magnet)\b/;
const DUAL_CUE = /\b(de|dual|dual enrollment|dual credit|concurrent|early college|college|community college|cc)\b/;
const HS_DOC = /high school|grade level|graduation requirements|weighted gpa|class rank|guidance/i;

function titleCase(s) {
  if (s !== s.toUpperCase()) return s;
  return s.toLowerCase().replace(/\b([a-z])/g, c => c.toUpperCase()).replace(/\b(Ii|Iii|Iv|Vi)\b/g, w => w.toUpperCase()).replace(/\b(And|Of|To|In|For|The)\b/g, (w, _, i) => (i ? w.toLowerCase() : w));
}

const SCHOOL = /\b((?:[A-Z][A-Za-z.'&-]*\s+){0,4}(?:Community College|College|University|COMMUNITY COLLEGE|COLLEGE|UNIVERSITY)(?:\s+(?:of|OF)(?:\s+[A-Z][A-Za-z.'-]*){1,3})?)\b/g;
/** The first college or university named in the text ("Montgomery College"), skipping "College Board" and the like. */
function collegeName(text) {
  for (const m of String(text).matchAll(SCHOOL)) {
    const n = m[1].replace(/^(The|At|From|Of|THE|AT|FROM|OF)\s+/, '').trim();
    const next = text.slice(m.index + m[0].length, m.index + m[0].length + 8);
    if (/^(college|university|community college)$/i.test(n) || /board|transcript|credit|level|course|record|prep/i.test(n) || /^\s*(board|prep|credit|level)/i.test(next)) continue;
    return titleCase(n);
  }
  return '';
}

function readCollegeLine(line, hsDoc) {
  const code = line.match(COURSE);
  if (!code || NOT_PREFIX.test(code[1]) || /^(19|20)\d{2}$/.test(code[2])) return null;
  const n = norm(line);
  if (HS_CUE.test(n) && !DUAL_CUE.test(n)) return null;
  const after = line.slice(code.index + code[0].length);
  const toks = after.replace(/\|/g, ' ').split(/\s+/).filter(Boolean);
  let grade = null, gradeAt = -1, credits = null;
  toks.forEach((t, i) => {
    const c = t.replace(/[,;:]+$/, '');
    if (/^\d(\.\d{1,2})?$/.test(c) && credits == null && +c > 0 && +c <= 6) credits = +c;
    if (COLLEGE_GRADE.test(c)) {
      // Roman numerals and articles in titles ("Calculus I", "A Survey of…") aren't grades.
      const prev = toks[i - 1]?.replace(/[,;:]+$/, ''), next = toks[i + 1] || '';
      if ((c === 'I' || c === 'T') && !(prev && /^\d+(\.\d+)?$/.test(prev))) return;
      if (c === 'A' && /^[A-Za-z][A-Za-z'-]+$/.test(next) && !COLLEGE_GRADE.test(next)) return;
      grade = c; gradeAt = i;
    }
  });
  if (!grade) return null;
  const dual = DUAL_CUE.test(n);
  // On a high school transcript most course numbers are the school's own; a college class says so, or carries college credits.
  if (hsDoc && !dual && !(credits >= 2)) return null;
  if (!hsDoc && credits != null && credits < 1) return null;
  let guessed = false;
  // Missing, or high school credit (1.0) for a dual enrollment class: most college classes are 3 credits.
  if (credits == null || credits < 1 || (hsDoc && credits < 2)) { credits = 3; guessed = true; }
  const stop = toks.findIndex((t, i) => i === gradeAt || /^\d+(\.\d+)?$/.test(t.replace(/[,;:]+$/, '')));
  const title = titleCase(toks.slice(0, stop < 0 ? toks.length : stop).join(' ').replace(/[|,;:\s]+$/, '').trim());
  return { code: `${code[1]} ${code[2]}`, title, credits: Math.min(6, Math.max(1, Math.round(credits))), creditsGuessed: guessed, grade };
}

/**
 * Read a transcript or score report. Returns:
 *   exams    [{ kind, exam, name, score, level?, levelGuessed?, line }]   exam scores that can earn credit
 *   grades   [{ kind, exam, name, grade, level?, line }]                  AP/IB CLASS grades (high school), not exam scores
 *   classes  [{ name, code, title, credits, creditsGuessed, grade, earns, note, line }]   college classes
 *   unknown  [line]   lines that mention AP or IB but that we couldn't place
 */
export function readTranscript(text) {
  const src = String(text || '').slice(0, 200000);
  const lines = src.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 3000);
  const all = norm(src);
  const ibDoc = /international baccalaureate| ibo | ib results | ib diploma | ib candidate /.test(all);
  const apDoc = /college board| ap score| ap exam| advanced placement/.test(all);
  const docKind = ibDoc && !apDoc ? 'ib' : apDoc && !ibDoc ? 'ap' : null;
  const hsDoc = HS_DOC.test(src);
  const school = collegeName(src);
  const exams = [], grades = [], classes = [], unknown = [];

  for (const line of lines) {
    if (line.length > 400) continue;
    const n = norm(line);
    // College class first: a course code with a college grade.
    const c = readCollegeLine(line, hsDoc);
    if (c) {
      const earns = !NO_CREDIT_GRADES.test(c.grade);
      const isD = /^D/.test(c.grade);
      const note = !earns
        ? (c.grade === 'F' ? 'An F doesn’t earn credit.' : c.grade.startsWith('W') ? 'A withdrawal doesn’t earn credit.' : c.grade === 'I' || c.grade === 'IP' ? 'Not finished yet, so no credit until there’s a final grade.' : 'This grade doesn’t earn transfer credit.')
        : isD ? 'UMD takes a D only from a Maryland public college (like a community college). From other schools it needs a C- or better.' : '';
      const at = collegeName(line) || school;
      const name = `${c.code}${c.title ? ' ' + c.title : ''}${at ? ', ' + at : ''}`.slice(0, 80);
      classes.push({ ...c, name, earns, note, line });
      continue;
    }
    if (IGNORE.test(n) || / pre ap /.test(n)) continue;
    const cueIB = / (ib|hl|sl|higher level|standard level|international baccalaureate) /.test(n);
    const cueAP = / (ap|advanced placement) /.test(n);
    const kinds = cueIB && !cueAP ? ['ib'] : cueAP && !cueIB ? ['ap'] : docKind ? [docKind] : ['ap', 'ib'];
    // Dates and grade levels would read as scores ("May 2024", "Grade 11", "S1").
    const clean = norm(line.replace(DATES, ' '));
    let placed = false;
    for (const kind of kinds) {
      const hits = findExams(clean, kind);
      if (!hits.length) continue;
      const found = [];
      hits.forEach((h, i) => {
        // What follows the exam name (up to the next exam) is its score or grade; "5 Biology" puts it before.
        const origTail = tailOf(line, h.m, i === hits.length - 1);
        const after = readTail(origTail ?? clean.slice(h.end, hits[i + 1]?.start ?? clean.length));
        const before = i === 0 ? readTail(clean.slice(0, h.start)) : { score: null, grade: null, words: [] };
        const grade = after.grade ?? before.grade;
        const score = after.score ?? (after.grade ? null : before.score);
        found.push({ h, grade, score, words: [...after.words, ...before.words] });
      });
      for (const f of found) {
        const m = f.h.m;
        const levelM = clean.match(/ (hl|sl|higher level|standard level) /);
        const level = kind === 'ib' ? (levelM ? (/^(hl|higher)/.test(levelM[1]) ? 'HL' : 'SL') : null) : undefined;
        const lv = kind === 'ib' ? (level && m.levels.includes(level) ? level : m.levels.includes('HL') ? 'HL' : m.levels[0]) : undefined;
        const base = { kind, exam: m.id, name: m.name, ...(kind === 'ib' ? { level: lv, levelGuessed: !level } : {}), line };
        if (f.grade) {
          // A letter grade or a percent is a class grade. Only say so when the line says AP/IB; otherwise it's just a class.
          if (cueAP || cueIB) grades.push({ ...base, grade: f.grade });
          placed = placed || cueAP || cueIB;
          continue;
        }
        if (f.score == null) continue;
        if (kind === 'ap' && f.score > 5) continue;
        // Without "AP"/"IB" on the line or a score report around it, take only bare "Exam  Score" lines.
        if (!cueAP && !cueIB && !docKind && f.words.some(w => !FILLER.has(w))) continue;
        exams.push({ ...base, score: f.score });
        placed = true;
      }
      if (placed) break;
    }
    if (!placed && (cueAP || cueIB) && /\d|[A-F][+-]?\b/.test(line) && unknown.length < 12) unknown.push(line);
  }

  // A retaken exam: keep the best score. An exam with a score makes its class grade line redundant.
  const best = new Map();
  for (const e of exams) {
    const k = `${e.exam}|${e.level || ''}`;
    if (!best.has(k) || best.get(k).score < e.score) best.set(k, e);
  }
  const scored = new Set([...best.values()].map(e => e.exam));
  const seenG = new Set();
  return {
    exams: [...best.values()],
    grades: grades.filter(g => !scored.has(g.exam) && !seenG.has(g.exam) && seenG.add(g.exam)),
    classes,
    unknown,
    school,
  };
}

// The text after the exam's name in the original line, when there's a single exam on it (keeps "A-" and "B+" intact).
function tailOf(line, m, last) {
  if (!last) return null;
  const n = norm(line.replace(DATES, ' '));
  m.re.lastIndex = 0;
  let r, end = -1;
  while ((r = m.re.exec(n))) { end = r.index + r[0].length - 1; m.re.lastIndex = r.index + 1; }
  if (end < 0) return null;
  // Map the normalized position back to the original by counting word characters.
  const wordsBefore = n.slice(0, end).replace(/[^a-z0-9+]/g, '').length;
  const orig = line.replace(DATES, ' ').replace(/&/g, ' and ');
  let count = 0, i = 0;
  for (; i < orig.length && count < wordsBefore; i++) if (/[a-z0-9+]/i.test(orig[i])) count++;
  return orig.slice(i);
}

