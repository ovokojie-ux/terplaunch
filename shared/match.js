// Profile/resume → job fit scoring with human-readable reasons.

import { findMajor, matchCities, CITY_BY_ID, locationMatchesCities } from './umd.js';
import { myYear, yearFit, parseTerm } from './classYear.js';

/** Your class year and GPA from the profile (classic shape: stage, grad, gpa). */
export function meOf(profile = {}, now = new Date()) {
  const y = profile.classYear !== undefined ? { year: profile.classYear, grad: parseTerm(profile.grad) } : myYear({ stage: profile.stage, gradTerm: profile.grad, now });
  return { ...y, gpa: profile.gpa ?? null };
}
/** Students before senior year get internships in their list and ranking without having to ask. */
export const wantsInternships = (profile = {}) => !!profile.wantInternships || [0, 1, 2, 3].includes(meOf(profile).year);

/**
 * profile: { majorId, minorIds[], cities[], remoteOk, families[], citizen: 'yes'|'no'|'unknown',
 *            needsSponsorship: bool, clearance: 'none'|'public-trust'|'secret'|'ts'|'ts-sci', minSalary, skills[] }
 * resumeSkills: string[] (from parseResume)
 */
export function scoreJob(job, profile = {}, resumeSkills = []) {
  const a = job.analysis || {};
  const have = new Set([...(resumeSkills || []), ...(profile.skills || [])]);
  const reasons = [];
  const flags = [];
  let score = 0;

  // Skills (45)
  const req = a.skills?.required || [];
  const pref = a.skills?.preferred || [];
  const reqHave = req.filter(s => have.has(s));
  const prefHave = pref.filter(s => have.has(s));
  const missingReq = req.filter(s => !have.has(s));
  if (!have.size) {
    score += 18;
  } else if (!req.length && !pref.length) {
    score += 22;
  } else {
    const reqFrac = req.length ? reqHave.length / req.length : 0.6;
    const prefFrac = pref.length ? prefHave.length / pref.length : 0.5;
    score += Math.round(35 * reqFrac + 10 * prefFrac);
    if (reqHave.length) reasons.push(`You have ${reqHave.length}/${req.length} required skills${reqHave.length ? ' (' + reqHave.slice(0, 4).join(', ') + ')' : ''}`);
    if (missingReq.length) flags.push({ type: 'gap', text: `Missing: ${missingReq.slice(0, 5).join(', ')}` });
  }

  // Major fit (20)
  const major = findMajor(profile.majorId);
  const minors = (profile.minorIds || []).map(findMajor).filter(Boolean);
  if (major) {
    if ((a.majors || []).includes(major.name)) { score += 20; reasons.push(`Lists ${major.name} as a fit`); }
    else if (a.family && major.roleFamilies[0] === a.family) { score += 16; reasons.push(`Typical ${major.name} career path`); }
    else if (a.family && major.roleFamilies.includes(a.family)) { score += 11; reasons.push(`Common path for ${major.name} majors`); }
    else if (minors.some(m => (a.majors || []).includes(m.name) || m.roleFamilies.includes(a.family))) { score += 9; reasons.push('Fits your minor / second major'); }
  } else score += 8;

  // Level (15)
  const levelPts = { entry: 15, unspecified: 10, early: 9, mid: 2, senior: 0, intern: wantsInternships(profile) ? 12 : 0 }[a.level] ?? 8;
  score += levelPts;
  if (a.level === 'entry') reasons.push('Entry-level / new-grad role');
  if (a.level === 'mid' || a.level === 'senior') flags.push({ type: 'level', text: `Asks for ${a.yearsRequired ?? 'several'}+ years of experience` });

  // Location (10)
  const prefs = profile.cities || [];
  const jobCities = matchCities(job.location || '');
  const remote = a.workMode === 'remote' || jobCities.includes('remote');
  if (!prefs.length) score += 6;
  else if (jobCities.some(c => prefs.includes(c))) { score += 10; reasons.push(`In ${CITY_BY_ID[jobCities.find(c => prefs.includes(c))]?.name || 'your city'}`); }
  else if (remote && (profile.remoteOk || prefs.includes('remote'))) { score += 10; reasons.push('Remote'); }
  else if (locationMatchesCities(job.location || '', prefs.filter(p => p !== 'remote'), { lat: job.lat, lng: job.lng })) { score += 9; reasons.push('Commutable from your city'); }
  else if (jobCities.some(c => prefs.some(p => CITY_BY_ID[p]?.metro && CITY_BY_ID[p]?.metro === CITY_BY_ID[c]?.metro))) { score += 7; reasons.push('In your metro area'); }

  // Interests (10)
  if ((profile.families || []).includes(a.family)) { score += 10; reasons.push(`Matches your interest: ${a.familyLabel}`); }
  else if (!(profile.families || []).length) score += 4;

  // Eligibility gates
  let multiplier = 1;
  if (a.citizenshipRequired && profile.citizen === 'no') { multiplier = 0.25; flags.push({ type: 'ineligible', text: 'Requires U.S. citizenship' }); }
  if (a.sponsorship === 'no' && profile.needsSponsorship) { multiplier = Math.min(multiplier, 0.3); flags.push({ type: 'ineligible', text: 'Will not sponsor visas' }); }
  if (a.sponsorship === 'yes' && profile.needsSponsorship) reasons.push('Sponsorship mentioned');
  if (a.clearance?.activeRequired && (!profile.clearance || profile.clearance === 'none')) { multiplier = Math.min(multiplier, 0.4); flags.push({ type: 'clearance', text: `Requires an active ${a.clearance.level} clearance` }); }
  else if (a.clearance) flags.push({ type: 'clearance', text: `${a.clearance.level}${a.clearance.obtainable ? ' (can be obtained)' : ''}` });
  const sal = a.salary || job.salary;
  if (profile.minSalary && sal?.annualMax && sal.annualMax < profile.minSalary) { score -= 6; flags.push({ type: 'salary', text: 'Below your salary target' }); }
  // Who can apply: class year, graduation date, minimum GPA (from the posting's words)
  const who = yearFit(a.who, meOf(profile), { level: a.level });
  if (who.status === 'notyet' || who.status === 'past' || who.status === 'gradonly') { multiplier = Math.min(multiplier, 0.35); flags.push({ type: 'year', text: who.tag }); }
  else if (who.status === 'gpa') { multiplier = Math.min(multiplier, 0.5); flags.push({ type: 'gpa', text: `Asks for a GPA of ${a.who.gpa.toFixed(1)}+` }); }
  else if (who.status === 'later') { multiplier = Math.min(multiplier, 0.6); flags.push({ type: 'year', text: 'Full-time: for after you graduate' }); }
  else if (who.status === 'open') { if (who.firstYear && meOf(profile).year <= 2) score += 8; reasons.unshift(who.tag); }
  if (job.trust?.level === 'flagged') { multiplier = Math.min(multiplier, 0.2); flags.push({ type: 'trust', text: 'Flagged as suspicious' }); }

  const final = Math.max(0, Math.min(100, Math.round(score * multiplier)));
  return { score: final, reasons, flags, missing: missingReq, have: [...reqHave, ...prefHave], who };
}

export function rankJobs(jobs, profile, resumeSkills) {
  return jobs.map(j => ({ job: j, fit: scoreJob(j, profile, resumeSkills) }))
    .sort((x, y) => y.fit.score - x.fit.score);
}

/** Most-demanded skills across a set of jobs → [{name, count, category}] */
export function demandedSkills(jobs, { limit = 25 } = {}) {
  const counts = new Map();
  for (const j of jobs) {
    const a = j.analysis || {};
    for (const s of a.skills?.required || []) counts.set(s, (counts.get(s) || 0) + 2);
    for (const s of a.skills?.preferred || []) counts.set(s, (counts.get(s) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([name, count]) => ({ name, count }));
}
