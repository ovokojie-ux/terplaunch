// How ready am I? (P2). Which skills a dream job asks for, how much each matters, and how many you have.
// Everything comes from real sources: listings on our jobs board for that career, the listing you picked
// (if any), and O*NET's in-demand tools. The score counts skills only: not experience, GPA or interviews.
//
//   const targets = targetSkills({ demand, listing });           demand: GET /api/careers/:code/skills
//   const r = readiness(targets, { resume: [...], mine: [...] }); → { score, level, have, missing, ... }

export const MAX_SKILLS = 15;
export const LEVELS = [
  [70, 'Ready to apply', 'You have most of what employers ask for. Fill the last gaps on the way.'],
  [40, 'On the way', 'You have a good share. The missing skills below are the ones to work on next.'],
  [0, 'Getting started', 'Most of these are still ahead of you, which is normal early on. Start with the top missing one.'],
];

/**
 * The skills to measure against, most important first, each with a weight and the reasons for it:
 * - in the listing you picked: +2.5
 * - share of matching listings on our board that ask for it: up to +3, plus up to +1 for "required"
 * - one of O*NET's in-demand tools for the job: +1
 * Professional skills ("communication") are left out of the score: a resume can't show them reliably.
 */
export function targetSkills({ demand, listing = null } = {}) {
  const by = new Map();
  const get = (name, category) => { if (!by.has(name)) by.set(name, { name, category: category || null, weight: 0, listings: 0, required: 0, onet: false, inListing: false }); return by.get(name); };
  const n = demand?.listings || 0;
  for (const s of demand?.skills || []) {
    const x = get(s.name, s.category);
    if (n && s.listings) { x.listings = s.listings; x.required = s.required; x.weight += 3 * (s.listings / n) + (s.required / n); }
    if (s.onet) { x.onet = true; x.weight += 1; }
  }
  for (const name of listing?.skills || []) { const x = get(name); x.inListing = true; x.weight += 2.5; }
  return [...by.values()]
    .filter(x => x.weight > 0 && x.category !== 'soft')
    .sort((a, b) => b.weight - a.weight || b.listings - a.listings || a.name.localeCompare(b.name))
    .slice(0, MAX_SKILLS);
}

/** Your score against the targets. `resume`: skills the resume check found. `mine`: skills you ticked yourself. */
export function readiness(targets, { resume = [], mine = [] } = {}) {
  const r = new Set(resume.map(s => s.toLowerCase())), m = new Set(mine.map(s => s.toLowerCase()));
  const rows = targets.map(t => {
    const k = t.name.toLowerCase();
    return { ...t, have: r.has(k) || m.has(k), from: r.has(k) ? 'resume' : m.has(k) ? 'you' : null };
  });
  const total = rows.reduce((s, x) => s + x.weight, 0);
  const got = rows.filter(x => x.have).reduce((s, x) => s + x.weight, 0);
  const score = total ? Math.round((100 * got) / total) : null;
  const level = score == null ? null : LEVELS.find(([min]) => score >= min);
  return {
    score, level: level ? { name: level[1], text: level[2] } : null,
    rows, have: rows.filter(x => x.have), missing: rows.filter(x => !x.have),
  };
}

/** Plain words for why a skill is on the list. */
export function whyText(t, listingsTotal) {
  const parts = [];
  if (t.listings) parts.push(`asked in ${t.listings} of ${listingsTotal} listing${listingsTotal === 1 ? '' : 's'}${t.required ? ` (required in ${t.required})` : ''}`);
  if (t.inListing) parts.push('in the listing you picked');
  if (t.onet) parts.push('an in-demand tool (O*NET)');
  return parts.join(' · ');
}
