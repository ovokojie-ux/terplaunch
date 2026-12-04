// Course facts in the shapes the plan checker (shared/requirements.js) and plan builder (shared/planBuilder.js) use.
// Built from the compact form `npm run data:requirements` writes (datasets/umd/requirement-courses.json), which the
// server also produces from the full database: { CODE: { t, c, g, p, x, o, r, z, d } }.
import { parsePrereq } from './prereqs.js';

const seasonOf = term => (/08$/.test(term) ? 'fall' : /01$/.test(term) ? 'spring' : /05|06|07$/.test(term) ? 'summer' : /12$/.test(term) ? 'winter' : null);

/** One compact record -> a course object. */
export function courseFrom(id, c) {
  let parsed;
  return {
    id, dept: id.slice(0, 4), level: +id[4] * 100,
    title: c.t || null, description: c.d || '',
    credits: c.c?.[0] ?? 3, maxCredits: c.c?.[1] ?? c.c?.[0] ?? 3,
    genEd: c.g || [], prereqIds: c.p || [], crossListed: c.x || [],
    prereqText: c.r || '', restriction: c.z || '',
    get prereq() { return (parsed ??= parsePrereq(c.r)); },
    terms: c.o || [],
    seasons: [...new Set((c.o || []).map(seasonOf).filter(Boolean))],
  };
}

/**
 * snapshot -> { get(code), list(), facts(code), terms }.
 * facts(code) is what validatePlan needs; courses only PlanetTerp knows (not offered lately) get placeholder facts.
 */
export function catalogFrom(snapshot) {
  const map = new Map(Object.entries(snapshot?.courses || {}).map(([id, c]) => [id, courseFrom(id, c)]));
  const past = new Set(snapshot?.pastOnly || []);
  const all = [...map.values()];
  return {
    terms: snapshot?.about?.terms || [],
    get: code => map.get(code) || null,
    list: () => all,
    has: code => map.has(code),
    facts: code => {
      const c = map.get(code);
      if (c) return { title: c.title, credits: c.credits, maxCredits: c.maxCredits, genEd: c.genEd, prereqs: c.prereqIds, crossListed: c.crossListed, terms: c.terms };
      if (past.has(code)) return { title: null, credits: 3, genEd: [], prereqs: [], crossListed: [], terms: [], pastOnly: true };
      return null;
    },
  };
}

/** Just the facts function (kept for callers that only check plans). */
export const factsFrom = snapshot => catalogFrom(snapshot).facts;
