// A major's official 4-year plan links (data: shared/data/four-year-plans.js, from `npm run data:plans`).
import { FOUR_YEAR_PLANS, COLLEGE_PLAN_PAGES, FOUR_YEAR_PLANS_SOURCE } from './data/four-year-plans.js';
import { PROGRAM_BY_ID, COLLEGES, programId } from './umd.js';

export { FOUR_YEAR_PLANS_SOURCE };

/**
 * { plans: [{ label, url, kind }], colleges: [{ code, name, url }] } for a major id (old ids work too).
 * `colleges` is always filled: each college's own page of plans, or the campus hub for a major with no college.
 */
export function plansFor(id) {
  const mid = programId(id);
  const p = PROGRAM_BY_ID[mid];
  if (!p) return null;
  const plans = FOUR_YEAR_PLANS[mid] || [];
  const colleges = (p.colleges || []).filter(c => COLLEGE_PLAN_PAGES[c] && !plans.some(x => x.url === COLLEGE_PLAN_PAGES[c])).map(c => ({ code: c, name: COLLEGES[c]?.name || c, url: COLLEGE_PLAN_PAGES[c] }));
  return {
    plans,
    colleges: colleges.length ? colleges : [{ code: null, name: 'UMD 4-year plans', url: FOUR_YEAR_PLANS_SOURCE.hub }],
  };
}
