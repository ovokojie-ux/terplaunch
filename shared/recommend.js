// Recommend UMD clubs, programs, resources, and upcoming events that close the student's gaps.

import { ORGS, RESOURCES, SKILL_BUILDERS, findMajor } from './umd.js';
import { categoryOf } from './skills.js';
import { tokenize } from './text.js';

const CAREER_EVENT = /\b(career|job|internship|resume|résumé|cv|interview|networking|recruit|employer|info(?:rmation)? session|panel|alumni|linkedin|handshake|fair|workshop|professional|industry|hackathon|case competition|pitch|mentor|grad(?:uate)? school)\b/i;

export function eventRelevance(event, { families = [], missingSkills = [], majorName = '' } = {}) {
  const text = `${event.name || ''} ${event.organization || ''} ${(event.categories || []).join(' ')} ${event.description || ''}`;
  let score = 0;
  const why = [];
  const tags = event.tags || [];
  if (CAREER_EVENT.test(text) || tags.some(t => ['career', 'networking', 'workshop', 'hackathon'].includes(t))) { score += 4; why.push(tags.includes('hackathon') ? 'Hands-on project experience' : 'Career/professional development'); }
  if (tags.includes('tech') && families.some(f => ['swe', 'data', 'cyber', 'it', 'eng_elec', 'product'].includes(f))) { score += 2; why.push('Tech-focused'); }
  if (tags.includes('research') && families.some(f => ['science', 'health', 'policy', 'data'].includes(f))) { score += 2; why.push('Research experience'); }
  const toks = new Set(tokenize(text));
  const hitSkills = missingSkills.filter(s => tokenize(s).every(t => toks.has(t)));
  if (hitSkills.length) { score += 3 * hitSkills.length; why.push(`Builds ${hitSkills.slice(0, 3).join(', ')}`); }
  if (majorName && new RegExp(majorName.split(' ')[0], 'i').test(text)) { score += 2; why.push(`Related to ${majorName}`); }
  const orgMatch = ORGS.find(o => o.families.some(f => families.includes(f)) && text.toLowerCase().includes(o.name.toLowerCase().split(' (')[0].toLowerCase()));
  if (orgMatch) { score += 3; why.push(`Hosted by ${orgMatch.name}`); }
  if (/free food|pizza|refreshments/i.test(text)) why.push('Food provided');
  return { score, why };
}

/**
 * input: { profile, missingSkills: string[], resumeReport?, events?: [] }
 */
export function recommend({ profile = {}, missingSkills = [], resumeReport = null, events = [] }) {
  const major = findMajor(profile.majorId);
  const families = profile.families?.length ? profile.families : (major?.roleFamilies || []);
  const missingSet = new Set(missingSkills);
  const missingCats = new Set(missingSkills.map(categoryOf));

  const orgs = ORGS.map(o => {
    const skillHits = o.skills.filter(s => missingSet.has(s));
    const famHits = o.families.filter(f => families.includes(f));
    const score = skillHits.length * 3 + famHits.length * 2 + (famHits.includes(families[0]) ? 2 : 0);
    const why = [];
    if (skillHits.length) why.push(`Builds ${skillHits.join(', ')}`);
    if (famHits.length) why.push('Relevant to your target roles');
    return { ...o, score, why };
  }).filter(o => o.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);

  const needs = new Set(['all', ...families, ...missingCats]);
  if (resumeReport && resumeReport.overall < 85) needs.add('resume');
  if (resumeReport?.categories?.find(c => c.key === 'involvement' && c.score < 7)) needs.add('leadership');
  if (profile.needsSponsorship) needs.add('sponsorship');
  if (families.some(f => ['health', 'legal'].includes(f))) needs.add(families.find(f => ['health', 'legal'].includes(f)));
  needs.add('networking'); needs.add('interview');
  const resources = RESOURCES.map(r => {
    const hits = r.helps.filter(h => needs.has(h));
    let score = hits.length * 2 + (r.helps.includes('all') ? 1 : 0);
    if (r.helps.includes('resume') && needs.has('resume')) score += 3;
    if (r.helps.includes('sponsorship') && needs.has('sponsorship')) score += 6;
    return { ...r, score };
  }).filter(r => r.score > 1).sort((a, b) => b.score - a.score).slice(0, 8);

  const builders = [...missingCats].filter(c => SKILL_BUILDERS[c]).map(c => ({
    category: c,
    skills: missingSkills.filter(s => categoryOf(s) === c),
    ideas: SKILL_BUILDERS[c],
  }));

  const now = Date.now();
  const recEvents = events.filter(e => new Date(e.endsAt || e.startsAt).getTime() > now)
    .map(e => ({ event: e, ...eventRelevance(e, { families, missingSkills, majorName: major?.name }) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || new Date(a.event.startsAt) - new Date(b.event.startsAt))
    .slice(0, 8);

  return { orgs, resources, builders, events: recEvents };
}
