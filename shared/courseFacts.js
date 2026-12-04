// Course facts in the shape shared/requirements.js asks for, from the compact snapshot that
// `npm run data:requirements` writes (datasets/umd/requirement-courses.json) or from the server's API.

/** snapshot.courses { CODE: { t, c, g, p, x, o } } -> facts(code). */
export function factsFrom(snapshot) {
  const courses = snapshot?.courses || {};
  const past = new Set(snapshot?.pastOnly || []);
  return code => {
    const c = courses[code];
    if (c) return { title: c.t, credits: c.c?.[0] ?? 3, maxCredits: c.c?.[1] ?? c.c?.[0] ?? 3, genEd: c.g || [], prereqs: c.p || [], crossListed: c.x || [], terms: c.o || [] };
    if (past.has(code)) return { title: null, credits: 3, genEd: [], prereqs: [], crossListed: [], terms: [], pastOnly: true };
    return null;
  };
}
