// Course finder (P4): UMD classes that teach a skill, from the official Schedule of Classes (Testudo).
// A class "teaches" a skill only when its own title or description names it (the same skill reader the jobs
// board uses), so every match can be shown in the course's own words. Also: how long the prerequisite chain
// is, open seats, any major restriction, and PlanetTerp's average GPA when we have it.
import { getDb, parseJson } from '../db.js';
import { SOC, courseTerms } from './testudo.js';
import { extractSkills, searchSkills, SKILL_BY_NAME } from '../../shared/skills.js';
import { keywordMatcher } from '../../shared/search.js';
import { parsePrereq, prereqSummary } from '../../shared/prereqs.js';

let cache = { key: null };

// A few job-posting words mean something else in course descriptions ("sprint triathlon", "tree valuation").
// For these skills a course must use a stricter phrase.
export const COURSE_STRICT = {
  'Agile/Scrum': /\b(agile|scrum|kanban)\b/i,
  'Financial Modeling': /\b(financial model\w*|discounted cash flow|dcf|(?:equity|firm|company|corporate|business) valuation|valuation of (?:firms|companies|securities|businesses|equity))\b|\bvaluation \(discounted/i,
};

/** Every undergraduate course in a term, indexed by the skills its title and description name. Built once per import. */
function index(term) {
  const db = getDb();
  const meta = db.prepare('SELECT label, fetched_at AS fetchedAt, seats_at AS seatsAt FROM course_terms WHERE term = ?').get(term);
  const key = `${term}|${meta?.fetchedAt}|${meta?.seatsAt}`;
  if (cache.key === key) return cache;
  const rows = db.prepare(`SELECT c.*, p.avg_gpa,
      (SELECT COALESCE(SUM(open_seats), 0) FROM course_sections s WHERE s.term = c.term AND s.course_id = c.id) AS open_total,
      (SELECT COUNT(*) FROM course_sections s WHERE s.term = c.term AND s.course_id = c.id) AS section_count
    FROM courses c LEFT JOIN pt_courses p ON p.id = c.id WHERE c.term = ? AND c.level < 500`).all(term);
  const courses = new Map(), bySkill = new Map();
  for (const r of rows) {
    const reqs = parseJson(r.reqs_json, {});
    const c = {
      id: r.id, dept: r.dept, level: r.level, title: r.title, description: r.description || '',
      credits: r.credits_min === r.credits_max || r.credits_max == null ? r.credits_min : `${r.credits_min}–${r.credits_max}`,
      genEd: parseJson(r.gen_ed_json, []), reqs, prereq: parsePrereq(reqs.Prerequisite || ''),
      openSeats: r.open_total, sections: r.section_count, avgGpa: r.avg_gpa ?? null,
      testudo: `${SOC}/${r.term}/${r.dept}/${r.id}`,
      text: `${r.title}. ${r.description || ''}`.toLowerCase(),
    };
    courses.set(c.id, c);
    const inTitle = new Set(extractSkills(r.title, { includeSoft: false }).map(s => s.name));
    for (const s of extractSkills(`${r.title}. ${r.description || ''}`, { includeSoft: false })) {
      if (COURSE_STRICT[s.name] && !COURSE_STRICT[s.name].test(`${r.title}. ${r.description || ''}`)) continue;
      if (!bySkill.has(s.name)) bySkill.set(s.name, []);
      bySkill.get(s.name).push({ id: c.id, inTitle: inTitle.has(s.name), count: s.count });
    }
  }
  cache = { key, term, label: meta?.label || term, fetchedAt: meta?.fetchedAt || null, seatsAt: meta?.seatsAt || null, courses, bySkill, chains: new Map() };
  return cache;
}

/**
 * The shortest way through a course's prerequisites: how many semesters of them come first, and the
 * longest required line ("CMSC131 → CMSC132 → CMSC216"). "or" takes the quickest way, "and" the slowest.
 */
export function prereqChain(id, idx, seen = new Set()) {
  if (idx.chains.has(id)) return idx.chains.get(id);
  const c = idx.courses.get(id);
  if (!c?.prereq.tree || seen.has(id)) return { depth: 0, path: [] };
  seen.add(id);
  const ev = n => {
    if (n.code) { const sub = prereqChain(n.code, idx, seen); return { depth: sub.depth + 1, path: [...sub.path, n.code] }; }
    if (n.other) return { depth: 0, path: [] };
    const vals = (n.and || n.or).map(ev);
    return vals.reduce((a, b) => (n.and ? (b.depth > a.depth ? b : a) : (b.depth < a.depth ? b : a)));
  };
  const out = ev(c.prereq.tree);
  seen.delete(id);
  idx.chains.set(id, out);
  return out;
}

/** Versions of one class with the same title (BMGT220 and BMGT220L) show as one row: "also as BMGT220L". */
function sameTitleTogether(list) {
  const out = [], byTitle = new Map();
  for (const c of list) {
    const k = `${c.title.toLowerCase()}|${c.id.slice(0, 7)}`;
    if (byTitle.has(k)) byTitle.get(k).also.push(c.id);
    else { const row = { c, also: [] }; byTitle.set(k, row); out.push(row); }
  }
  return out;
}

const restricted = c => /must be in|major|minor|permission|admitted|restricted to|program/i.test(c.reqs.Restriction || '');
const sentenceWith = (text, re) => {
  const parts = String(text).split(/(?<=[.!?])\s+/);
  return (parts.find(p => re.test(p.toLowerCase())) || '').slice(0, 260);
};

function courseOut(c, idx, { skill = null, re = null } = {}) {
  const chain = prereqChain(c.id, idx);
  const skillRe = skill ? SKILL_BY_NAME[skill]?.reGlobal : null;
  const testRe = COURSE_STRICT[skill] || (skillRe ? new RegExp(skillRe.source, skillRe.flags.replace('g', '')) : re);
  return {
    id: c.id, title: c.title, credits: c.credits, level: c.level, genEd: c.genEd,
    openSeats: c.openSeats, sections: c.sections, avgGpa: c.avgGpa,
    says: testRe ? sentenceWith(c.description, testRe) || null : null, // the course's own words, when the description names it
    prereq: c.prereq.tree ? { text: c.prereq.text, summary: prereqSummary(c.prereq), semesters: chain.depth, path: chain.path } : null,
    restriction: c.reqs.Restriction || null, restricted: restricted(c),
    testudo: c.testudo,
  };
}

/**
 * How well a course fits as a way to learn a skill: named in the title, open, few prerequisites, not above
 * your level (a freshman sees 100s and 200s first), not major-only, not a one-off special topic.
 */
const rank = (c, hit, chain, year) => (hit.inTitle ? 6 : 0) + Math.min(hit.count, 3) + (c.openSeats > 0 ? 2 : 0) - chain.depth
  - Math.max(0, c.level / 100 - (year + 1)) * 2 - (restricted(c) ? 2 : 0) - (/special topics|selected topics/i.test(c.title) ? 1 : 0);

/**
 * skills: skill names to find classes for. q: a skill or topic typed by the student.
 * Filters: open (has open seats), maxLevel (100…400), anyone (no major restriction). per: classes per group.
 */
export function findCourses({ term = courseTerms()[0]?.term, skills = [], q = '', open = false, maxLevel = 499, anyone = false, per = 6, more = '', year = null } = {}) {
  const yr = Number.isInteger(year) && year >= 0 && year <= 5 ? Math.min(year, 4) : 2;
  if (!term) return { term: null, groups: [], none: [] };
  const idx = index(term);
  const keep = c => (!open || c.openSeats > 0) && c.level <= maxLevel && (!anyone || !restricted(c));
  const groups = [], none = [];
  const want = [...new Set(skills.filter(s => SKILL_BY_NAME[s]))].slice(0, 12);
  const typed = String(q).trim().slice(0, 80);
  // A typed word that is one of our skills ("python", "excel") searches that skill too.
  if (typed) for (const s of searchSkills(typed).filter(s => SKILL_BY_NAME[s].category !== 'soft' && s.toLowerCase() === typed.toLowerCase())) if (!want.includes(s)) want.unshift(s);
  for (const skill of want) {
    const hits = (idx.bySkill.get(skill) || []).map(h => ({ h, c: idx.courses.get(h.id) })).filter(x => keep(x.c));
    if (!(idx.bySkill.get(skill) || []).length) { none.push(skill); continue; }
    hits.sort((a, b) => rank(b.c, b.h, prereqChain(b.c.id, idx), yr) - rank(a.c, a.h, prereqChain(a.c.id, idx), yr) || a.c.id.localeCompare(b.c.id));
    const n = more === skill ? 40 : Math.max(0, per);
    const list = sameTitleTogether(hits.map(x => x.c));
    groups.push({ kind: 'skill', skill, total: list.length, courses: list.slice(0, n).map(x => ({ ...courseOut(x.c, idx, { skill }), alsoAs: x.also })) });
  }
  if (typed && !want.some(s => s.toLowerCase() === typed.toLowerCase())) {
    const match = keywordMatcher(typed);
    const words = typed.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    const re = words.length ? new RegExp(words.map(w => w.slice(0, Math.max(4, w.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')) : null;
    const hits = [...idx.courses.values()].filter(c => keep(c) && match(c.text));
    const inTitle = c => match(c.title.toLowerCase());
    hits.sort((a, b) => (inTitle(b) - inTitle(a)) || (prereqChain(a.id, idx).depth - prereqChain(b.id, idx).depth) || a.level - b.level || a.id.localeCompare(b.id));
    const n = more === typed ? 40 : per;
    const list = sameTitleTogether(hits);
    groups.push({ kind: 'topic', skill: typed, total: list.length, courses: list.slice(0, n).map(x => ({ ...courseOut(x.c, idx, { re }), alsoAs: x.also })) });
  }
  return { term, label: idx.label, updated: idx.seatsAt || idx.fetchedAt, groups, none };
}
