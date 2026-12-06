// The "My Route" profile: one shape shared by Find it, Plan it, Launch, and the older pages.
// Everything is validated against known lists so an imported or old profile can't inject junk.
import { MAJORS, MINORS, CITIES, programId } from './umd.js';
import { ROLE_FAMILIES } from './roles.js';
import { sanitizeFind, emptyFind } from './aboutYou.js';

export const PROFILE_VERSION = 2;
export const STAGE_KEYS = ['hs', 'umd', 'grad', 'browsing'];
export const HS_GRADES = [['9', '9th grade'], ['10', '10th grade'], ['11', '11th grade'], ['12', '12th grade'], ['transfer', 'Transferring from another college']];
export const CITIZEN = ['', 'yes', 'no'];
export const CLEARANCE = [['none', 'None'], ['public-trust', 'Public Trust'], ['secret', 'Secret'], ['ts', 'Top Secret'], ['ts-sci', 'TS/SCI']];

const MAJOR_IDS = new Set(MAJORS.map(m => m.id));
const MINOR_IDS = new Set(MINORS.map(m => m.id));
// Old ids (from before the official program list) are renamed, not dropped.
const progIds = v => (Array.isArray(v) ? v.map(programId) : []);
const CITY_IDS = new Set(CITIES.map(c => c.id));
const FAMILY_IDS = new Set(Object.keys(ROLE_FAMILIES));

/** Graduation terms from this semester forward, plus "already graduated". */
export function gradTerms(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth();
  const out = [];
  for (let year = y; year <= y + 5; year++) {
    for (const [mon, label] of [[4, 'May'], [7, 'August'], [11, 'December']]) {
      if (year === y && mon < m) continue;
      out.push(`${label} ${year}`);
    }
  }
  out.push(`Graduated ${y}`, `Graduated ${y - 1} or earlier`);
  return out;
}

/** A GPA from 0 to 4.0 with up to two decimals, or null. */
export const gpaOf = v => { const n = typeof v === 'string' ? parseFloat(v) : v; return Number.isFinite(n) && n > 0 && n <= 4.0 ? Math.round(n * 100) / 100 : null; };
const str = (v, max = 60) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);
const ids = (v, valid, max = 12) => [...new Set((Array.isArray(v) ? v : []).filter(x => typeof x === 'string' && valid.has(x)))].slice(0, max);

export function emptyProfile() {
  return {
    v: PROFILE_VERSION, stage: '', name: '',
    school: { hsGrade: '', majorIds: [], minorIds: [], gradTerm: '', gpa: null },
    goals: { families: [], cities: [], remoteOk: true, minSalary: null, wantInternships: false, dream: null },
    eligibility: { citizen: '', needsSponsorship: false, clearance: 'none' },
    find: emptyFind(),
    createdAt: null, updatedAt: null,
  };
}

const CAREER_CODE = /^\d{2}-\d{4}\.\d{2}$/;
/** The dream job (P1): an O*NET career, and the real listing it was picked from, if any. */
export function sanitizeDream(d) {
  if (!d || typeof d !== 'object' || !CAREER_CODE.test(String(d.code)) || !str(d.title)) return null;
  const l = d.listing && typeof d.listing === 'object' && str(d.listing.id) ? d.listing : null;
  return {
    code: d.code, title: str(d.title, 120),
    listing: l ? {
      id: str(l.id, 80), title: str(l.title, 160), company: str(l.company, 120), location: str(l.location, 120),
      skills: [...new Set((Array.isArray(l.skills) ? l.skills : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 25),
    } : null,
    at: str(d.at, 30) || null,
  };
}

/** Return a clean profile containing only known fields with valid values. */
export function sanitizeProfile(input) {
  const p = input && typeof input === 'object' ? input : {};
  const s = p.school || {}, g = p.goals || {}, e = p.eligibility || {};
  const salary = Number.isFinite(+g.minSalary) && +g.minSalary > 0 ? Math.min(Math.round(+g.minSalary), 500000) : null;
  return {
    v: PROFILE_VERSION,
    stage: oneOf(p.stage, STAGE_KEYS, ''),
    name: str(p.name, 40),
    school: {
      hsGrade: oneOf(s.hsGrade, HS_GRADES.map(x => x[0]), ''),
      majorIds: ids(progIds(s.majorIds), MAJOR_IDS, 2),
      minorIds: ids(progIds(s.minorIds), MINOR_IDS, 2),
      gradTerm: str(s.gradTerm, 40),
      gpa: gpaOf(s.gpa), // optional, for internships with a minimum GPA
    },
    goals: {
      families: ids(g.families, FAMILY_IDS),
      cities: ids(g.cities, CITY_IDS, 20),
      remoteOk: g.remoteOk !== false,
      minSalary: salary,
      wantInternships: !!g.wantInternships,
      dream: sanitizeDream(g.dream), // Plan it → dream job (P1)
    },
    eligibility: {
      citizen: oneOf(e.citizen, CITIZEN, ''),
      needsSponsorship: !!e.needsSponsorship,
      clearance: oneOf(e.clearance, CLEARANCE.map(x => x[0]), 'none'),
    },
    find: sanitizeFind(p.find), // "About you" answers (Find it, E1)
    createdAt: typeof p.createdAt === 'string' ? p.createdAt.slice(0, 30) : null,
    updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt.slice(0, 30) : null,
  };
}

/** Convert the older pages' profile ({ majorId, minorIds, grad, cities, ... }) into this shape. */
export function fromClassic(c = {}) {
  return sanitizeProfile({
    name: c.name, stage: c.stage,
    school: { majorIds: c.majorId ? [c.majorId] : [], minorIds: c.minorIds, gradTerm: c.grad, gpa: c.gpa },
    goals: { families: c.families, cities: c.cities, remoteOk: c.remoteOk, minSalary: c.minSalary, wantInternships: c.wantInternships },
    eligibility: { citizen: c.citizen, needsSponsorship: c.needsSponsorship, clearance: c.clearance },
  });
}

/** Convert to the older pages' shape so the jobs board and resume check use the same answers. */
export function toClassic(p) {
  const s = sanitizeProfile(p);
  return {
    name: s.name, stage: s.stage, majorId: s.school.majorIds[0] || '', minorIds: s.school.minorIds, grad: s.school.gradTerm, gpa: s.school.gpa,
    cities: s.goals.cities, families: s.goals.families, remoteOk: s.goals.remoteOk, minSalary: s.goals.minSalary,
    wantInternships: s.goals.wantInternships, citizen: s.eligibility.citizen, needsSponsorship: s.eligibility.needsSponsorship,
    clearance: s.eligibility.clearance,
  };
}

/** Merge a partial update (nested objects merge one level deep). */
export function mergeProfile(base, patch) {
  const b = sanitizeProfile(base);
  const out = { ...b, ...patch };
  for (const k of ['school', 'goals', 'eligibility', 'find']) if (patch && patch[k]) out[k] = { ...b[k], ...patch[k] };
  return sanitizeProfile(out);
}

export function majorName(id) { const k = programId(id); return MAJORS.find(m => m.id === k)?.name || MINORS.find(m => m.id === k)?.name || ''; }
