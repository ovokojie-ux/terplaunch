// Resume parsing + scoring. Runs entirely in the browser (privacy) and on the server (API).

import { extractSkills, categoryOf } from './skills.js';
import { lines as toLines, isBullet, stripBullet, normalizeWhitespace } from './text.js';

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

function sectionOf(line) {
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
  [/^helped (to |with |in )?/i, 'Supported', '“Helped” undersells your role — say exactly what you did.'],
  [/^assisted (with |in )?/i, 'Supported', '“Assisted” is vague — name your specific contribution.'],
  [/^worked (on|with) /i, 'Built', '“Worked on” is vague — use a verb that shows what you produced.'],
  [/^(was )?involved in /i, 'Contributed to', '“Involved in” hides your role.'],
  [/^participated in /i, 'Contributed to', '“Participated in” is passive — what did you contribute?'],
  [/^tasked with /i, 'Delivered', 'Say what you delivered, not what you were assigned.'],
  [/^in charge of /i, 'Led', 'Use a leadership verb directly.'],
  [/^(i |we )/i, '', 'Drop first-person pronouns on resumes.'],
];

const BUZZWORDS = /\b(hard[- ]working|hard worker|team player|go[- ]getter|self[- ]motivated|detail[- ]oriented|results[- ]driven|passionate|synergy|think outside the box|dynamic|motivated individual|people person|fast learner|quick learner|proactive|go-getter)\b/gi;

const QUANT = /(\d|%|\$|\bone\b|\btwo\b|\bthree\b|\bfour\b|\bfive\b|\bten\b|\bdozens?\b|\bhundreds?\b|\bthousands?\b|\bdoubl|\btripl|\bhalf\b)/i;

const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DATE_RE = new RegExp(`\\b(${MONTH}\\.?\\s+\\d{4}|\\d{1,2}/\\d{4}|(?:spring|summer|fall|winter)\\s+\\d{4}|\\d{4}\\s*[-–—]\\s*(?:\\d{4}|present|current)|present)\\b`, 'gi');

export function parseResume(rawText = '') {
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

  const bulletSections = ['experience', 'projects', 'leadership', 'publications'];
  const bullets = [];
  for (const sec of bulletSections) {
    for (const l of sections[sec] || []) {
      if (isBullet(l)) bullets.push({ section: sec, text: stripBullet(l) });
      else {
        // PDFs often lose bullet glyphs: treat verb-led sentence lines as bullets.
        const first = l.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, '');
        const looksLikeHeaderLine = DATE_RE.test(l) && l.length < 110; DATE_RE.lastIndex = 0;
        if (!looksLikeHeaderLine && l.length > 12 && !/[|,]\s*$/.test(l) && (ACTION_VERBS.has(first) || PRESENT_TO_PAST[first] || /^(responsible|helped|assisted|worked|participated|involved|tasked)/i.test(first))) {
          bullets.push({ section: sec, text: l });
        } else if (bullets.length && bullets.at(-1).section === sec && /^[a-z(]/.test(l) && bullets.at(-1).text.length < 260) {
          bullets.at(-1).text += ' ' + l; // wrapped continuation line
        }
      }
    }
  }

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

function suggestRewrite(b) {
  const issues = [];
  let s = b.text.replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  for (const [re, verb, why] of WEAK) {
    if (re.test(s)) {
      issues.push(why);
      const rest = s.replace(re, '');
      const g = /responsible|tasked|in charge|duties/i.test(re.source) ? rest.match(/^([a-z]+ing)\b/i) : null;
      // "Responsible for maintaining X" -> "Maintained X"
      if (g) s = gerundToPast(g[1]) + rest.slice(g[1].length);
      else s = (verb ? verb + ' ' : '') + rest;
      break;
    }
  }
  const firstWord = s.split(' ')[0];
  const lw = firstWord.toLowerCase();
  if (PRESENT_TO_PAST[lw] && b.section !== 'current') {
    issues.push('Use past tense for completed work (present tense only for a current role).');
    s = PRESENT_TO_PAST[lw].replace(/^./, c => c.toUpperCase()) + s.slice(firstWord.length);
  }
  if (!QUANT.test(s)) {
    issues.push('No numbers — add scale or results (how many, how much, how often, % change).');
    s += ', [result: e.g., “reducing processing time 30%” or “for 200+ users”]';
  }
  if (b.text.length > 230) issues.push('Too long — aim for one to two lines per bullet.');
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return issues.length ? { original: b.text, issues, suggestion: s } : null;
}

/**
 * Score a parsed resume. opts.targetSkills: [{name, count}] (most-demanded skills among jobs
 * that match the student's profile) — used for keyword-gap analysis.
 */
export function scoreResume(parsed, { targetSkills = [], profile = {} } = {}) {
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
  const actionStart = B.filter(b => ACTION_VERBS.has(b.text.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, ''))).length;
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
  const ingStarts = B.filter(b => /^[A-Z][a-z]+ing\b/.test(b.text)).length;
  add('language', 'Language & clarity', 10, [
    weak.length ? { points: Math.max(0, 5 - weak.length), severity: 'fix', text: `${weak.length} bullet${weak.length > 1 ? 's use' : ' uses'} weak phrasing (“responsible for”, “helped”, “worked on”…). See rewrites below.` } : { points: 5, severity: 'good', text: 'No weak “responsible for / helped with” phrasing.' },
    buzz.length ? { points: Math.max(0, 3 - buzz.length), severity: 'improve', text: `Buzzwords without evidence: ${buzz.join(', ')}. Show these traits through results instead.` } : { points: 3 },
    ingStarts > 1 ? { points: 0, severity: 'improve', text: `${ingStarts} bullets start with an -ing verb (“Managing…”). Use past tense for past roles, present tense for current ones.` } : { points: 2 },
  ]);

  const overall = cats.reduce((a, c) => a + c.score, 0);
  const grade = overall >= 90 ? 'A' : overall >= 80 ? 'B' : overall >= 70 ? 'C' : overall >= 60 ? 'D' : 'Needs work';
  const rewrites = B.map(suggestRewrite).filter(Boolean)
    .sort((a, b) => b.issues.length - a.issues.length).slice(0, 8);

  const priorities = cats.flatMap(c => c.findings.filter(f => f.severity === 'fix').map(f => ({ category: c.label, text: f.text })));

  return {
    overall,
    grade,
    categories: cats,
    priorities,
    rewrites,
    keywords: { present: present.map(s => s.name), missing: missing.map(s => ({ name: s.name, count: s.count, category: s.category })) },
    stats: { bullets: B.length, quantifiedPct: Math.round(100 * pct(quantified, B.length)), actionVerbPct: Math.round(100 * pct(actionStart, B.length)), words: parsed.words, pages: parsed.estPages },
  };
}
