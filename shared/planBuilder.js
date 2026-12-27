// Build a personal 4-year plan: start from the department's own sample plan (shared/data/requirements/), keep every
// required course, and fill each open slot (a "choose from" requirement, a Gen Ed, a free elective) with a real UMD
// course that fits the student's interests and dream job, is offered that semester, and has its prerequisites earlier
// in the plan. Credit coming in (AP/IB, college classes) takes courses off the plan and frees those slots. Then the plan is checked against
// every requirement with validatePlan, so the student can see it covers everything.
//
// buildPlan({ program, option, catalog, interests, career, prior, priorCredits, swaps }) -> { terms, check, notes, incoming }
//   catalog   shared/courseFacts.js catalogFrom(...) (the server passes one built from the full database)
//   interests ['robotics', 'music', ...]     career   an O*NET career ({ title, description, tasks, skills, knowledge, hotTechnology })
//   prior     course codes already earned (AP/IB/transfer), or { code, credits }
//   priorCredits  other credit coming in that isn't a specific UMD course (elective AP credit, college classes
//                 with no UMD equivalent). It counts toward the 120, not toward a requirement.
//   swaps     { 'termIndex:itemIndex': 'CODE' } the student's own picks, kept as they are
import { sampleFor, validatePlan, parseSlot, matchesPattern, isPattern, parseItem, GEN_ED_SLOTS, GEN_ED_TITLES } from './requirements.js';
import { prereqStatus, prereqSummary, prereqCodes } from './prereqs.js';

// ---------- what the student cares about

const STOP = new Set('a an and are as at be by for from in into is it its of on or that the their this to with within using use used work works working other such may can will about through including include includes various data'.split(' '));
const stem = w => (w.length > 5 ? w.slice(0, 5) : w);
const tokens = text => String(text || '').toLowerCase().split(/[^a-z0-9+#]+/).filter(Boolean);
export const words = text => String(text || '').toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').split(' ').filter(w => w.length >= 3 && !STOP.has(w));

// O*NET knowledge areas -> UMD subjects that teach them (a small nudge toward the right departments).
export const KNOWLEDGE_SUBJECTS = {
  'Administration and Management': ['BMGT'], 'Economics and Accounting': ['ECON', 'BMGT'], 'Sales and Marketing': ['BMGT'],
  'Personnel and Human Resources': ['BMGT', 'PSYC'], 'Computers and Electronics': ['CMSC', 'INST', 'ENEE'], 'Mathematics': ['MATH', 'STAT'],
  'Engineering and Technology': ['ENES', 'ENME', 'ENEE'], 'Design': ['ARTT', 'ARCH', 'ENME'], 'Mechanical': ['ENME'],
  'Physics': ['PHYS'], 'Chemistry': ['CHEM'], 'Biology': ['BSCI'], 'Psychology': ['PSYC'], 'Sociology and Anthropology': ['SOCY', 'ANTH'],
  'Geography': ['GEOG'], 'Medicine and Dentistry': ['BSCI', 'KNES'], 'Therapy and Counseling': ['PSYC', 'EDCP'],
  'Education and Training': ['EDHD', 'EDCP'], 'English Language': ['ENGL'], 'Foreign Language': ['SPAN', 'FREN', 'CHIN', 'ARAB'],
  'Fine Arts': ['ARTT', 'MUSC', 'THET', 'DANC'], 'History and Archeology': ['HIST'], 'Philosophy and Theology': ['PHIL', 'RELS'],
  'Public Safety and Security': ['CCJS'], 'Law and Government': ['GVPT', 'CCJS'], 'Communications and Media': ['COMM', 'JOUR'],
  'Telecommunications': ['ENEE'], 'Building and Construction': ['ENCE'], 'Food Production': ['NFSC', 'AGNR'],
};

/** How rare each word is across the catalog: common words ("science", "learning") count for less. */
export function wordRarity(catalog) {
  if (catalog._rarity) return catalog._rarity;
  const df = new Map();
  const list = catalog.list();
  for (const c of list) for (const s of new Set(words(`${c.title} ${c.description}`).map(stem))) df.set(s, (df.get(s) || 0) + 1);
  const n = list.length || 1;
  const top = Math.log(n / 3);
  // 1 for a word in a handful of courses, about 0.25 for one in a quarter of them; unknown words count fully.
  const r = s => (df.has(s) ? Math.max(0.15, Math.min(1, Math.log(n / df.get(s)) / top)) : 1);
  Object.defineProperty(catalog, '_rarity', { value: r, enumerable: false });
  return r;
}

/**
 * What the student cares about: interest phrases (strongest; "machine learning" has to appear as both words),
 * words from the dream job (weighted by how distinctive they are), and the major itself.
 */
export function makeTaste({ interests = [], career = null, major = '', catalog = null } = {}) {
  const rarity = catalog ? wordRarity(catalog) : () => 1;
  const phrases = interests.map(i => String(i).trim()).filter(Boolean).map(i => ({ text: i.toLowerCase(), stems: [...new Set(words(i).map(stem))] })).filter(p => p.stems.length);
  const w = new Map(); // stem -> { weight, label }
  const add = (text, weight, labelFor) => {
    for (const x of words(text)) {
      const s = stem(x), ww = weight * rarity(s), cur = w.get(s);
      if (!cur || cur.weight < ww) w.set(s, { weight: ww, label: labelFor(x) });
    }
  };
  const subjects = new Map();
  if (career) {
    const job = career.title;
    add(job, 1.5, () => `skills for ${job}`);
    // Software counts only by its whole name ("Power BI", not "power"); vendor names are dropped ("Microsoft Excel" -> "Excel").
    for (const t of career.hotTechnology || []) {
      const full = t.replace(/ software$/i, '');
      const short = full.replace(/^(Microsoft|IBM|Autodesk|Adobe|Oracle|Dassault Systemes|The MathWorks|Google|Apple|SAS Institute|Amazon)\s+/i, '');
      const name = /^(teams|word|outlook|access|project|office|sheets|docs|drive|dynamics|analytics|forms|publisher|visio|statistics|planner|sharepoint designer)$/i.test(short) ? full : short;
      const exact = tokens(name);
      if (exact.length > 1 || exact[0]?.length >= 3) phrases.push({ text: name, label: `${name} (used by ${job})`, exact, title: 3, desc: 2 });
    }
    for (const k of career.knowledge || []) { add(k, 1, () => `${k.toLowerCase()} for ${job}`); for (const d of KNOWLEDGE_SUBJECTS[k] || []) if (!subjects.has(d)) subjects.set(d, `${k.toLowerCase()} for ${job}`); }
    for (const s of career.skills || []) add(s, 1, () => `${s.toLowerCase()} for ${job}`);
    // Words that come up again and again in the job's description and tasks.
    const all = words([career.description, ...(career.tasks || [])].join(' '));
    const freq = new Map();
    for (const x of all) freq.set(stem(x), (freq.get(stem(x)) || 0) + 1);
    for (const x of all) if (freq.get(stem(x)) >= 2) add(x, 1.5, () => `${x} (part of ${job.toLowerCase()} work)`);
  }
  add(major, 0.5, () => 'your major');
  return { w, phrases, rarity, subjects, empty: !phrases.length && !career };
}

/** How well a course fits, and why (the strongest reasons first). */
export function tasteScore(taste, course) {
  const reasons = new Map();
  let score = 0;
  const give = (label, n) => { score += n; reasons.set(label, (reasons.get(label) || 0) + n); };
  const title = new Set(words(course.title).map(stem));
  const desc = new Set(words(course.description).map(stem));
  let exactTitle, exactDesc; // whole words, for software names ("PowerPoint" is not "power")
  for (const p of taste.phrases) {
    const label = p.label || `your interest in ${p.text}`;
    if (p.exact) {
      exactTitle ??= new Set(tokens(course.title));
      exactDesc ??= new Set(tokens(course.description));
      if (p.exact.every(w => exactTitle.has(w))) give(label, p.title);
      else if (p.exact.every(w => exactTitle.has(w) || exactDesc.has(w))) give(label, p.desc);
      continue;
    }
    if (p.stems.every(s => title.has(s))) give(label, p.title ?? 8);
    else if (p.stems.every(s => title.has(s) || desc.has(s))) give(label, p.desc ?? 4);
    else if (p.stems.length > 1 && !p.label) { const part = p.stems.filter(s => title.has(s) || desc.has(s)).reduce((n, s) => n + taste.rarity(s), 0); if (part >= 1) give(label, part * 0.5); }
  }
  for (const s of title) { const t = taste.w.get(s); if (t) give(t.label, t.weight * 1.5); }
  for (const s of desc) { if (title.has(s)) continue; const t = taste.w.get(s); if (t) give(t.label, t.weight * 0.5); }
  if (taste.subjects.has(course.dept)) give(taste.subjects.get(course.dept), 1);
  return { score, why: [...reasons.entries()].sort((a, b) => b[1] - a[1]).filter(([, n]) => n >= 0.75).slice(0, 2).map(([l]) => l) };
}

// ---------- rules about who can take a course, and when

const STANDING = { sophomore: 30, junior: 60, senior: 90 };
/** null if the restriction allows this student at this point, else a reason. */
export function restrictionBlocks(text, { majorNames = [], creditsBefore = 0, planned = new Set() } = {}) {
  const t = String(text || '');
  if (!t) return null;
  const minCredits = +(/minimum of (\d+) credits/i.exec(t)?.[1] || 0) || STANDING[(/(sophomore|junior|senior) standing/i.exec(t)?.[1] || '').toLowerCase()] || 0;
  if (minCredits && creditsBefore < minCredits) return `needs ${minCredits}+ credits`;
  const notAfter = /must not have (?:completed|taken) ([^.;]+)/i.exec(t)?.[1];
  if (notAfter && [...notAfter.matchAll(/\b[A-Z]{4}\d{3}[A-Z]?\b/g)].some(m => planned.has(m[0]))) return 'not open after a course already in the plan';
  if (/must be in|must be a student|matriculated|permission of|honors|scholars|living.learning|cohort|program\b.*only/i.test(t)) {
    if (majorNames.some(n => n && t.toLowerCase().includes(n.toLowerCase()))) return null;
    return 'limited to certain students';
  }
  return null;
}

// ---------- the builder

const isLabCourse = (course, labs) => labs.has(course.id) || /\blab(oratory)?\b/i.test(course.title || '');
const slotNeed = (slot, program) => {
  if (slot.type === 'group') {
    const g = program.groups.find(x => x.id === slot.group);
    const area = slot.area && g?.areaTitles?.[slot.area];
    return (area || g?.title || slot.group) + (slot.lab ? ' (a lab)' : '');
  }
  if (slot.type === 'genEd') return slot.any ? 'Any Gen Ed you still need' : slot.parts.map(p => p.map(c => GEN_ED_TITLES[c] || c).join(' or ')).join(' + ');
  if (slot.type === 'elective') return slot.upper ? 'Upper-level elective' : 'Free elective';
  return 'Required';
};

function planFor(terms, prior, priorCredits = 0) {
  return { prior, priorCredits, terms: terms.map(t => ({ label: t.label, items: t.slots.map(s => s.value) })) };
}

export function buildPlan(args) {
  // Incoming credit may also replace the sample plan's free electives. Credit estimates are made before the
  // electives are filled, so if that leaves the plan short of its total, build again without it.
  const plan = build(args, true);
  return plan.check.rules.some(r => r.type === 'totalCredits' && r.status !== 'met') && plan.droppedElectives ? build(args, false) : plan;
}

function build({ program, option, catalog, interests = [], career = null, prior = [], priorCredits: otherCredits = 0, swaps = {} }, dropElectives) {
  const opt = option || program.options?.find(o => o.default)?.id || null;
  const groups = Object.fromEntries(program.groups.filter(g => !g.option || [].concat(g.option).includes(opt)).map(g => [g.id, g]));
  const labs = new Set([...(program.labs || []), ...Object.values(groups).flatMap(g => g.labs || [])]);
  const priorCodes = prior.map(p => (typeof p === 'string' ? p : p.code));
  const priorSet = new Set(priorCodes);
  const taste = makeTaste({ interests, career, major: program.name, catalog });
  const majorNames = [program.name, ...(program.track ? [program.track] : []), ...Object.values(groups).flatMap(g => groupDepts(g)).map(d => d)];
  const notes = [];
  let droppedElectives = false;
  const credit = code => catalog.get(code)?.credits ?? 3;

  // 1. The department's sample plan, slot by slot.
  // "Offered in fall" can only be judged when a fall schedule is loaded (same for spring).
  const loadedSeasons = new Set((catalog.terms || []).map(t => (/08$/.test(t.term) ? 'fall' : /01$/.test(t.term) ? 'spring' : null)).filter(Boolean));
  const seasonOf = label => {
    const s = /spring/i.test(label) ? 'spring' : /fall/i.test(label) ? 'fall' : null;
    return s && (!loadedSeasons.size || loadedSeasons.has(s)) ? s : null;
  };
  const terms = sampleFor(program, opt).map(t => ({
    label: t.label,
    season: seasonOf(t.label),
    slots: t.items.map(raw => ({ raw, slot: parseSlot(raw), value: raw })),
  }));
  const toElective = (s, credits, why) => {
    s.slot = { type: 'elective', credits, upper: false, raw: `~${credits}` };
    s.value = `~${credits}`;
    s.freed = why;
  };

  // 2. Credit coming in (AP/IB, college classes): a required course you already have frees its slot.
  for (const t of terms) for (const s of t.slots) {
    if (s.slot.type !== 'course') continue;
    const alt = s.slot.alts.find(a => a.every(c => priorSet.has(c)));
    if (alt) {
      const cr = s.slot.credits ?? alt.reduce((n, c) => n + credit(c), 0);
      toElective(s, cr, `${alt.join(' + ')} is covered by credit you’re coming in with (AP/IB or a college class).`);
      notes.push(`${alt.join(' + ')}: covered by credit you’re coming in with.`);
    }
  }
  // Requirements that aren't part of this degree option (B.S. courses in a B.A. plan) are free electives.
  for (const t of terms) for (const s of t.slots) if (s.slot.type === 'group' && !groups[s.slot.group]) toElective(s, s.slot.credits, null);

  // 3. Gen Ed: drop placeholders that nothing needs any more, and turn "any Gen Ed" into the specific ones still open.
  {
    const check = validatePlan(program, planFor(terms, prior, otherCredits), { facts: catalog.facts, option: opt });
    terms.forEach((t, ti) => t.slots.forEach((s, ii) => {
      if (s.slot.type !== 'genEd') return;
      const counts = check.items[ti][ii].genEd;
      if (!counts.length) { toElective(s, s.slot.credits, 'Your other classes already cover this Gen Ed.'); return; }
      if (s.slot.any) {
        const slot = GEN_ED_SLOTS.find(x => x.id === counts[0]);
        s.slot = { ...s.slot, any: false, parts: [slot.codes] };
      }
    }));
  }

  // 3b. Credit you already have shortens the plan instead of adding filler: drop freed slots while the total still
  // reaches the department's plan (counting AP/IB credit) and each semester stays full-time (12+ credits).
  {
    const slotCredits = s => s.slot.credits ?? (s.slot.type === 'course' ? s.slot.alts[0].reduce((n, c) => n + credit(c), 0) : 3);
    const priorCredits = otherCredits + prior.reduce((n, p) => n + (typeof p === 'string' ? credit(p) : p.credits ?? credit(p.code)), 0);
    const sampleTotal = sampleFor(program, opt).reduce((n, t) => n + t.items.reduce((m, raw) => { const sl = parseSlot(raw); return m + (sl.credits ?? (sl.type === 'course' ? sl.alts[0].reduce((k, c) => k + credit(c), 0) : 3)); }, 0), 0);
    const target = Math.max(sampleTotal, program.rules?.find(r => r.type === 'totalCredits')?.min || 120);
    let total = priorCredits + terms.reduce((n, t) => n + t.slots.reduce((m, s) => m + slotCredits(s), 0), 0);
    for (const t of terms) {
      for (let i = t.slots.length - 1; i >= 0; i--) {
        const s = t.slots[i];
        // Slots credit can replace: ones your credit freed, and the sample plan's own free electives.
        const elective = !s.freed && dropElectives && s.slot.type === 'elective' && !s.slot.upper;
        if (!priorCredits || !(s.freed || elective)) continue;
        const termCredits = t.slots.reduce((m, x) => m + slotCredits(x), 0);
        const cr = slotCredits(s);
        if (total - cr < target || termCredits - cr < 12) continue;
        t.slots.splice(i, 1);
        total -= cr;
        if (elective) droppedElectives = true;
        t.lighter = (t.lighter || 0) + cr;
      }
      if (t.lighter) notes.push(`${t.label} is ${t.lighter} credit${t.lighter > 1 ? 's' : ''} lighter thanks to credit you already have.`);
    }
  }

  // 4. Reserve every required course, so suggestions don't repeat them.
  const used = new Set(priorSet);
  for (const t of terms) for (const s of t.slots) if (s.slot.type === 'course' && s.slot.alts.length === 1) s.slot.alts[0].forEach(c => used.add(c));
  for (const c of [...used]) for (const x of catalog.get(c)?.crossListed || []) used.add(x);
  const groupState = {};
  const remaining = gid => terms.reduce((n, t) => n + t.slots.filter(s => s.slot.type === 'group' && s.slot.group === gid && !s.done).length, 0);
  const done = new Set(priorSet);
  let creditsBefore = 0;

  // 5. Fill semester by semester, so prerequisites can point back to earlier semesters.
  terms.forEach((t, ti) => {
    const now = new Set();
    const order = ['course', 'group', 'genEd', 'elective'];
    const slots = t.slots.map((s, ii) => ({ s, ii })).sort((a, b) => order.indexOf(a.s.slot.type) - order.indexOf(b.s.slot.type));
    for (const { s, ii } of slots) {
      const key = `${ti}:${ii}`;
      const ctx = { season: t.season, done, now, creditsBefore, year: Math.floor(ti / 2) + 1 };
      s.need = slotNeed(s.slot, program);
      if (swaps[key]) { take(s, swaps[key].split('+'), { status: 'chosen', why: ['your pick'] }, ctx); continue; }
      if (s.slot.type === 'course') { fillCourse(s, ctx); continue; }
      if (s.slot.type === 'group') { fillGroup(s, ctx); continue; }
      if (s.slot.type === 'genEd') { fillGenEd(s, ctx); continue; }
      fillElective(s, ctx);
    }
    for (const c of now) done.add(c);
    creditsBefore += t.slots.reduce((n, s) => n + (s.credits ?? s.slot.credits ?? 3), 0);
  });

  const check = validatePlan(program, planFor(terms, prior, otherCredits), { facts: catalog.facts, option: opt });
  return {
    program: program.id, option: opt, notes,
    terms: terms.map((t, ti) => ({
      label: t.label, season: t.season,
      credits: check.perTerm[ti], lighter: t.lighter || 0,
      items: t.slots.map((s, ii) => ({
        slot: s.raw, need: s.need, value: s.value, codes: s.codes || [], title: s.title || null,
        credits: check.items[ti][ii].credits, status: s.status || 'open', why: s.why || [], alternatives: s.alternatives || [],
        prereq: s.prereq || null, prereqText: s.prereqText || null, offered: s.offered ?? null, freed: s.freed || null,
        counts: { groups: check.items[ti][ii].groups, genEd: check.items[ti][ii].genEd },
      })),
    })),
    check, droppedElectives,
    // Credit you're coming in with: specific UMD courses, plus elective credit that only counts toward the 120.
    incoming: (() => { const courses = check.prior.reduce((n, x) => n + x.credits, 0); return { courses, other: otherCredits, total: courses + otherCredits }; })(),
  };

  // ---------- helpers (they share the state above)

  function take(s, codes, { status, why = [], alternatives = [] }, ctx) {
    const courses = codes.map(c => catalog.get(c));
    s.codes = codes;
    // A variable-credit course (CINE499, 1-3 credits) takes the credits the plan gives its slot, when they're allowed.
    const varies = codes.length === 1 && s.slot.credits && courses[0] && s.slot.credits !== courses[0].credits
      && s.slot.credits >= courses[0].credits && s.slot.credits <= courses[0].maxCredits;
    s.value = codes.join('+') + (codes.length === 1 && s.slot.credits && (!catalog.get(codes[0]) || varies) ? `:${s.slot.credits}` : '');
    s.title = courses.map(c => c?.title).filter(Boolean).join(' + ') || null;
    s.credits = varies ? s.slot.credits : codes.reduce((n, c) => n + credit(c), 0);
    s.status = status;
    s.why = why;
    s.alternatives = alternatives;
    const pre = courses.map(c => (c ? prereqStatus(c.prereq, ctx.done, new Set([...ctx.now, ...codes])) : 'yes'));
    s.prereq = pre.includes('no') ? 'no' : pre.includes('check') ? 'check' : 'yes';
    s.prereqText = courses.map(c => c && c.prereqText && prereqSummary(c.prereq)).filter(Boolean).join('; ') || null;
    s.offered = courses.every(c => !c || !ctx.season || c.seasons.includes(ctx.season));
    s.done = true;
    for (const c of codes) { used.add(c); ctx.now.add(c); for (const x of catalog.get(c)?.crossListed || []) used.add(x); }
  }

  /** Can this course go in this semester? -> null, or why not. */
  function blocked(c, ctx, { strictPrereq = false, allowUsed = false } = {}) {
    if (!c || !c.title) return 'not in the schedule';
    if (PROGRAM_ONLY.test(c.dept) && !majorNames.includes(c.dept)) return 'for students in a special program (Honors, Scholars...)';
    if (ARRANGED.test(c.title)) return 'set up one-on-one with a professor or employer, not a regular class';
    if (!allowUsed && used.has(c.id) && !(program.repeatable || []).some(r => matchesPattern(c.id, r))) return 'already in the plan';
    if (ctx.season && c.seasons.length && !c.seasons.includes(ctx.season)) return `not offered in ${ctx.season} (Fall 2026/Spring 2027 schedules)`;
    if (!c.seasons.length) return 'not on recent schedules';
    const p = prereqStatus(c.prereq, ctx.done, ctx.now);
    if (p === 'no' || (strictPrereq && p !== 'yes')) return 'prerequisites not in the plan yet';
    const r = restrictionBlocks(c.restriction, { majorNames, creditsBefore: ctx.creditsBefore, planned: used });
    if (r) return r;
    // The major's per-semester limits (3 PSYC courses, 2 labs).
    for (const rule of program.rules || []) {
      if (rule.type !== 'maxPerTerm') continue;
      const counts = code => (rule.labs ? (program.labs || []).includes(code) : rule.match.some(m => matchesPattern(code, m)) && !(rule.exclude || []).includes(code));
      if (counts(c.id) && [...ctx.now].filter(counts).length >= rule.max) return `the major allows ${rule.max} of these per semester`;
    }
    return null;
  }

  // Courses that open the door to the best-fitting upper-level courses (MATH240 before Machine Learning) get a boost.
  function unlocks() {
    if (unlocks.map) return unlocks.map;
    const map = new Map();
    if (!taste.empty) {
      const top = catalog.list().filter(c => c.level >= 300 && !PROGRAM_ONLY.test(c.dept) && !ARRANGED.test(c.title))
        .map(c => ({ c, s: tasteScore(taste, c).score })).filter(x => x.s >= 6).sort((a, b) => b.s - a.s).slice(0, 25);
      for (const { c, s } of top) for (const code of prereqCodes(c.prereq)) {
        const cur = map.get(code);
        if (!cur || cur.bonus < s * 0.4) map.set(code, { bonus: Math.min(4, s * 0.4), label: `opens up ${c.id} (${c.title})` });
      }
    }
    return (unlocks.map = map);
  }

  function rank(list, ctx, { credits, extra = () => 0 } = {}) {
    return list.map(c => {
      let { score, why } = tasteScore(taste, c);
      const u = unlocks().get(c.id);
      if (u && !used.has(c.id)) { score += u.bonus; why = [u.label, ...why].slice(0, 2); }
      let total = score + extra(c);
      if (credits && c.credits !== credits) total -= 3 * Math.abs(c.credits - credits);
      if (prereqStatus(c.prereq, ctx.done, ctx.now) === 'yes') total += 0.5;
      return { c, total, why };
    }).sort((a, b) => b.total - a.total || a.c.id.localeCompare(b.c.id));
  }
  // Other good fits: when the pick was chosen for the student's interests, only ones that fit nearly as well.
  function goodAlts(ranked, pick) {
    const rest = ranked.filter(r => r !== pick);
    const floor = pick.total > 3 ? Math.max(1.5, pick.total * 0.4) : -Infinity;
    const good = rest.filter(r => r.total >= floor);
    // Always offer a few choices, even when only the pick fits the student's interests well.
    return (good.length >= 3 ? good : rest.slice(0, 3)).slice(0, 5).map(alt);
  }
  function alt(r) { return { code: r.c.id, title: r.c.title, credits: r.c.credits, why: r.why }; }

  function fillCourse(s, ctx) {
    const options = s.slot.alts.filter(a => a.every(c => !used.has(c) || s.slot.alts.length === 1));
    const ok = options.filter(a => a.every(c => { const b = blocked(catalog.get(c), ctx, { allowUsed: true }); return !b || /restricted|limited/.test(b); }));
    const pool = ok.length ? ok : options.length ? options : s.slot.alts;
    // Usually the first option; another one only when it clearly fits the student better.
    let best = pool[0], why = [];
    if (pool.length > 1) {
      const scored = pool.map(a => ({ a, ...a.map(c => (catalog.get(c) ? tasteScore(taste, catalog.get(c)) : { score: 0, why: [] })).reduce((x, y) => ({ score: x.score + y.score, why: [...x.why, ...y.why] })) }));
      const top = scored.reduce((x, y) => (y.score > x.score ? y : x));
      if (top.a !== pool[0] && top.score >= scored[0].score + 3) { best = top.a; why = top.why; }
    }
    take(s, best, { status: 'required', why: why.length ? why : [] }, ctx);
  }

  function fillGroup(s, ctx) {
    const g = groups[s.slot.group];
    // The department keeps the list of choices somewhere our sources don't show: say where, don't guess.
    if (g.chooseFrom && !(g.from || []).length && !g.areas) { s.status = 'open'; s.why = [`Pick one from ${g.chooseFrom}. Your advisor can confirm it counts.`]; s.done = true; return; }
    const st = (groupState[g.id] ??= { picks: [], items: new Set(), areaCount: {}, dept: null });
    let cands = groupCandidates(g, s.slot);
    // '#group@DSHS': only courses that also carry that Gen Ed (the plan counts on it).
    if (s.slot.genEd?.length) cands = cands.filter(c => s.slot.genEd.every(x => c.courses.some(k => (k.genEd || []).includes(x))));
    // Area rules (CS: 3+ areas, at most 3 per area; Biology: one from each category).
    const rule = g.areaRule || {};
    const left = remaining(g.id);
    const areasOf = c => Object.entries(g.areas || {}).filter(([, list]) => list.some(it => parseItem(it).flat().includes(c.unit[0]))).map(([k]) => k);
    if (g.areas && !s.slot.area) {
      if (rule.maxPerArea) cands = cands.filter(c => areasOf(c).some(k => (st.areaCount[k] || 0) < rule.maxPerArea));
      const need = rule.minAreas ? Math.max(0, rule.minAreas - Object.keys(st.areaCount).length)
        : rule.minPerArea ? (rule.only || Object.keys(g.areas)).filter(k => (st.areaCount[k] || 0) < rule.minPerArea).length : 0;
      const fresh = c => areasOf(c).some(k => (rule.minAreas ? !st.areaCount[k] : (rule.only || Object.keys(g.areas)).includes(k) && (st.areaCount[k] || 0) < rule.minPerArea));
      if (need && need >= left) cands = cands.filter(fresh);
      else if (need) cands = cands.map(c => ({ ...c, bonus: fresh(c) ? 2 : 0 }));
    }
    if (s.slot.lab) cands = cands.filter(c => c.courses.some(x => isLabCourse(x, labs)));
    // Groups that need a lab (Psychology B.S.) or a credit total (10 credits in 3 courses): take care of it early.
    const groupLabs = g.labs ? new Set(g.labs.flatMap(it => it.split("+"))) : labs;
    const isLab = c => c.courses.some(x => isLabCourse(x, groupLabs));
    if (g.minLabs && !s.slot.lab) {
      const have = st.picks.filter(code => isLabCourse(catalog.get(code) || { id: code }, groupLabs)).length;
      if (have < g.minLabs) { const labCands = cands.filter(isLab); if (labCands.length) cands = labCands; }
    }
    if (g.credits && g.count && left > 0) {
      const have = st.picks.reduce((n, code) => n + (catalog.get(code)?.credits || 0), 0);
      const per = Math.ceil((g.credits - have) / left);
      const enough = cands.filter(c => c.courses.reduce((n, x) => n + x.credits, 0) >= per);
      if (per > 3 && enough.length) cands = enough;
    }
    // A line with choices (BMGT485 or INST453) counts once: once it has a pick, or you have one of its courses, skip it.
    const itemDone = it => st.items.has(it) || parseItem(it).some(a => a.every(code => !isPattern(code) && priorSet.has(code)));
    cands = cands.filter(c => parseItem(c.item).length < 2 || !itemDone(c.item));
    for (const l of g.limits || []) {
      const n = st.picks.filter(p => l.from.some(it => matchesPattern(p, it))).length;
      if (n >= l.max) cands = cands.filter(c => !l.from.some(it => matchesPattern(c.unit[0], it)));
    }
    // A subject-credit rule (Smith: 45 credits of BMGT). If the courses planned so far and the major's other open slots
    // can't reach it without this one, this pick has to be in that subject.
    for (const r of program.rules || []) {
      if (r.type !== 'deptCredits') continue;
      const inDept = code => code.slice(0, 4) === r.dept;
      const deptCr = codes => codes.filter(inDept).reduce((n, c) => n + credit(c), 0);
      let have = deptCr(priorCodes);
      for (const t of terms) for (const x of t.slots) have += x.codes ? deptCr(x.codes) : x.slot.type === 'course' ? deptCr(x.slot.alts[0]) : 0;
      const later = terms.reduce((n, t) => n + t.slots.filter(x => x !== s && !x.done && x.slot.type === 'group' && groups[x.slot.group] && [...acceptsCode(groups[x.slot.group])].some(inDept)).reduce((m, x) => m + (x.slot.credits || 3), 0), 0);
      const mine = cands.filter(c => c.unit.every(inDept));
      if (have + later < r.min && mine.length) cands = mine;
    }
    if (g.sameDept) {
      st.dept ??= chooseDept(g, cands, ctx);
      cands = cands.filter(c => c.unit[0].startsWith(st.dept));
    }
    let ok = cands.filter(c => c.courses.every(x => !blocked(x, ctx)));
    // Enough credits for the slot (a 1-credit topics course can't fill 3 credits of a credit-counted requirement).
    const full = ok.filter(c => c.courses.reduce((n, x) => n + x.credits, 0) >= (s.slot.credits || 0));
    ok = g.credits ? full : full.length ? full : ok;
    // A course another requirement also wants could end up counted there instead; prefer ones only this group takes.
    const rivals = Object.values(groups).filter(o => o.id !== g.id && !(g.overlap || []).includes(o.id) && !(o.overlap || []).includes(g.id));
    const contested = c => rivals.some(o => acceptsCode(o).has(c.unit[0]));
    // Leave alone the courses of a short list another requirement still has a later slot for, when this slot has
    // other choices (Communication: COMM311 is one of two applied courses a student can actually take; Anthropology:
    // the few field methods courses taught in spring shouldn't go to an ANTH elective). Small lists only.
    const reserved = new Set();
    for (const o of rivals) {
      const acc = acceptsCode(o);
      if (acc.size > 12 || !ok.some(c => acc.has(c.unit[0]))) continue;
      const pending = terms.reduce((n, t) => n + t.slots.filter(x => x !== s && !x.done && x.slot.type === 'group' && x.slot.group === o.id).length, 0);
      if (pending) acc.forEach(c => reserved.add(c));
    }
    const free = ok.filter(c => !reserved.has(c.unit[0]));
    if (free.length) ok = free;
    const ranked = rank(ok.map(c => ({ ...c.courses[0], _c: c })), ctx, { credits: s.slot.credits, extra: x => (x._c.bonus || 0) - (contested(x._c) ? 4 : 0) });
    if (!ranked.length) { s.status = 'open'; s.why = ['No course fits this slot this semester with the prerequisites planned so far; pick one with your advisor.']; s.done = true; return; }
    const pick = ranked[0];
    const unit = pick.c._c.unit;
    take(s, unit, { status: 'suggested', why: pick.why.length ? pick.why : [`counts for ${s.need}`], alternatives: goodAlts(ranked, ranked[0]) }, ctx);
    st.picks.push(...unit);
    st.items.add(pick.c._c.item);
    if (g.areas) {
      const keys = s.slot.area ? [s.slot.area] : areasOf(pick.c._c);
      const k = keys.sort((a, b) => (st.areaCount[a] || 0) - (st.areaCount[b] || 0))[0];
      if (k) st.areaCount[k] = (st.areaCount[k] || 0) + 1;
    }
  }

  /** Every course code a group could count (cached). */
  function acceptsCode(g) {
    const accepts = (acceptsCode.cache ??= new Map()); // acceptsCode is made fresh for each plan
    if (!accepts.has(g.id)) accepts.set(g.id, new Set(groupCandidates(g, {}).flatMap(c => c.unit)));
    return accepts.get(g.id);
  }

  /** Courses (or lecture+lab pairs) a group accepts: [{ unit: [codes], courses: [course], item }]. */
  function groupCandidates(g, slot) {
    const list = slot.area ? g.areas[slot.area] : g.areas ? [...new Set(Object.values(g.areas).flat())] : g.from || g.items || [];
    const out = new Map();
    const ok = c => c && !(g.exclude || []).some(x => matchesPattern(c.id, x)) && !(g.excludeDept || []).includes(c.dept) && passesWhere(g, c);
    const add = (key, unit) => { if (!out.has(key)) out.set(key, unit); };
    for (const it of list) {
      // Each choice of a line ("BMGT321|BMGT428*"); a pattern choice (BMGT428*) brings every course it matches.
      for (const a of parseItem(it)) {
        if (a.length === 1 && isPattern(a[0])) { for (const c of catalog.list()) if (matchesPattern(c.id, a[0]) && ok(c)) add(c.id, { unit: [c.id], courses: [c], item: it }); continue; }
        const courses = a.map(code => catalog.get(code));
        if (courses.every(ok)) add(a.join('+'), { unit: a, courses, item: it });
      }
    }
    return [...out.values()];
  }

  function chooseDept(g, cands, ctx) {
    // The subject with the best-fitting courses the student could take (enough of them to fill the requirement).
    const need = Math.ceil((g.credits || 12) / 3);
    const by = {};
    for (const c of cands) {
      const x = c.courses[0];
      if (blocked(x, { ...ctx, season: null }) && !/prerequisites/.test(blocked(x, { ...ctx, season: null }) || '')) continue;
      (by[x.dept] ??= []).push(tasteScore(taste, x).score);
    }
    const scored = Object.entries(by).filter(([, s]) => s.length >= need).map(([d, s]) => [d, s.sort((a, b) => b - a).slice(0, need).reduce((a, b) => a + b, 0)]);
    scored.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return scored[0]?.[0] || null;
  }

  function fillGenEd(s, ctx) {
    const parts = s.slot.parts;
    // UMD wants a Scholarship in Practice course outside your major; the major's own (BMGT495 for Smith) come as required courses.
    const outside = parts.flat().includes('DSSP');
    const cands = catalog.list().filter(c => c.genEd.length && parts.every(p => p.some(code => c.genEd.includes(code))) && !/H$/.test(c.id) && !(outside && (program.subjects || []).includes(c.dept)));
    const ok = cands.filter(c => !blocked(c, ctx, { strictPrereq: true }));
    const overlay = ['SCIS', 'DVUP', 'DVCC'].filter(x => !parts.flat().includes(x));
    const ranked = rank(ok, ctx, { credits: s.slot.credits, extra: c => overlay.filter(x => c.genEd.includes(x)).length * 0.75 + (ctx.year <= 2 && c.level <= 200 ? 0.5 : 0) });
    const liked = ranked.filter(r => r.total > 0.5 + (r.c.credits === s.slot.credits ? 0.5 : 0) || taste.empty);
    // A 4-credit lab slot filled with a 3-credit course would leave the plan short of its total: keep full-credit
    // courses when there are any.
    const full = liked.filter(r => r.c.credits >= s.slot.credits);
    const good = full.length ? full : liked;
    if (!good.length) { s.status = 'open'; s.why = ['Pick any course with this Gen Ed; nothing stood out for your interests.']; s.alternatives = ranked.slice(0, 5).map(alt); s.done = true; return; }
    const pick = good[0];
    const extras = overlay.filter(x => pick.c.genEd.includes(x)).map(x => `also counts as ${GEN_ED_TITLES[x]}`);
    take(s, [pick.c.id], { status: 'suggested', why: [...pick.why, ...extras].slice(0, 3), alternatives: goodAlts(ranked, pick) }, ctx);
  }

  function fillElective(s, ctx) {
    const cr = s.slot.credits;
    if (cr < 3) { s.status = 'open'; s.why = [`${cr} credit${cr === 1 ? '' : 's'} for anything you like (a 1-credit seminar or a STIC, for example).`]; s.done = true; return; }
    const minLevel = s.slot.upper ? 300 : 100;
    const maxLevel = s.slot.upper ? 499 : ctx.year <= 2 ? 299 : 499;
    const cands = catalog.list().filter(c => c.level >= minLevel && c.level <= maxLevel && c.credits === cr && !/H$/.test(c.id) && !(c.title || '').match(/independent study|special problems|research|internship|thesis|practicum/i));
    const ok = cands.filter(c => !blocked(c, ctx, { strictPrereq: true }));
    const ranked = rank(ok, ctx, { credits: cr }).filter(r => r.total > 1);
    if (!ranked.length) { s.status = 'open'; s.why = ['Open: room for a minor, a second major, or something you want to try.']; s.done = true; return; }
    const pick = ranked[0];
    take(s, [pick.c.id], { status: 'suggested', why: pick.why.slice(0, 3), alternatives: goodAlts(ranked, pick) }, ctx);
  }
}

// Subjects only open to students in a living-learning or honors program (Honors College, College Park Scholars, ...).
const PROGRAM_ONLY = /^(HONR|HNUH|HLSC|HACS|HDCC|HHUM|HGLO|HESI|HEIP|HBUS|CPS[A-Z]|CP[A-Z][A-Z]|UNIV|BSOS|CMNS|ARHU|ENES1|GEMS|FIRE)$/;

// Credit you arrange yourself (internships, research with a professor...): never suggested, but fine if a student adds it.
const ARRANGED = /experiential learning|internship|independent (study|research)|directed (study|research|reading)|special problems|thesis|practicum|field (work|experience)|co-?op\b|cooperative education|teaching assistant|undergraduate (research|teaching)|honors research|supervised (research|study)/i;

function passesWhere(g, c) {
  if (!g.where) return true;
  if (g.where.prereq && !c.prereqIds.includes(g.where.prereq)) return false;
  const x = g.where.notCrossListed;
  if (x && (c.dept === x || c.crossListed.some(y => y.startsWith(x)))) return false;
  return true;
}

function groupDepts(g) {
  const codes = [...(g.items || []), ...(g.from || []), ...Object.values(g.areas || {}).flat()].flatMap(it => parseItem(it).flat());
  return [...new Set(codes.map(c => c.slice(0, 4)).filter(d => !d.includes('*')))];
}
