// Check a semester-by-semester plan against a major's requirements (shared/data/requirements/) and UMD's
// General Education rules. Runs in the browser (live checklist) and on the server.
//
// validatePlan(program, plan, { facts, option }) returns a checklist. `facts(code)` gives what Testudo says about
// a course ({ title, credits, genEd: [codes], prereqs: [codes], crossListed: [codes] }) or null if unknown.
// A plan is { terms: [{ label, items: [slot] }], prior?: [code | { code, credits }], priorCredits? }.
// Slots are course items or placeholders; see shared/data/requirements/index.js.
import { REQUIREMENTS } from './data/requirements/index.js';

export { REQUIREMENTS };

export const GEN_ED_TITLES = {
  FSAW: 'Academic Writing', FSPW: 'Professional Writing', FSOC: 'Oral Communication', FSMA: 'Math', FSAR: 'Analytic Reasoning',
  DSNL: 'Natural Science with lab', DSNS: 'Natural Science', DSHS: 'History and Social Sciences', DSHU: 'Humanities',
  DSSP: 'Scholarship in Practice', SCIS: 'Big Question', DVUP: 'Understanding Plural Societies', DVCC: 'Cultural Competence',
};

// UMD General Education for students who started in Fall 2012 or later (gened.umd.edu). Slots in one family can't
// share a course: a course fills one Distributive Studies slot, one Big Question slot and one Diversity slot at most,
// but it may fill one of each (that overlap is allowed).
export const GEN_ED_SLOTS = [
  { id: 'FSAW', title: 'Academic Writing', codes: ['FSAW'], family: 'FSAW', note: 'C- or higher. Attempt by 30 credits, finish by 60.' },
  { id: 'FSPW', title: 'Professional Writing', codes: ['FSPW'], family: 'FSPW', note: 'Take after 60 credits.' },
  { id: 'FSOC', title: 'Oral Communication', codes: ['FSOC'], family: 'FSOC' },
  { id: 'FSMA', title: 'Math', codes: ['FSMA'], family: 'FSMA' },
  { id: 'FSAR', title: 'Analytic Reasoning', codes: ['FSAR'], family: 'FSAR' },
  { id: 'DSNL', title: 'Natural Science with lab', codes: ['DSNL'], family: 'DS' },
  { id: 'DSNS', title: 'Natural Science (or a second lab science)', codes: ['DSNS', 'DSNL'], family: 'DS' },
  { id: 'DSHS-1', title: 'History and Social Sciences', codes: ['DSHS'], family: 'DS' },
  { id: 'DSHS-2', title: 'History and Social Sciences (second)', codes: ['DSHS'], family: 'DS' },
  { id: 'DSHU-1', title: 'Humanities', codes: ['DSHU'], family: 'DS' },
  { id: 'DSHU-2', title: 'Humanities (second)', codes: ['DSHU'], family: 'DS' },
  { id: 'DSSP-1', title: 'Scholarship in Practice', codes: ['DSSP'], family: 'DS' },
  { id: 'DSSP-2', title: 'Scholarship in Practice (second, outside your major)', codes: ['DSSP'], family: 'DS', outside: true },
  { id: 'SCIS-1', title: 'Big Question', codes: ['SCIS'], family: 'SCIS' },
  { id: 'SCIS-2', title: 'Big Question (second)', codes: ['SCIS'], family: 'SCIS' },
  { id: 'DVUP', title: 'Understanding Plural Societies', codes: ['DVUP'], family: 'DV' },
  { id: 'DVUP-DVCC', title: 'Understanding Plural Societies or Cultural Competence', codes: ['DVUP', 'DVCC'], family: 'DV' },
];

// ---------- reading items, patterns and slots

/** 'A|B+C' -> [['A'], ['B', 'C']]: alternatives, each a set of courses taken together. */
export function parseItem(s) {
  return String(s).split('|').map(alt => alt.split('+').map(c => c.trim()).filter(Boolean)).filter(a => a.length);
}

export const isPattern = s => /[x*]/.test(s);
const regexCache = new Map();
/** 'CMSC4xx' matches CMSC420 and CMSC489A; '****3xx' matches any 300-level course. */
export function matchesPattern(code, pattern) {
  if (!isPattern(pattern)) return code === pattern;
  let re = regexCache.get(pattern);
  if (!re) regexCache.set(pattern, re = new RegExp('^' + pattern.replace(/\*/g, '[A-Z]').replace(/x/g, '\\d') + '[A-Z]?$'));
  return re.test(code);
}

/** One sample-plan slot -> { type: 'course'|'genEd'|'group'|'elective', ... }. */
export function parseSlot(s) {
  const [body, ...mods] = String(s).trim().split(':');
  const credits = mods.map(Number).find(Number.isFinite) ?? null;
  const upper = mods.includes('upper');
  if (body.startsWith('@')) {
    const b = body.slice(1);
    if (b === 'any') return { type: 'genEd', any: true, parts: [], credits: credits ?? 3, raw: s };
    return { type: 'genEd', parts: b.split('+').map(p => p.split('|')), credits: credits ?? 3, raw: s };
  }
  if (body.startsWith('#')) {
    // '#hist-intro@DSHS': a course from that requirement that is also that Gen Ed (tags joined by +).
    const [ref, tags] = body.slice(1).split('@');
    const [group, sub] = ref.split('/');
    return { type: 'group', group, area: sub && sub !== 'lab' ? sub : null, lab: sub === 'lab', ...(tags ? { genEd: tags.split('+') } : {}), credits: credits ?? 3, raw: s };
  }
  if (body.startsWith('~')) return { type: 'elective', credits: credits ?? (+body.slice(1) || 3), upper, raw: s };
  return { type: 'course', alts: parseItem(body), credits, raw: s };
}

const level = code => (/^[A-Z]{4}(\d)/.exec(code)?.[1] ?? 0) * 100;
const dept = code => code.slice(0, 4);

// ---------- the plan as a list of entries (one per real course, one per placeholder)

function buildEntries(program, plan, facts) {
  const entries = [], warnings = [], chosen = new Set();
  const info = code => {
    const f = facts?.(code) || null;
    return { known: !!f, title: f?.title || null, credits: f?.credits ?? 3, genEd: f?.genEd || [], prereqs: f?.prereqs || [], crossListed: f?.crossListed || [] };
  };
  const addCourse = (code, term, credits, slot, pos = null) => {
    const i = info(code);
    if (!i.known) warnings.push({ type: 'unknownCourse', code, text: `${code} isn't in our copy of Testudo or PlanetTerp. Check the course code.` });
    // The same class twice (or under its cross-listed code, like ENGL250 and WGSS255) only counts once, unless the
    // major repeats it (a music ensemble every semester).
    const again = (program.repeatable || []).some(p => matchesPattern(code, p));
    const twin = again ? null : chosen.has(code) ? code : i.crossListed.find(c => chosen.has(c));
    if (twin) {
      warnings.push({ type: 'repeat', code, text: twin === code ? `${code} is in the plan twice; it only counts once.` : `${code} and ${twin} are the same class (cross-listed); it only counts once.` });
      entries.push({ kind: 'repeat', code, term, pos, credits: 0, genEd: [], info: i, usedBy: [], genEdFor: [], slot });
      return;
    }
    entries.push({ kind: 'course', code, term, pos, credits: credits ?? i.credits, genEd: i.genEd, info: i, usedBy: [], genEdFor: [], slot });
    chosen.add(code);
  };
  for (const p of plan.prior || []) {
    const code = typeof p === 'string' ? p : p.code;
    addCourse(code, -1, typeof p === 'string' ? null : p.credits ?? null, null);
    entries.at(-1).prior = true;
  }
  plan.terms.forEach((t, ti) => {
    t.items.forEach((raw, ii) => {
      const slot = typeof raw === 'string' ? parseSlot(raw) : raw.course ? parseSlot(raw.course) : raw;
      if (slot.type === 'course') {
        // A slot like 'MATH135|MATH140' is the student's choice: take the first option not already in the plan
        // (and one Testudo knows, when there is one).
        const fresh = a => a.every(c => !chosen.has(c));
        const alt = slot.alts.find(a => fresh(a) && a.every(c => facts?.(c))) || slot.alts.find(fresh) || slot.alts[0];
        alt.forEach((code, k) => addCourse(code, ti, alt.length === 1 ? slot.credits : null, k ? null : slot, ii));
      } else {
        const e = { kind: slot.type, term: ti, pos: ii, credits: slot.credits, slot, usedBy: [], genEdFor: [] };
        if (slot.type === 'genEd') e.genEd = slot.any ? [] : [...new Set(slot.parts.flat())];
        if (slot.type === 'group') { e.group = slot.group; e.genEd = [...new Set([...groupGenEd(program.groups.find(g => g.id === slot.group), facts), ...(slot.genEd || [])])]; }
        entries.push(e);
      }
    });
  });
  return { entries, warnings };
}

const label = e => e.kind === 'course' ? e.code : e.slot.raw;
const where = (e, terms) => (e.term < 0 ? 'prior credit' : terms[e.term]?.label || `term ${e.term + 1}`);

// ---------- major requirement groups

const groupList = g => [...(g.items || []), ...(g.from || []), ...Object.values(g.areas || {}).flat()];
function groupCodes(g) {
  return groupList(g).flatMap(it => parseItem(it).flat());
}

/**
 * Gen Ed codes every course in a group carries (so a placeholder for the group can count for them):
 * e.g. Finance's Professional Writing group is all FSPW courses. Patterns in the list are skipped.
 */
function groupGenEd(g, facts) {
  if (!g || !facts) return [];
  let common = null;
  for (const it of groupList(g)) {
    // One item: the codes any of its options would give (a lecture+lab pair gives both courses' codes).
    // Options we can't look up (patterns, courses not offered lately) are left out.
    const known = parseItem(it).filter(alt => alt.every(c => !isPattern(c) && facts(c) && !facts(c).pastOnly));
    if (!known.length) continue;
    const opts = known.map(alt => new Set(alt.flatMap(c => facts(c).genEd || [])));
    const item = opts.reduce((a, b) => new Set([...a].filter(x => b.has(x))));
    common = common ? new Set([...common].filter(x => item.has(x))) : item;
    if (!common.size) return [];
  }
  return common ? [...common] : [];
}

/** The lowest course level a group can be met with (for counting upper-level credits of placeholders). */
function groupLevel(g) {
  const codes = groupCodes(g);
  return codes.length ? Math.min(...codes.map(c => (isPattern(c) ? +(/\d|x/.exec(c.slice(4))?.[0]?.replace('x', '0') ?? 0) * 100 : level(c)))) : 0;
}
function groupDept(g) {
  const ds = new Set(groupCodes(g).map(dept));
  return ds.size === 1 && !/\*/.test([...ds][0]) ? [...ds][0] : null;
}

function makeCtx(program, entries, option) {
  const groups = program.groups.filter(g => !g.option || [].concat(g.option).includes(option));
  const byId = Object.fromEntries(program.groups.map(g => [g.id, g]));
  const canUse = (e, g) => e.usedBy.every(u => (g.overlap || []).includes(u) || (byId[u]?.overlap || []).includes(g.id));
  const greedy = new Set((program.rules || []).filter(r => r.type === 'combined').flatMap(r => r.groups));
  const repeatable = code => (program.repeatable || []).some(p => matchesPattern(code, p));
  return { groups, byId, entries, canUse, greedy, repeatable, subjects: program.subjects || [] };
}

function checkAll(g, ctx, terms) {
  const items = g.items.map(it => {
    const alts = parseItem(it);
    for (const alt of alts) {
      // Each part is a different course (AOSC200+AOSC201+AOSC4xx+AOSC4xx needs two 400-level courses).
      const found = alt.reduce((got, c) => [...got, ctx.entries.find(e => e.kind === 'course' && !got.includes(e) && matchesPattern(e.code, c) && ctx.canUse(e, g))], []);
      if (found.every(Boolean)) {
        found.forEach(e => e.usedBy.push(g.id));
        return { item: it, status: 'met', used: found.map(e => ({ code: e.code, where: where(e, terms) })) };
      }
    }
    const ph = ctx.entries.find(e => e.kind === 'group' && e.group === g.id && !e.usedBy.length);
    if (ph) { ph.usedBy.push(g.id); return { item: it, status: 'planned', used: [{ code: label(ph), where: where(ph, terms) }] }; }
    return { item: it, status: 'missing', used: [] };
  });
  const status = items.some(i => i.status === 'missing') ? 'missing' : items.some(i => i.status === 'planned') ? 'planned' : 'met';
  return { id: g.id, title: g.title, kind: 'all', status, items, note: g.note || null };
}

/** Candidate "units" for a pick group: a course (or a lecture+lab pair) in the plan that the group accepts. */
function candidates(g, ctx) {
  const units = [], seen = new Set();
  const excluded = code => (g.exclude || []).some(x => matchesPattern(code, x)) || (g.excludeDept || []).includes(dept(code));
  const passesWhere = e => {
    if (!g.where) return true;
    if (!e.info.known) return false;
    if (g.where.prereq && !e.info.prereqs.includes(g.where.prereq)) return false;
    if (g.where.notCrossListed && (dept(e.code) === g.where.notCrossListed || e.info.crossListed.some(c => dept(c) === g.where.notCrossListed))) return false;
    return true;
  };
  const areaKeys = item => Object.entries(g.areas || {}).filter(([, list]) => list.includes(item)).map(([k]) => k);
  const lists = g.areas ? [...new Set(Object.values(g.areas).flat())] : g.from || [];
  const avail = ctx.entries.filter(e => e.kind === 'course' && ctx.canUse(e, g));
  for (const item of lists) {
    const alts = parseItem(item);
    // A lone pattern (CMSC4xx): every matching course counts on its own. A course the major repeats counts each time.
    if (alts.length === 1 && alts[0].length === 1 && (isPattern(item) || ctx.repeatable(item))) {
      for (const e of avail) if (matchesPattern(e.code, item) && !excluded(e.code) && passesWhere(e) && !seen.has(ctx.repeatable(e.code) ? e : e.code)) {
        seen.add(ctx.repeatable(e.code) ? e : e.code);
        units.push({ item, entries: [e], areas: areaKeys(item) });
      }
      continue;
    }
    // An item with choices (BMGT485|INST453, BMGT321|BMGT428*) counts once, for the first choice in the plan.
    for (const alt of alts) {
      const found = alt.reduce((got, c) => [...got, avail.find(e => !got.includes(e) && matchesPattern(e.code, c) && (!isPattern(c) || (!excluded(e.code) && passesWhere(e))))], []);
      const key = found.every(Boolean) && found.map(e => e.code).join('+');
      if (key && !found.some(e => excluded(e.code)) && !seen.has(key)) {
        seen.add(key);
        units.push({ item, entries: found, areas: areaKeys(item) });
        break;
      }
    }
  }
  for (const u of units) {
    u.credits = u.entries.reduce((n, e) => n + e.credits, 0);
    u.term = Math.max(...u.entries.map(e => e.term));
    u.lab = (g.labs || []).includes(u.item) || u.entries.some(e => (g.labs || []).includes(e.code));
    u.real = true;
  }
  units.sort((a, b) => a.term - b.term);
  return units;
}

function checkPick(g, ctx, terms) {
  let units = candidates(g, ctx);
  if (g.sameDept && units.length) {
    const byDept = {};
    for (const u of units) (byDept[dept(u.entries[0].code)] ??= []).push(u);
    units = Object.values(byDept).sort((a, b) => b.reduce((n, u) => n + u.credits, 0) - a.reduce((n, u) => n + u.credits, 0))[0];
  }
  const placeholders = ctx.entries.filter(e => e.kind === 'group' && e.group === g.id && !e.usedBy.length)
    .map(e => ({ entries: [e], credits: e.credits, areas: e.slot.area ? [e.slot.area] : [], lab: e.slot.lab, real: false, term: e.term }));
  const chosen = [];
  const used = new Set();
  const areaCount = {};
  const rule = g.areaRule || {};
  const countable = u => !u.entries.some(e => used.has(e));
  const credits = () => chosen.reduce((n, u) => n + u.credits, 0);
  const done = () => chosen.length >= (g.count || 0) && credits() >= (g.credits || 0);
  const fitsLimits = u => (g.limits || []).every(l => !l.from.includes(u.item) || chosen.filter(c => l.from.includes(c.item)).length < l.max);
  const assignArea = u => {
    const keys = u.areas.filter(k => !rule.maxPerArea || (areaCount[k] || 0) < rule.maxPerArea);
    if (!u.areas.length) return true;
    if (!keys.length) return false;
    const k = keys.sort((a, b) => (areaCount[a] || 0) - (areaCount[b] || 0))[0];
    areaCount[k] = (areaCount[k] || 0) + 1;
    u.area = k;
    return true;
  };
  const take = u => {
    if (!countable(u) || !fitsLimits(u) || !assignArea(u)) return false;
    chosen.push(u);
    u.entries.forEach(e => used.add(e));
    return true;
  };
  const pool = [...units, ...placeholders]; // real courses first
  // 1. Labs the group needs.
  if (g.minLabs) for (const u of pool) if (chosen.filter(c => c.lab).length < g.minLabs && u.lab) take(u);
  // 2. Each area that needs courses (themes, categories).
  if (rule.minPerArea) {
    const keys = rule.only || Object.keys(g.areas);
    for (const k of keys) for (const u of pool) {
      if ((areaCount[k] || 0) >= rule.minPerArea) break;
      if (u.areas.includes(k) && countable(u)) { const saved = u.areas; u.areas = [k]; if (!take(u)) u.areas = saved; }
    }
  }
  // 3. Enough different areas.
  if (rule.minAreas) for (const u of pool) {
    if (Object.keys(areaCount).length >= rule.minAreas) break;
    const fresh = u.areas.filter(k => !areaCount[k]);
    if (fresh.length && countable(u)) { const saved = u.areas; u.areas = fresh; if (!take(u)) u.areas = saved; }
  }
  // 4. Fill up to the count and credits.
  for (const u of pool) { if (done()) break; take(u); }
  // 5. A group that feeds a combined total (Biology's 27-credit advanced program) keeps every course and slot it
  //    can take. Elsewhere, a slot for a requirement that's already met is left over as a free elective.
  if (ctx.greedy.has(g.id)) for (const u of pool) take(u);
  chosen.forEach(u => u.entries.forEach(e => e.usedBy.push(g.id)));

  const real = chosen.filter(u => u.real), planned = chosen.filter(u => !u.real);
  const checks = [];
  if (g.areas && (rule.minAreas || rule.maxPerArea || rule.minPerArea)) {
    const unknownAreas = planned.filter(u => !u.areas.length).length;
    if (rule.minAreas) {
      const have = Object.keys(areaCount).length;
      checks.push({ title: `At least ${rule.minAreas} different areas`, status: have >= rule.minAreas ? 'met' : have + unknownAreas >= rule.minAreas ? 'planned' : 'missing', have });
    }
    if (rule.minPerArea) for (const k of rule.only || Object.keys(g.areas)) {
      const have = areaCount[k] || 0;
      const shortBy = rule.minPerArea - have;
      checks.push({ title: `${g.areaTitles?.[k] || `Area ${k}`}: ${rule.minPerArea}`, status: shortBy <= 0 ? (chosen.filter(u => u.area === k).every(u => u.real) ? 'met' : 'planned') : unknownAreas >= shortBy ? 'planned' : 'missing', have });
    }
  }
  if (g.minLabs) {
    const labs = chosen.filter(u => u.lab).length, open = planned.filter(u => !u.lab).length;
    checks.push({ title: `At least ${g.minLabs} lab${g.minLabs > 1 ? 's' : ''}`, status: labs >= g.minLabs ? (chosen.filter(u => u.lab).every(u => u.real) ? 'met' : 'planned') : labs + open >= g.minLabs ? 'planned' : 'missing', have: labs });
  }
  // Placeholder credits are estimates (a "3-credit" slot may become a 4-credit lab), so a credit shortfall that
  // only placeholders could close counts as still to plan, not as missing.
  const countOk = chosen.length >= (g.count || 0);
  const creditsOk = credits() >= (g.credits || 0);
  if (g.count && g.credits) checks.push({ title: `At least ${g.credits} credits`, status: creditsOk ? (planned.length ? 'planned' : 'met') : planned.length ? 'planned' : 'missing', have: credits() });
  const met = countOk && (creditsOk || (g.count && planned.length));
  const status = !met || checks.some(c => c.status === 'missing') ? 'missing' : planned.length || checks.some(c => c.status === 'planned') ? 'planned' : 'met';
  const need = [g.count ? `${g.count} course${g.count > 1 ? 's' : ''}` : null, g.credits ? `${g.credits} credits` : null].filter(Boolean).join(', ');
  return {
    id: g.id, title: g.title, kind: 'pick', status, need,
    have: { courses: chosen.length, credits: credits() },
    used: chosen.map(u => ({ code: u.entries.map(label).join('+'), where: where(u.entries[0], terms), area: u.area || null, lab: !!u.lab, planned: !u.real,
      approval: u.real && (g.needsApproval || []).some(p => matchesPattern(u.entries[0].code, p)) && !(g.from || []).filter(p => !(g.needsApproval || []).includes(p)).some(p => matchesPattern(u.entries[0].code, p)) })),
    checks, note: g.note || null,
  };
}

// ---------- General Education

/** Largest matching of slots to entries (each entry fills at most one slot of a family). */
function match(slots, entries, fits) {
  const owner = new Map(), slotOf = new Map();
  const tryAssign = (s, seen) => {
    for (const e of entries) {
      if (!fits(s, e) || seen.has(e)) continue;
      seen.add(e);
      if (!owner.has(e) || tryAssign(owner.get(e), seen)) { owner.set(e, s); slotOf.set(s, e); return true; }
    }
    return false;
  };
  for (const s of slots) tryAssign(s, new Set());
  return slotOf;
}

function checkGenEd(ctx, terms) {
  // A slot marked `outside` (UMD's second Scholarship in Practice) can't be met by a course in the major's own subjects.
  const inMajor = e => (ctx.subjects || []).includes(entryDept(e, ctx));
  const fits = (s, e) => e.genEd.some(c => s.codes.includes(c)) && !(s.outside && inMajor(e));
  const result = new Map();
  const families = [...new Set(GEN_ED_SLOTS.map(s => s.family))];
  // Real courses are offered first, so they win ties; the matching still fills as many slots as it can overall
  // (e.g. PSYC100 counts as History and Social Sciences when a placeholder already covers Natural Science).
  const pool = [
    ...ctx.entries.filter(e => e.kind === 'course'),
    ...ctx.entries.filter(e => (e.kind === 'genEd' && !e.slot.any) || e.kind === 'group'),
  ];
  for (const fam of families) {
    const slots = GEN_ED_SLOTS.filter(s => s.family === fam);
    for (const [s, e] of match(slots, pool, fits)) { result.set(s.id, { status: e.kind === 'course' ? 'met' : 'planned', used: e }); e.genEdFor.push(s.id); }
  }
  // '@any' placeholders: each fills one slot that is still open.
  const anys = ctx.entries.filter(e => e.kind === 'genEd' && e.slot.any);
  for (const s of GEN_ED_SLOTS) {
    if (result.has(s.id) || !anys.length) continue;
    const e = anys.shift();
    e.anyFor = s.id;
    result.set(s.id, { status: 'planned', used: e });
    e.genEdFor.push(s.id);
  }
  const warnings = [];
  const fspw = result.get('FSPW');
  if (fspw?.status === 'met' && fspw.used.term >= 0 && creditsBefore(ctx.entries, fspw.used.term) < 60)
    warnings.push({ type: 'timing', code: fspw.used.code, text: `${fspw.used.code} is Professional Writing, which UMD expects after 60 credits.` });
  return {
    slots: GEN_ED_SLOTS.map(s => {
      const r = result.get(s.id);
      return { id: s.id, title: s.title, note: s.note || null, status: r?.status || 'missing', used: r ? { code: label(r.used), where: where(r.used, terms) } : null };
    }),
    warnings,
  };
}

// ---------- rules and benchmarks

const creditsBefore = (entries, ti) => entries.filter(e => e.term >= 0 && e.term < ti).reduce((n, e) => n + e.credits, 0);

function entryIsUpper(e, ctx) {
  if (e.kind === 'course') return level(e.code) >= 300;
  if (e.kind === 'elective') return !!e.slot.upper;
  if (e.kind === 'group') return ctx.byId[e.group] ? groupLevel(ctx.byId[e.group]) >= 300 : false;
  return false;
}
function entryDept(e, ctx) {
  if (e.kind === 'course') return dept(e.code);
  if (e.kind === 'group' && ctx.byId[e.group]) return groupDept(ctx.byId[e.group]);
  return null;
}
const entryMatches = (e, ctx, patterns, exclude = []) => {
  if (e.kind === 'course') return patterns.some(p => matchesPattern(e.code, p)) && !exclude.includes(e.code);
  if (e.kind === 'group' && ctx.byId[e.group]) {
    const codes = groupCodes(ctx.byId[e.group]);
    return codes.length > 0 && codes.every(c => patterns.some(p => (isPattern(c) ? dept(c) === dept(p) : matchesPattern(c, p))));
  }
  return false;
};

function checkRules(program, ctx, terms, opt) {
  const out = [];
  const total = ctx.entries.reduce((n, e) => n + e.credits, 0);
  const termEntries = ti => ctx.entries.filter(e => e.term === ti);
  for (const r of (program.rules || []).filter(x => !x.option || [].concat(x.option).includes(opt))) {
    if (r.type === 'note') { out.push({ type: 'note', title: r.text, status: 'info' }); continue; }
    if (r.type === 'totalCredits') { out.push({ type: r.type, title: `${r.min} credits in all`, status: total >= r.min ? 'met' : 'missing', have: total }); continue; }
    if (r.type === 'upperLevelCredits') {
      const have = ctx.entries.filter(e => entryIsUpper(e, ctx)).reduce((n, e) => n + e.credits, 0);
      out.push({ type: r.type, title: r.title, status: have >= r.min ? 'met' : 'missing', have });
      continue;
    }
    if (r.type === 'deptCredits') {
      const have = ctx.entries.filter(e => entryDept(e, ctx) === r.dept).reduce((n, e) => n + e.credits, 0);
      // Placeholders for a group that offers this subject among others (Finance electives: BMGT or ECON) may count.
      const could = ctx.entries.filter(e => e.kind === 'group' && ctx.byId[e.group] && entryDept(e, ctx) !== r.dept && groupCodes(ctx.byId[e.group]).some(c => dept(c) === r.dept)).reduce((n, e) => n + e.credits, 0);
      out.push({ type: r.type, title: r.title, status: have >= r.min ? 'met' : have + could >= r.min ? 'planned' : 'missing', have, could });
      continue;
    }
    if (r.type === 'courseCount') {
      const list = ctx.entries.filter(e => entryMatches(e, ctx, r.match, r.exclude) && !e.usedBy.some(u => (r.excludeGroups || []).includes(u)) && !(e.kind === 'group' && (r.excludeGroups || []).includes(e.group)));
      const credits = list.reduce((n, e) => n + e.credits, 0);
      out.push({ type: r.type, title: r.title, status: list.length >= r.minCourses && credits >= r.minCredits ? (list.every(e => e.kind === 'course') ? 'met' : 'planned') : 'missing', have: { courses: list.length, credits } });
      continue;
    }
    if (r.type === 'maxPerTerm') {
      const isLab = e => (e.kind === 'course' && (program.labs || []).includes(e.code)) || (e.kind === 'group' && e.slot.lab);
      const bad = terms.map((t, ti) => ({ label: t.label, n: termEntries(ti).filter(e => (r.labs ? isLab(e) : entryMatches(e, ctx, r.match, r.exclude))).length })).filter(x => x.n > r.max);
      out.push({ type: r.type, title: r.title, status: bad.length ? 'violation' : 'met', terms: bad });
      continue;
    }
    if (r.type === 'maxCreditsPerTerm') {
      const bad = terms.map((t, ti) => ({ label: t.label, n: termEntries(ti).reduce((n, e) => n + e.credits, 0) })).filter(x => x.n > r.max);
      out.push({ type: r.type, title: r.title, status: bad.length ? 'violation' : 'met', terms: bad });
      continue;
    }
    if (r.type === 'combined') {
      const list = ctx.entries.filter(e => e.usedBy.some(u => r.groups.includes(u)));
      const credits = list.reduce((n, e) => n + e.credits, 0);
      const labs = list.filter(e => (e.kind === 'course' && r.labs.includes(e.code)) || (e.kind === 'group' && e.slot.lab)).length;
      const ok = credits >= (r.minCredits || 0) && labs >= (r.minLabs || 0);
      out.push({ type: r.type, title: r.title, status: ok ? (list.every(e => e.kind === 'course') ? 'met' : 'planned') : 'missing', have: { credits, labs } });
      continue;
    }
    out.push({ type: r.type, title: r.title || r.type, status: 'info' });
  }
  return out;
}

function checkBenchmarks(program, ctx, terms, opt) {
  return (program.benchmarks || []).filter(b => !b.option || [].concat(b.option).includes(opt)).map(b => {
    const items = b.items.map(it => {
      if (it.startsWith('#')) {
        const gid = it.slice(1);
        const e = ctx.entries.find(x => x.usedBy.includes(gid) || (x.kind === 'group' && x.group === gid));
        return { item: it, ...timing(e ? [e] : null) };
      }
      for (const alt of parseItem(it)) {
        const found = alt.map(c => ctx.entries.find(e => e.kind === 'course' && e.code === c));
        if (found.every(Boolean)) return { item: it, ...timing(found) };
      }
      return { item: it, status: 'missing' };
    });
    return { by: b.by, note: b.note || null, minGrade: b.minGrade || null, items, status: items.some(i => i.status === 'missing') ? 'missing' : items.some(i => i.status === 'late') ? 'late' : 'met' };
  });
  function timing(found) {
    if (!found) return { status: 'missing' };
    const term = Math.max(...found.map(e => e.term));
    if (term < 0) return { status: 'met', where: 'prior credit' };
    // Benchmarks count UMD credits only (AP, IB and transfer credit don't move the deadline).
    return { status: 'met', where: terms[term].label, creditsBefore: creditsBefore(ctx.entries, term) };
  }
}

// ---------- the whole check

export function validatePlan(program, plan, { facts, option } = {}) {
  const opt = option || program.options?.find(o => o.default)?.id || null;
  const { entries, warnings } = buildEntries(program, plan, facts);
  const ctx = makeCtx(program, entries, opt);
  const terms = plan.terms;
  const groups = ctx.groups.map(g => (g.kind === 'all' ? checkAll(g, ctx, terms) : checkPick(g, ctx, terms)));
  // Placeholders for groups that aren't part of this option (e.g. B.S. courses in a B.A. plan) are free electives.
  for (const e of entries) if (e.kind === 'group' && !ctx.byId[e.group]) warnings.push({ type: 'unknownGroup', text: `${e.slot.raw} names a requirement this major doesn't have.` });
  const genEd = checkGenEd(ctx, terms);
  const rules = checkRules(program, ctx, terms, opt);
  const benchmarks = checkBenchmarks(program, ctx, terms, opt).map(b => {
    // Due "by 45 credits": the course has to be in a semester that starts before you reach 45.
    b.items = b.items.map(i => (i.creditsBefore != null && i.creditsBefore >= b.by ? { ...i, status: 'late' } : i));
    b.status = b.items.some(i => i.status === 'missing') ? 'missing' : b.items.some(i => i.status === 'late') ? 'late' : 'met';
    return b;
  });
  for (const g of ctx.groups) if (g.afterCredits) for (const e of entries) {
    if (e.usedBy.includes(g.id) && e.term >= 0 && creditsBefore(entries, e.term) + (plan.priorCredits || 0) + entries.filter(x => x.prior).reduce((n, x) => n + x.credits, 0) < g.afterCredits)
      warnings.push({ type: 'timing', code: label(e), text: `${label(e)} is for students with ${g.afterCredits}+ credits; it's planned earlier than that.` });
  }
  warnings.push(...genEd.warnings);
  const credits = entries.reduce((n, e) => n + e.credits, 0) + (plan.priorCredits || 0);
  const perTerm = terms.map((t, ti) => entries.filter(e => e.term === ti).reduce((n, e) => n + e.credits, 0));
  const problems = [...groups, ...genEd.slots, ...rules, ...benchmarks].filter(x => ['missing', 'violation', 'late'].includes(x.status)).length;
  // What each slot of the plan counts for: requirement groups and Gen Ed slots.
  const items = terms.map((t, ti) => t.items.map((raw, ii) => {
    const es = entries.filter(e => e.term === ti && e.pos === ii);
    return {
      raw: typeof raw === 'string' ? raw : raw.course || raw.raw,
      codes: es.filter(e => e.kind === 'course').map(e => e.code),
      credits: es.reduce((n, e) => n + e.credits, 0),
      groups: [...new Set(es.flatMap(e => e.usedBy))],
      genEd: [...new Set(es.flatMap(e => e.genEdFor))],
    };
  }));
  const prior = entries.filter(e => e.prior).map(e => ({ code: e.code, credits: e.credits, groups: e.usedBy, genEd: e.genEdFor }));
  return { program: program.id, option: opt, ok: problems === 0, problems, credits, perTerm, groups, genEd: genEd.slots, rules, benchmarks, warnings, items, prior };
}

/** The sample plan for a degree option: its own when the department publishes one per track, else the major's. */
export const sampleFor = (program, option) => program.options?.find(o => o.id === (option || program.options.find(x => x.default)?.id))?.sample || program.sample;
/** The department's own sample plan, in the shape validatePlan takes. */
export const samplePlan = (program, option) => ({ terms: sampleFor(program, option).map(t => ({ label: t.label, items: [...t.items] })) });
