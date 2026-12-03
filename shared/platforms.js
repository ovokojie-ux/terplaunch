// Deep links into job platforms that don't permit scraping/redistribution (Handshake, LinkedIn,
// Indeed, Glassdoor...). Pre-filled with the student's major keywords + city + entry-level filters.

import { CITY_BY_ID, findMajor } from './umd.js';

const enc = encodeURIComponent;

function cityText(cityId) {
  const c = CITY_BY_ID[cityId];
  if (!c || cityId === 'remote') return '';
  return c.name.replace(/ \/.*$/, '').replace(/–.*$/, '');
}

export const PLATFORMS = [
  { id: 'handshake', name: 'Handshake (UMD)', note: 'Sign in with your UMD Directory ID. Employers here are recruiting Terps specifically.', build: (q, loc) => `https://umd.joinhandshake.com/stu/postings?query=${enc(q)}${loc ? '&locations=' + enc(loc) : ''}` },
  { id: 'linkedin', name: 'LinkedIn Jobs', note: 'Filtered to Entry level, posted in the last week.', build: (q, loc, remote) => `https://www.linkedin.com/jobs/search/?keywords=${enc(q)}&location=${enc(loc || 'United States')}&f_E=2&f_TPR=r604800${remote ? '&f_WT=2' : ''}` },
  { id: 'indeed', name: 'Indeed', note: 'Filtered to entry-level, last 14 days.', build: (q, loc, remote) => `https://www.indeed.com/jobs?q=${enc(q + (remote ? ' remote' : ''))}&l=${enc(loc)}&sc=0kf%3Aexplvl(ENTRY_LEVEL)%3B&fromage=14` },
  { id: 'usajobs', name: 'USAJOBS (Recent Graduates)', note: 'Federal jobs open to recent graduates (Pathways). Big for the DC area.', build: (q, loc) => `https://www.usajobs.gov/search/results/?k=${enc(q)}&l=${enc(loc)}&hp=graduates` },
  { id: 'glassdoor', name: 'Glassdoor', note: 'Good for salary and interview reviews.', build: (q, loc) => `https://www.glassdoor.com/Job/jobs.htm?sc.keyword=${enc(q + ' entry level')}&locKeyword=${enc(loc)}` },
  { id: 'clearancejobs', name: 'ClearanceJobs', note: 'Cleared and clearance-eligible defense/intel roles (U.S. citizens).', build: (q, loc) => `https://www.clearancejobs.com/jobs?keywords=${enc(q + ' entry level')}&location=${enc(loc)}` },
  { id: 'ziprecruiter', name: 'ZipRecruiter', note: '', build: (q, loc) => `https://www.ziprecruiter.com/jobs-search?search=${enc(q + ' entry level')}&location=${enc(loc)}` },
  { id: 'google', name: 'Google Jobs', note: 'Aggregates listings from many boards.', build: (q, loc) => `https://www.google.com/search?q=${enc(q + ' entry level jobs ' + loc)}&ibp=htl;jobs` },
  { id: 'idealist', name: 'Idealist', note: 'Nonprofit and social-impact jobs.', build: q => `https://www.idealist.org/en/jobs?q=${enc(q)}` , families: ['nonprofit', 'policy', 'education', 'health', 'environment'] },
  { id: 'ejobs', name: 'UMD eJobs', note: 'Jobs at the University of Maryland itself.', build: () => 'https://ejobs.umd.edu' },
  { id: 'simplify', name: 'New-grad tech list (GitHub)', note: 'Community-maintained list of new-grad tech roles.', build: () => 'https://github.com/SimplifyJobs/New-Grad-Positions', families: ['swe', 'data', 'cyber', 'it', 'product', 'eng_elec'] },
  { id: 'intel', name: 'IntelligenceCareers.gov', note: 'U.S. Intelligence Community jobs (NSA, CIA, DIA, NGA…).', build: () => 'https://www.intelligencecareers.gov', families: ['cyber', 'policy', 'data', 'swe', 'eng_elec', 'eng_systems'] },
];

export function platformLinks(profile = {}, overrideQuery) {
  const major = findMajor(profile.majorId);
  const q = overrideQuery || (profile.query || major?.keywords?.[0] || 'entry level');
  const city = (profile.cities || []).find(c => c !== 'remote');
  const loc = cityText(city);
  const remote = (profile.cities || []).includes('remote') || profile.remoteOk;
  const fams = profile.families?.length ? profile.families : major?.roleFamilies || [];
  return PLATFORMS
    .filter(p => !p.families || p.families.some(f => fams.includes(f)))
    .map(p => ({ id: p.id, name: p.name, note: p.note, url: p.build(q, loc, remote) }));
}

/** Per-job: search the same title+company on other platforms (to cross-check or find the referral). */
export function crossPlatformLinks(job) {
  const q = `${job.title} ${job.company}`;
  return [
    { id: 'linkedin', name: 'LinkedIn', url: `https://www.linkedin.com/jobs/search/?keywords=${enc(q)}` },
    { id: 'indeed', name: 'Indeed', url: `https://www.indeed.com/jobs?q=${enc(q)}` },
    { id: 'handshake', name: 'Handshake', url: `https://umd.joinhandshake.com/stu/postings?query=${enc(q)}` },
    { id: 'glassdoor', name: 'Glassdoor reviews', url: `https://www.glassdoor.com/Search/results.htm?keyword=${enc(job.company)}` },
  ];
}
