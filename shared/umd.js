// University of Maryland, College Park reference data + "UMD ties" detection.
// This project is UNOFFICIAL and not affiliated with or endorsed by UMD.
// Reference data is curated; every entry should be re-checked each semester (see README "Data stewardship").
// Where we are not certain of an exact deep URL, we link to a TerpLink or umd.edu search instead of guessing.

import { normalizeWhitespace } from './text.js';
import { PROGRAMS, COLLEGES } from './data/programs.js';

export const CAMPUS = { name: 'University of Maryland, College Park', lat: 38.9869, lng: -76.9426 };

const tl = q => `https://terplink.umd.edu/organizations?query=${encodeURIComponent(q)}`;
const siteSearch = q => `https://www.google.com/search?q=${encodeURIComponent('site:umd.edu ' + q)}`;

// ---------------------------------------------------------------------------
// Programs: every major, minor, certificate, and pre-professional track, imported from UMD Admissions
// (shared/data/programs.js, rebuilt with `npm run data:programs`).
// CAREER_TAGS is TerpLaunch's own link from each major to role families (roles.js) and the keywords
// used for LinkedIn/Indeed/Handshake searches. 0.7 replaces it with the full fields map.
// ---------------------------------------------------------------------------
export { PROGRAMS, COLLEGES, INTERESTS, PROGRAMS_SOURCE } from './data/programs.js';

const CAREER_TAGS = {
  'aerospace-engineering': [['eng_mech','eng_systems'], ['aerospace engineer','systems engineer','propulsion engineer']],
  'bioengineering': [['eng_chem','science','health'], ['biomedical engineer','bioengineer','medical device engineer']],
  'chemical-engineering': [['eng_chem','science'], ['chemical engineer','process engineer','manufacturing engineer']],
  'civil-engineering': [['eng_civil'], ['civil engineer','structural engineer','transportation engineer']],
  'computer-engineering': [['eng_elec','swe'], ['computer engineer','embedded software engineer','hardware engineer']],
  'cyber-physical-systems-engineering': [['eng_elec','eng_systems','swe'], ['embedded systems engineer','systems engineer','controls engineer']],
  'electrical-engineering': [['eng_elec','eng_systems'], ['electrical engineer','RF engineer','power engineer']],
  'fire-protection-engineering': [['eng_civil'], ['fire protection engineer','fire safety engineer']],
  'materials-science-and-engineering': [['eng_chem','science'], ['materials engineer','process engineer']],
  'mechanical-engineering': [['eng_mech','eng_systems'], ['mechanical engineer','design engineer','manufacturing engineer']],
  'computer-science': [['swe','data','cyber','it'], ['software engineer','software developer','new grad software']],
  'mathematics': [['data','finance','swe','education'], ['data analyst','quantitative analyst','actuarial analyst']],
  'physics': [['science','eng_systems','data','swe'], ['research assistant physics','systems engineer','data analyst']],
  'astronomy': [['science','data','swe'], ['research assistant','data analyst','software engineer scientific']],
  'chemistry': [['science','eng_chem'], ['chemist','laboratory technician','quality control analyst']],
  'biochemistry': [['science','health'], ['research associate','laboratory technician','biochemist']],
  'biological-sciences': [['science','health'], ['research technician','laboratory assistant','clinical research coordinator']],
  'neuroscience': [['science','health'], ['research assistant neuroscience','clinical research coordinator']],
  'atmospheric-and-oceanic-science': [['science','environment','data'], ['meteorologist','climate data analyst','atmospheric scientist']],
  'geology': [['science','environment'], ['geologist','environmental scientist','geotechnical technician']],
  'information-science': [['it','data','product','swe','cyber'], ['IT analyst','business analyst','UX designer','data analyst']],
  'technology-and-information-design': [['product'], ['UX designer','product designer','UI designer']],
  'social-data-science': [['data','policy'], ['data analyst','research analyst','policy analyst']],
  'accounting': [['accounting','finance'], ['staff accountant','audit associate','tax associate']],
  'finance': [['finance','consulting'], ['financial analyst','investment banking analyst','credit analyst']],
  'information-systems': [['consulting','data','it'], ['business analyst','technology consultant','IT analyst']],
  'international-business': [['consulting','operations','marketing'], ['business analyst','international business associate']],
  'management': [['consulting','hr','operations','sales'], ['management trainee','business analyst','operations associate']],
  'marketing': [['marketing','sales'], ['marketing coordinator','marketing analyst','brand associate']],
  'operations-management-and-business-analytics': [['operations','data','consulting'], ['business analyst','operations analyst','data analyst']],
  'supply-chain-management': [['operations'], ['supply chain analyst','logistics coordinator','procurement analyst']],
  'economics': [['finance','data','policy','consulting'], ['economic analyst','research assistant economics','financial analyst']],
  'government-and-politics': [['policy','legal','nonprofit'], ['legislative assistant','policy analyst','program assistant']],
  'psychology': [['health','hr','science','product'], ['research assistant psychology','behavior technician','UX researcher']],
  'criminology-and-criminal-justice': [['policy','legal'], ['criminal justice analyst','investigator','intelligence analyst']],
  'sociology': [['policy','nonprofit','data'], ['research assistant','program coordinator','social research analyst']],
  'anthropology': [['policy','nonprofit','product'], ['research assistant','UX researcher','program coordinator']],
  'geographical-sciences': [['environment','data'], ['GIS analyst','geospatial analyst']],
  'hearing-and-speech-sciences': [['health','education'], ['speech language pathology assistant','audiology assistant']],
  'african-american-studies': [['nonprofit','policy','education'], ['program coordinator','policy associate']],
  'public-policy': [['policy','nonprofit','consulting'], ['policy analyst','program analyst','legislative assistant']],
  'journalism': [['journalism','marketing'], ['reporter','digital producer','communications associate']],
  'public-health-science': [['health','science','data'], ['public health analyst','clinical research coordinator','health educator']],
  'public-health-practice': [['health','nonprofit'], ['community health worker','health educator','program coordinator']],
  'kinesiology': [['health'], ['exercise physiologist','physical therapy aide','strength coach']],
  'family-health': [['health','nonprofit','education'], ['family support specialist','case manager','program coordinator']],
  'communication': [['marketing','journalism','hr'], ['communications coordinator','public relations associate','marketing coordinator']],
  'english': [['journalism','marketing','education','legal'], ['editorial assistant','content writer','communications associate']],
  'history': [['policy','legal','education','arts'], ['research assistant','archivist assistant','paralegal']],
  'philosophy': [['legal','policy','consulting'], ['paralegal','policy associate','analyst']],
  'linguistics': [['data','education','policy'], ['language analyst','NLP data annotator','linguist']],
  'art-history': [['arts'], ['museum assistant','gallery associate','collections assistant']],
  'studio-art': [['product','arts','marketing'], ['graphic designer','production artist']],
  'immersive-media-design': [['product','swe'], ['XR developer','game developer','creative technologist']],
  'cinema-and-media-studies': [['journalism','marketing','arts'], ['production assistant','video editor','media associate']],
  'theatre': [['arts','education'], ['stage manager','production assistant']],
  'dance': [['arts','education'], ['dance instructor','arts administrator']],
  'spanish-language-literatures-and-culture': [['education','policy','nonprofit'], ['bilingual coordinator','translator','program associate']],
  'chinese': [['policy','education','consulting'], ['language analyst','translator']],
  'arabic-studies': [['policy','education'], ['language analyst','translator']],
  'japanese': [['education','consulting'], ['translator','program associate']],
  'french-language-and-literature': [['education','policy'], ['translator','program associate']],
  'women-gender-and-sexuality-studies': [['nonprofit','policy'], ['program coordinator','advocacy associate']],
  'american-studies': [['policy','nonprofit','arts'], ['research assistant','program coordinator']],
  'agricultural-and-resource-economics': [['data','finance','policy','environment'], ['economic analyst','agricultural economist','research assistant']],
  'agricultural-science-and-technology': [['environment','science'], ['agronomist','agricultural technician']],
  'animal-science': [['science','health'], ['veterinary technician','animal research technician']],
  'environmental-science-and-policy': [['environment','policy'], ['environmental scientist','sustainability analyst','environmental policy associate']],
  'environmental-science-and-technology': [['environment','science','eng_civil'], ['environmental technician','environmental scientist']],
  'landscape-architecture': [['architecture','environment'], ['landscape designer','landscape architect in training']],
  'nutrition-and-food-science': [['health','science'], ['food scientist','nutrition educator','quality assurance technician']],
  'plant-science': [['science','environment'], ['plant scientist','research technician','horticulturist']],
  'fermentation-science': [['science','eng_chem'], ['quality control technician','fermentation technician']],
  'architecture': [['architecture','product'], ['architectural designer','junior architect']],
  'real-estate-and-the-built-environment': [['architecture','finance'], ['real estate analyst','development associate']],
  'elementary-education': [['education'], ['elementary teacher','teacher resident']],
  'early-childhood-and-early-childhood-special-education': [['education'], ['preschool teacher','early childhood educator']],
  'elementary-middle-special-education': [['education','health'], ['special education teacher','behavior technician']],
  'human-development': [['education','nonprofit','health'], ['program coordinator','research assistant','youth development specialist']],
  'individual-studies-program': [['consulting','nonprofit'], ['analyst','program associate']],
  'art-education': [['education','arts'], ['art teacher','teacher resident']],
  'artificial-intelligence-computational-structures-for-ai-systems': [['swe','data'], ['machine learning engineer','AI engineer','software engineer']],
  'biocomputational-engineering': [['eng_chem','data','science'], ['bioinformatics engineer','computational biologist','bioengineer']],
  'classics': [['education','legal','arts'], ['research assistant','editorial assistant']],
  'german-studies': [['education','policy'], ['language specialist','teacher']],
  'global-and-foreign-policy': [['policy','nonprofit'], ['policy analyst','foreign affairs','research assistant']],
  'global-health': [['health','nonprofit','policy'], ['global health program coordinator','public health associate']],
  'italian-studies': [['education','arts'], ['language specialist','teacher']],
  'jewish-studies': [['nonprofit','education'], ['program coordinator','research assistant']],
  'mechatronics-engineering': [['eng_mech','eng_elec','eng_systems'], ['mechatronics engineer','robotics engineer','controls engineer']],
  'middle-school-education-mathematics-and-science': [['education'], ['middle school teacher','math teacher','science teacher']],
  'music-education': [['education','arts'], ['music teacher','band director']],
  'music-liberal-arts-program': [['arts','education'], ['arts administration','music']],
  'music-professional-program': [['arts','education'], ['musician','music instructor']],
  'persian-studies': [['policy','education'], ['language analyst','research assistant']],
  'philosophy-politics-and-economics': [['policy','consulting','legal'], ['policy analyst','research associate','consulting analyst']],
  'religions-of-the-ancient-middle-east': [['education','nonprofit'], ['research assistant','program coordinator']],
  'romance-languages': [['education','policy'], ['language specialist','teacher']],
  'russian-language-and-literature': [['policy','education'], ['language analyst','translator']],
  'secondary-education-english': [['education'], ['high school English teacher','teacher resident']],
  'secondary-education-mathematics': [['education'], ['high school math teacher','teacher resident']],
  'secondary-education-science': [['education','science'], ['high school science teacher','teacher resident']],
  'secondary-education-social-studies': [['education'], ['social studies teacher','teacher resident']],
  'secondary-education-world-languages': [['education'], ['world language teacher','Spanish teacher']],
};

/** Old TerpLaunch major ids -> the official program id, so saved profiles keep their major. */
export const MAJOR_ALIASES = {"operations-management-business-analytics":"operations-management-and-business-analytics","african-american-and-africana-studies":"african-american-studies","community-health":"public-health-practice","family-science":"family-health","spanish-language-literatures-and-cultures":"spanish-language-literatures-and-culture","animal-sciences":"animal-science","plant-sciences":"plant-science","real-estate-development":"real-estate-and-the-built-environment","early-childhood-education":"early-childhood-and-early-childhood-special-education","special-education":"elementary-middle-special-education","individual-studies":"individual-studies-program"};

const collegeLabel = p => (p.colleges.length ? COLLEGES[p.colleges[0]].short : 'Other programs');
/**
 * Links on UMD Admissions' "All programs" page that no longer work, with the department's current page for the
 * same program (each checked Dec 6, 2026). The generated file keeps UMD's link as UMD publishes it; drop an entry
 * once UMD fixes its page (`npm run data:programs` will pick that up).
 */
export const PROGRAM_LINK_FIXES = {
  psychology: 'https://psyc.umd.edu/undergraduate/program-overview', // psyc.umd.edu/landing/Undergraduate: not found
  'history-and-theory-of-architecture': 'https://arch.umd.edu/programs/undergraduate-programs/minors/history-and-theory-architecture', // not found
  'disability-studies': 'https://education.umd.edu/academics/programs/undergraduate/disability-studies-minor-0', // education.umd.edu/disability-studies-minor-0: forbidden
};
const toEntry = p => ({
  ...p,
  url: PROGRAM_LINK_FIXES[p.id] || p.url,
  college: collegeLabel(p),
  roleFamilies: CAREER_TAGS[p.id]?.[0] || [],
  keywords: CAREER_TAGS[p.id]?.[1] || [],
});

export const PROGRAM_BY_ID = Object.fromEntries(PROGRAMS.map(p => [p.id, toEntry(p)]));
/** Majors, A to Z. Each has id, name, college (short name), colleges, lep, shadyGrove, url, roleFamilies, keywords. */
export const MAJORS = PROGRAMS.filter(p => p.kinds.includes('major')).map(p => PROGRAM_BY_ID[p.id]);
/** Minors and certificates, A to Z. */
export const MINORS = PROGRAMS.filter(p => p.kinds.includes('minor') || p.kinds.includes('certificate')).map(p => PROGRAM_BY_ID[p.id]);
export const MAJOR_BY_ID = Object.fromEntries(MAJORS.map(m => [m.id, m]));

/** Resolve an old or current id to the current program id (or ''). */
export function programId(id) {
  const k = String(id || '').toLowerCase();
  const to = MAJOR_ALIASES[k] || k;
  return PROGRAM_BY_ID[to] ? to : '';
}

export function findMajor(nameOrId) {
  if (!nameOrId) return null;
  const k = String(nameOrId).toLowerCase();
  const id = programId(k);
  if (id) return PROGRAM_BY_ID[id];
  return MAJORS.find(m => m.name.toLowerCase() === k) || MAJORS.find(m => m.name.toLowerCase().includes(k)) || null;
}

/** Majors that fit a role family (for "good for: Mechanical Eng, Aerospace Eng" on job cards). */
export function majorsForFamily(family) {
  if (!family) return [];
  return MAJORS.filter(m => m.roleFamilies[0] === family).concat(MAJORS.filter(m => m.roleFamilies.slice(1).includes(family))).map(m => m.name);
}

// ---------------------------------------------------------------------------
// Locations
// ---------------------------------------------------------------------------
export const CITIES = [
  { id: 'college-park', name: 'College Park, MD', lat: 38.9807, lng: -76.9369, metro: 'dmv' },
  { id: 'washington-dc', name: 'Washington, DC', lat: 38.9072, lng: -77.0369, metro: 'dmv' },
  { id: 'baltimore', name: 'Baltimore, MD', lat: 39.2904, lng: -76.6122, metro: 'baltimore' },
  { id: 'bethesda', name: 'Bethesda, MD', lat: 38.9847, lng: -77.0947, metro: 'dmv' },
  { id: 'rockville', name: 'Rockville, MD', lat: 39.084, lng: -77.1528, metro: 'dmv' },
  { id: 'gaithersburg', name: 'Gaithersburg, MD', lat: 39.1434, lng: -77.2014, metro: 'dmv' },
  { id: 'silver-spring', name: 'Silver Spring, MD', lat: 38.9907, lng: -77.0261, metro: 'dmv' },
  { id: 'greenbelt', name: 'Greenbelt, MD', lat: 39.0046, lng: -76.8755, metro: 'dmv' },
  { id: 'columbia-md', name: 'Columbia, MD', lat: 39.2037, lng: -76.861, metro: 'baltimore' },
  { id: 'annapolis-junction', name: 'Annapolis Junction / Fort Meade, MD', lat: 39.1173, lng: -76.7769, metro: 'baltimore' },
  { id: 'annapolis', name: 'Annapolis, MD', lat: 38.9784, lng: -76.4922, metro: 'baltimore' },
  { id: 'laurel', name: 'Laurel, MD', lat: 39.0993, lng: -76.8483, metro: 'dmv' },
  { id: 'arlington', name: 'Arlington, VA', lat: 38.8816, lng: -77.091, metro: 'dmv' },
  { id: 'alexandria', name: 'Alexandria, VA', lat: 38.8048, lng: -77.0469, metro: 'dmv' },
  { id: 'mclean-tysons', name: 'McLean / Tysons, VA', lat: 38.9187, lng: -77.2311, metro: 'dmv' },
  { id: 'reston-herndon', name: 'Reston / Herndon, VA', lat: 38.9586, lng: -77.357, metro: 'dmv' },
  { id: 'chantilly', name: 'Chantilly, VA', lat: 38.8943, lng: -77.4311, metro: 'dmv' },
  { id: 'new-york', name: 'New York, NY', lat: 40.7128, lng: -74.006, metro: 'nyc' },
  { id: 'philadelphia', name: 'Philadelphia, PA', lat: 39.9526, lng: -75.1652, metro: 'phl' },
  { id: 'boston', name: 'Boston, MA', lat: 42.3601, lng: -71.0589, metro: 'bos' },
  { id: 'raleigh-durham', name: 'Raleigh–Durham, NC', lat: 35.7796, lng: -78.6382, metro: 'rdu' },
  { id: 'atlanta', name: 'Atlanta, GA', lat: 33.749, lng: -84.388, metro: 'atl' },
  { id: 'chicago', name: 'Chicago, IL', lat: 41.8781, lng: -87.6298, metro: 'chi' },
  { id: 'austin', name: 'Austin, TX', lat: 30.2672, lng: -97.7431, metro: 'aus' },
  { id: 'dallas', name: 'Dallas, TX', lat: 32.7767, lng: -96.797, metro: 'dfw' },
  { id: 'houston', name: 'Houston, TX', lat: 29.7604, lng: -95.3698, metro: 'hou' },
  { id: 'denver', name: 'Denver, CO', lat: 39.7392, lng: -104.9903, metro: 'den' },
  { id: 'seattle', name: 'Seattle, WA', lat: 47.6062, lng: -122.3321, metro: 'sea' },
  { id: 'sf-bay-area', name: 'San Francisco Bay Area, CA', lat: 37.7749, lng: -122.4194, metro: 'sf' },
  { id: 'los-angeles', name: 'Los Angeles, CA', lat: 34.0522, lng: -118.2437, metro: 'la' },
  { id: 'remote', name: 'Remote (US)', lat: null, lng: null, metro: 'remote' },
];

const CITY_ALIASES = [
  [/college park(?!,? (?:ga|georgia)\b)|hyattsville|riverdale|berwyn heights|adelphi|beltsville|lanham|landover|bowie|largo|upper marlboro|takoma park|suitland|prince george/i, 'college-park'],
  [/washington,? d\.?c|district of columbia|\bdc\b|washington dc/i, 'washington-dc'],
  [/baltimore|towson|linthicum|glen burnie|hunt valley|owings mills|catonsville/i, 'baltimore'],
  [/bethesda|chevy chase|north bethesda/i, 'bethesda'],
  [/rockville|potomac/i, 'rockville'],
  [/gaithersburg|germantown|clarksburg|frederick/i, 'gaithersburg'],
  [/silver spring|wheaton|white oak/i, 'silver-spring'],
  [/greenbelt/i, 'greenbelt'],
  [/columbia,? md|elkridge|ellicott city|hanover,? md|aberdeen/i, 'columbia-md'],
  [/annapolis junction|fort meade|ft\.? meade|odenton/i, 'annapolis-junction'],
  [/annapolis(?! junction)/i, 'annapolis'],
  [/laurel/i, 'laurel'],
  [/arlington|crystal city|rosslyn|ballston|pentagon/i, 'arlington'],
  [/alexandria|springfield,? va|fort belvoir/i, 'alexandria'],
  [/mclean|tysons|vienna,? va|falls church/i, 'mclean-tysons'],
  [/reston|herndon|sterling|dulles|ashburn/i, 'reston-herndon'],
  [/chantilly|fairfax|centreville|manassas/i, 'chantilly'],
  [/new york|nyc|manhattan|brooklyn|jersey city/i, 'new-york'],
  [/philadelphia|king of prussia/i, 'philadelphia'],
  [/boston|cambridge,? ma/i, 'boston'],
  [/raleigh|durham|chapel hill|research triangle|cary,? nc|morrisville/i, 'raleigh-durham'],
  [/atlanta/i, 'atlanta'],
  [/chicago/i, 'chicago'],
  [/austin/i, 'austin'],
  [/dallas|plano|irving|fort worth/i, 'dallas'],
  [/houston/i, 'houston'],
  [/denver|boulder|aurora,? co/i, 'denver'],
  [/seattle|redmond|bellevue|kirkland/i, 'seattle'],
  [/san francisco|mountain view|palo alto|menlo park|sunnyvale|san jose|santa clara|oakland|cupertino|bay area/i, 'sf-bay-area'],
  [/los angeles|santa monica|culver city|el segundo|irvine/i, 'los-angeles'],
  [/remote|anywhere|work from home|virtual|telework/i, 'remote'],
];

export const CITY_BY_ID = Object.fromEntries(CITIES.map(c => [c.id, c]));

/** Map a free-text location ("Fort Meade, MD; Remote") to known city ids. */
export function matchCities(location = '') {
  const ids = new Set();
  for (const [re, id] of CITY_ALIASES) if (re.test(location)) ids.add(id);
  return [...ids];
}

export function milesBetween(a, b) {
  if (a?.lat == null || b?.lat == null) return null;
  const R = 3958.8, toRad = d => d * Math.PI / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Does a job location fall in (or within `radius` miles of) any of the chosen cities? */
export function locationMatchesCities(location = '', cityIds = [], { lat = null, lng = null, radius = 15 } = {}) {
  if (!cityIds.length) return true;
  const jc = matchCities(location);
  if (jc.some(c => cityIds.includes(c))) return true;
  const points = (lat != null && lng != null ? [{ lat, lng }] : []).concat(jc.filter(c => c !== 'remote').map(c => CITY_BY_ID[c]));
  for (const id of cityIds) {
    const c = CITY_BY_ID[id];
    if (!c || c.lat == null) continue;
    if (points.some(p => milesBetween(c, p) <= radius)) return true;
  }
  return false;
}

export function milesFromCampus(job) {
  if (job.lat != null && job.lng != null) return milesBetween(CAMPUS, { lat: job.lat, lng: job.lng });
  const ids = matchCities(job.location || '').filter(id => id !== 'remote');
  const dists = ids.map(id => milesBetween(CAMPUS, CITY_BY_ID[id])).filter(d => d != null);
  return dists.length ? Math.min(...dists) : null;
}

// ---------------------------------------------------------------------------
// Employers with UMD ties. `basis` explains the claim; keep it factual.
// kind: affiliate (formal UMD partnership / on or next to campus), founder (founded by a Terp),
// spinout (UMD research spinout), recruiter (large Terp alumni population / frequent campus recruiter),
// umd (UMD itself).
// ---------------------------------------------------------------------------
const E = (names, kind, basis) => ({ names, kind, basis });
export const UMD_EMPLOYERS = [
  E(['University of Maryland', 'University of Maryland, College Park', 'UMD', 'UMIACS', 'Applied Research Laboratory for Intelligence and Security', 'ARLIS', 'University of Maryland College Park'], 'umd', 'This is a University of Maryland, College Park position.'),
  E(['IonQ'], 'spinout', 'Quantum computing company built on UMD research; headquartered in College Park.'),
  E(['Under Armour'], 'founder', 'Founded by UMD alumnus Kevin Plank.'),
  E(['Google', 'Alphabet'], 'founder', 'Co-founded by UMD alumnus Sergey Brin.'),
  E(['The Jim Henson Company'], 'founder', 'Founded by UMD alumnus Jim Henson.'),
  E(['NIST', 'National Institute of Standards and Technology'], 'affiliate', 'Partners with UMD in joint research institutes (e.g., the Joint Quantum Institute and QuICS).'),
  E(['NASA', 'Goddard Space Flight Center', 'NASA Goddard'], 'affiliate', 'Goddard (Greenbelt, MD) has long-standing UMD research partnerships, including through ESSIC.'),
  E(['NOAA', 'National Oceanic and Atmospheric Administration', 'National Weather Service'], 'affiliate', 'NOAA’s Center for Weather and Climate Prediction sits in College Park; UMD partners through ESSIC/CISESS.'),
  E(['Food and Drug Administration', 'FDA'], 'affiliate', 'UMD and FDA run the Joint Institute for Food Safety and Applied Nutrition (JIFSAN).'),
  E(['Army Research Laboratory', 'DEVCOM ARL', 'DEVCOM Army Research Laboratory'], 'affiliate', 'Adelphi, MD lab with UMD research collaborations.'),
  E(['Booz Allen Hamilton', 'Booz Allen'], 'recruiter', 'Large DC-area employer with a big Terp alumni network.'),
  E(['Lockheed Martin'], 'recruiter', 'Bethesda-headquartered; large Terp alumni network.'),
  E(['Northrop Grumman'], 'recruiter', 'Major DMV engineering employer with a big Terp alumni network.'),
  E(['Capital One'], 'recruiter', 'DMV-headquartered (McLean, VA); recruits heavily from UMD.'),
  E(['Leidos'], 'recruiter', 'Reston-headquartered contractor with many Terp alumni.'),
  E(['MITRE', 'The MITRE Corporation'], 'recruiter', 'McLean-based FFRDC operator with many Terp alumni.'),
  E(['Johns Hopkins University Applied Physics Laboratory', 'JHU APL', 'Johns Hopkins APL', 'Applied Physics Laboratory'], 'recruiter', 'Laurel, MD lab with many Terp alumni.'),
  E(['Deloitte'], 'recruiter', 'Large Terp alumni network (consulting, audit, tax).'),
  E(['EY', 'Ernst & Young'], 'recruiter', 'Large Terp alumni network (assurance, tax, consulting).'),
  E(['PwC', 'PricewaterhouseCoopers'], 'recruiter', 'Large Terp alumni network (assurance, tax, consulting).'),
  E(['KPMG'], 'recruiter', 'Large Terp alumni network (audit, tax, advisory).'),
  E(['Accenture', 'Accenture Federal Services'], 'recruiter', 'Large Terp alumni network.'),
  E(['Amazon', 'Amazon Web Services', 'AWS'], 'recruiter', 'Large Terp alumni network; major Northern Virginia presence.'),
  E(['Microsoft'], 'recruiter', 'Large Terp alumni network.'),
  E(['IBM'], 'recruiter', 'Large Terp alumni network.'),
  E(['CACI'], 'recruiter', 'DMV contractor with many Terp alumni.'),
  E(['SAIC', 'Science Applications International'], 'recruiter', 'DMV contractor with many Terp alumni.'),
  E(['General Dynamics', 'GDIT', 'General Dynamics Information Technology'], 'recruiter', 'DMV contractor with many Terp alumni.'),
  E(['BAE Systems'], 'recruiter', 'DMV defense employer with many Terp alumni.'),
  E(['RTX', 'Raytheon'], 'recruiter', 'Defense employer with many Terp alumni.'),
  E(['Fannie Mae'], 'recruiter', 'DC-headquartered; many Terp alumni.'),
  E(['Freddie Mac'], 'recruiter', 'McLean-headquartered; many Terp alumni.'),
  E(['T. Rowe Price'], 'recruiter', 'Baltimore-headquartered; many Terp alumni.'),
  E(['Marriott', 'Marriott International'], 'recruiter', 'Bethesda-headquartered; many Terp alumni.'),
  E(['GEICO'], 'recruiter', 'Chevy Chase–headquartered; many Terp alumni.'),
  E(['National Security Agency', 'NSA'], 'recruiter', 'Fort Meade (≈20 mi from campus); many Terp alumni.'),
  E(['National Institutes of Health', 'NIH'], 'recruiter', 'Bethesda; many Terp alumni and research collaborations.'),
  E(['Constellation', 'BGE', 'Pepco', 'Exelon'], 'recruiter', 'Maryland utilities/energy employers with many Terp alumni.'),
];

function normCompany(s = '') {
  return normalizeWhitespace(String(s).toLowerCase().replace(/[.,]/g, ' ').replace(/\b(inc|llc|corp|corporation|co|company|ltd|plc|lp|llp|the)\b/g, ' '));
}

export function findUmdEmployer(company = '') {
  const c = ' ' + normCompany(company) + ' ';
  for (const e of UMD_EMPLOYERS) {
    for (const n of e.names) {
      const nn = normCompany(n);
      if (nn.length <= 4) { if (c.trim() === nn || c.includes(' ' + nn + ' ')) return e; }
      else if (c.includes(' ' + nn + ' ') || c.trim().startsWith(nn)) return e;
    }
  }
  return null;
}

const MENTION_RE = /university of maryland(?:,)? college park|\bumd\b(?! duluth)|university of maryland(?!,? (?:baltimore|eastern shore|global campus|medical|school of medicine|center for environmental|upper chesapeake|shore|st\.? joseph|capital region|charles regional))|\bterps?\b|\bterrapins?\b|discovery district|\bcollege park\b(?!,? (?:ga|georgia)\b)/i;

/**
 * Returns a list of {type, label, detail} explaining why a job is tied to UMD.
 * type ∈ umd | spinout | founder | affiliate | recruiter | mentions | near | handshake | alumni
 */
export function detectUmdTies(job) {
  const ties = [];
  const emp = findUmdEmployer(job.company);
  if (emp) {
    const label = { umd: 'UMD job', spinout: 'UMD spinout', founder: 'Founded by a Terp', affiliate: 'UMD research partner', recruiter: 'Terp-heavy employer' }[emp.kind];
    ties.push({ type: emp.kind, label, detail: emp.basis });
  }
  const text = `${job.title || ''}\n${job.description || ''}`;
  const m = text.match(MENTION_RE);
  if (m && emp?.kind !== 'umd') {
    const idx = m.index;
    const start = Math.max(0, text.lastIndexOf('\n', idx) + 1, ...['. ', '! ', '? '].map(p => { const k = text.lastIndexOf(p, idx); return k >= 0 ? k + 2 : 0; }));
    const endCandidates = ['. ', '.\n', '\n'].map(p => text.indexOf(p, idx)).filter(k => k > 0);
    const end = Math.min(idx + 220, endCandidates.length ? Math.min(...endCandidates) + 1 : text.length);
    const snippet = text.slice(start, end).replace(/\s+/g, ' ').trim();
    ties.push({ type: 'mentions', label: 'Mentions UMD', detail: `The posting says: “${snippet}”` });
  }
  const miles = milesFromCampus(job);
  if (miles != null && miles <= 12) ties.push({ type: 'near', label: miles < 3 ? 'On/next to campus' : `${Math.round(miles)} mi from campus`, detail: `About ${miles.toFixed(1)} miles from College Park.` });
  if ((job.sources || []).some(s => s.platform === 'handshake')) ties.push({ type: 'handshake', label: 'On UMD Handshake', detail: 'Also posted to UMD students on Handshake.' });
  return ties;
}

export function alumniSearchUrl(company) {
  return `https://www.linkedin.com/school/university-of-maryland/people/?keywords=${encodeURIComponent(company || '')}`;
}

// ---------------------------------------------------------------------------
// Campus resources (offices & programs).
// helps: role family keys, skill categories, or resume-issue keys (see resume.js).
// ---------------------------------------------------------------------------
export const RESOURCES = [
  { id: 'ucc', name: 'University Career Center & The President’s Promise', type: 'Career office', url: 'https://careers.umd.edu', helps: ['resume', 'interview', 'all'], blurb: 'Free resume reviews, mock interviews, career fairs, and career advising for every major — including recent alumni.' },
  { id: 'handshake', name: 'Handshake (UMD)', type: 'Job platform', url: 'https://umd.joinhandshake.com', helps: ['all'], blurb: 'UMD’s official job & internship board; employers here are specifically recruiting Terps. Also lists Career Center events and fairs.' },
  { id: 'smith-ocs', name: 'Smith School Office of Career Services', type: 'Career office', url: 'https://www.rhsmith.umd.edu', helps: ['finance', 'accounting', 'consulting', 'marketing', 'operations', 'sales'], blurb: 'Business-school career coaching, recruiting events, and employer treks for Smith students.' },
  { id: 'clark-career', name: 'Clark School Engineering Co-op & Career Services', type: 'Career office', url: siteSearch('Engineering Co-op and Career Services'), helps: ['eng_mech', 'eng_elec', 'eng_civil', 'eng_chem', 'eng_systems', 'eng', 'hardware'], blurb: 'Engineering-specific career advising, co-op guidance, and employer connections.' },
  { id: 'writing-center', name: 'UMD Writing Center', type: 'Academic support', url: siteSearch('Writing Center'), helps: ['writing', 'marketing', 'journalism', 'policy'], blurb: 'One-on-one help with cover letters, personal statements, and writing samples.' },
  { id: 'terrapinworks', name: 'Terrapin Works', type: 'Makerspace', url: 'https://terrapinworks.umd.edu', helps: ['eng', 'hardware', 'eng_mech', 'eng_elec', 'design'], blurb: '3D printing, machining, and fabrication facilities — build portfolio projects that show hands-on skill.' },
  { id: 'ugresearch', name: 'Maryland Center for Undergraduate Research', type: 'Research', url: 'https://ugresearch.umd.edu', helps: ['science', 'lab', 'data', 'policy', 'research'], blurb: 'Find faculty research positions, funding, and present at Undergraduate Research Day.' },
  { id: 'fire', name: 'First-Year Innovation & Research Experience (FIRE)', type: 'Research', url: 'https://fire.umd.edu', helps: ['science', 'lab', 'data', 'research'], blurb: 'Research streams that give students authentic research experience (mostly first/second-years; good to mention if you did it).' },
  { id: 'aie', name: 'Academy for Innovation & Entrepreneurship', type: 'Entrepreneurship', url: 'https://innovate.umd.edu', helps: ['product', 'business', 'consulting', 'leadership'], blurb: 'Courses, competitions, and programs in innovation and entrepreneurship.' },
  { id: 'dingman', name: 'Dingman Center for Entrepreneurship', type: 'Entrepreneurship', url: siteSearch('Dingman Center for Entrepreneurship'), helps: ['product', 'finance', 'business'], blurb: 'Smith’s startup hub: pitch competitions, funding, and mentoring for student founders.' },
  { id: 'dogood', name: 'Do Good Institute', type: 'Social impact', url: 'https://dogood.umd.edu', helps: ['nonprofit', 'policy', 'leadership'], blurb: 'Philanthropy and social-impact programs, including the Do Good Challenge.' },
  { id: 'alumni', name: 'Terrapin Alumni Network (Alumni Association)', type: 'Networking', url: 'https://alumni.umd.edu', helps: ['networking', 'all'], blurb: 'Alumni events and networking. Combine with LinkedIn’s UMD alumni tool to find Terps at a target company.' },
  { id: 'linkedin-alumni', name: 'LinkedIn UMD Alumni tool', type: 'Networking', url: 'https://www.linkedin.com/school/university-of-maryland/people/', helps: ['networking', 'all'], blurb: 'Filter UMD alumni by employer, city, and major to request informational interviews.' },
  { id: 'terpware', name: 'TERPware (free/discounted software)', type: 'Tools', url: 'https://terpware.umd.edu', helps: ['programming', 'data', 'eng', 'design'], blurb: 'Check which tools (e.g., MATLAB, Microsoft 365) your UMD account can install for skill building.' },
  { id: 'libraries', name: 'UMD Libraries (workshops & data services)', type: 'Academic support', url: 'https://www.lib.umd.edu', helps: ['data', 'research', 'policy', 'design'], blurb: 'Workshops and consultations on data, GIS, research methods, and digital tools.' },
  { id: 'nso', name: 'National Scholarships Office', type: 'Fellowships', url: siteSearch('National Scholarships Office'), helps: ['policy', 'science', 'research', 'education'], blurb: 'Advising for Fulbright, Truman, Boren, NSF GRFP, and other post-grad fellowships.' },
  { id: 'isss', name: 'International Student & Scholar Services (ISSS)', type: 'International students', url: siteSearch('ISSS OPT'), helps: ['sponsorship'], blurb: 'OPT/STEM OPT guidance for F-1 students — talk to ISSS before accepting an offer.' },
  { id: 'ppao', name: 'Pre-Professional Advising (pre-health & pre-law)', type: 'Advising', url: siteSearch('Pre-Professional Advising Office'), helps: ['health', 'legal'], blurb: 'Advising for gap-year clinical jobs, med/law school timelines, and committee letters.' },
  { id: 'counseling', name: 'Counseling Center', type: 'Wellness', url: 'https://counseling.umd.edu', helps: ['wellness'], blurb: 'The job search is stressful — free, confidential support for students.' },
  { id: 'sorc', name: 'Student Org Resource Center (Stamp)', type: 'Involvement', url: 'https://stamp.umd.edu', helps: ['leadership', 'all'], blurb: 'Find student organizations and leadership roles; home of TerpLink.' },
  { id: 'testudo', name: 'Testudo Schedule of Classes', type: 'Courses', url: 'https://app.testudo.umd.edu/soc/', helps: ['courses'], blurb: 'Search current course offerings to close a skill gap before graduation.' },
];

// ---------------------------------------------------------------------------
// Student organizations & programs. `skills` are canonical names from skills.js.
// url: official site when well known; otherwise a TerpLink search for that name.
// ---------------------------------------------------------------------------
const O = (name, families, skills, blurb, url) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, families, skills, blurb, url: url || tl(name) });
export const ORGS = [
  O('Bitcamp', ['swe', 'data', 'product', 'cyber'], ['Python', 'JavaScript', 'React', 'Git', 'Teamwork'], 'UMD’s large spring hackathon — build a project in a weekend, meet sponsor recruiters, or join the organizing team.', 'https://bit.camp'),
  O('Technica', ['swe', 'data', 'product'], ['Python', 'JavaScript', 'UI/UX Design', 'Teamwork'], 'Large hackathon for underrepresented genders in tech, hosted at UMD each fall; beginner-friendly tracks.', 'https://gotechnica.org'),
  O('Hack4Impact UMD', ['swe', 'product', 'nonprofit'], ['React', 'Node.js', 'Git', 'Agile/Scrum', 'Communication'], 'Build real software for nonprofits on a student engineering team — great resume bullets with real users.', 'https://umd.hack4impact.org'),
  O('App Dev Club', ['swe', 'product'], ['iOS', 'Android', 'React', 'Git'], 'Learn mobile/web development and ship apps with a team.'),
  O('Association for Computing Machinery (ACM)', ['swe', 'data', 'cyber'], ['Python', 'Java', 'C++', 'Git'], 'Tech talks, interview prep, and competitive programming.'),
  O('Association of Women in Computing', ['swe', 'data', 'cyber', 'product'], ['Python', 'Leadership', 'Communication'], 'Community, mentorship, and professional development for women and allies in computing.'),
  O('Cybersecurity Club', ['cyber', 'it'], ['Cybersecurity', 'Linux', 'Penetration Testing', 'Computer Networking', 'Reverse Engineering'], 'CTF practice, workshops, and competitions — directly relevant to SOC and security engineering roles.'),
  O('Machine Learning @ Maryland', ['data', 'swe'], ['Machine Learning', 'Python', 'PyTorch', 'Deep Learning'], 'ML workshops and project teams.'),
  O('XR Club', ['product', 'swe', 'design'], ['C#', 'UI/UX Design', 'Computer Vision'], 'Build virtual/augmented reality projects.'),
  O('Startup Shell', ['swe', 'product', 'consulting'], ['Product Management', 'Leadership', 'Sales'], 'Student-run startup incubator and co-working community.', 'https://startupshell.org'),
  O('Society of Women Engineers (SWE)', ['eng_mech', 'eng_elec', 'eng_civil', 'eng_chem', 'eng_systems', 'swe'], ['Leadership', 'Communication', 'Teamwork'], 'Professional development, company info sessions, and a strong recruiting network.'),
  O('National Society of Black Engineers (NSBE)', ['eng_mech', 'eng_elec', 'eng_civil', 'eng_chem', 'eng_systems', 'swe'], ['Leadership', 'Communication', 'Teamwork'], 'Professional development and national convention recruiting.'),
  O('Society of Hispanic Professional Engineers (SHPE)', ['eng_mech', 'eng_elec', 'eng_civil', 'eng_chem', 'eng_systems', 'swe'], ['Leadership', 'Communication', 'Teamwork'], 'Professional development and national conference career fair.'),
  O('IEEE at UMD', ['eng_elec', 'swe'], ['Circuit Design', 'Embedded Systems', 'C'], 'Electrical/computer engineering projects, workshops, and industry talks.'),
  O('ASME at UMD', ['eng_mech'], ['CAD (SolidWorks)', 'Manufacturing', 'FEA/Simulation'], 'Mechanical engineering community, design projects, and industry connections.'),
  O('AIAA at UMD', ['eng_mech', 'eng_systems'], ['Aerospace', 'CAD (SolidWorks)', 'MATLAB'], 'Aerospace projects, competitions, and industry talks.'),
  O('Terps Racing', ['eng_mech', 'eng_elec'], ['CAD (SolidWorks)', 'Manufacturing', 'FEA/Simulation', 'Embedded Systems'], 'Design, build, and race vehicles in collegiate competitions — the classic hands-on engineering bullet.'),
  O('Engineers Without Borders', ['eng_civil', 'environment', 'nonprofit'], ['Structural/Civil', 'Environmental Engineering', 'Project Management'], 'Design and implement community engineering projects.'),
  O('Robotics @ Maryland', ['eng_elec', 'eng_mech', 'swe'], ['Robotics', 'Embedded Systems', 'C++', 'Controls'], 'Build robots for competitions.'),
  O('Biomedical Engineering Society (BMES)', ['eng_chem', 'health', 'science'], ['Research', 'Lab Safety', 'MATLAB'], 'Bioengineering community and industry connections.'),
  O('American Institute of Chemical Engineers (AIChE)', ['eng_chem'], ['Chemical Process', 'Teamwork'], 'ChemE projects, Chem-E-Car, and professional development.'),
  O('American Society of Civil Engineers (ASCE)', ['eng_civil'], ['Structural/Civil', 'AutoCAD', 'Project Management'], 'Concrete canoe, steel bridge, and civil engineering networking.'),
  O('QUEST Honors Fellows Program', ['consulting', 'operations', 'product', 'swe'], ['Consulting', 'Business Analysis', 'Teamwork', 'Project Management'], 'Cross-disciplinary business/engineering/CS program with real client consulting projects.', 'https://quest.umd.edu'),
  O('Gemstone Honors Program', ['science', 'data', 'policy'], ['Research Methods', 'Teamwork', 'Technical Writing'], 'Multi-year team research program culminating in a thesis — a strong research bullet.', 'https://gemstone.umd.edu'),
  O('ACES Honors Program (Advanced Cybersecurity Experience for Students)', ['cyber'], ['Cybersecurity', 'Computer Networking', 'Risk & Compliance'], 'Honors cybersecurity program with industry/government partners.', 'https://aces.umd.edu'),
  O('Lemma Senbet Fund', ['finance'], ['Investment Research', 'Financial Modeling', 'Excel'], 'Student-managed investment fund at Smith — equity research and stock pitches.'),
  O('Mayer Fund', ['finance'], ['Investment Research', 'Financial Modeling', 'Bloomberg/FactSet'], 'Student-managed investment fund at Smith.'),
  O('Beta Alpha Psi', ['accounting', 'finance'], ['Accounting', 'Communication', 'Leadership'], 'Accounting/finance honor organization with heavy Big 4 recruiting engagement.'),
  O('Financial Management Association', ['finance'], ['Financial Analysis', 'Financial Modeling'], 'Finance community: speakers, technical prep, and networking.'),
  O('180 Degrees Consulting', ['consulting', 'nonprofit'], ['Consulting', 'Business Analysis', 'Microsoft Office'], 'Pro-bono consulting for nonprofits and social enterprises.'),
  O('American Marketing Association', ['marketing', 'sales'], ['Digital Marketing', 'Market Research', 'Brand Strategy'], 'Marketing case competitions, agency visits, and networking.'),
  O('The Diamondback', ['journalism', 'marketing'], ['Journalism', 'Copywriting & Editing', 'Social Media'], 'UMD’s independent student newspaper — published clips are essential for reporting jobs.', 'https://dbknews.com'),
  O('WMUC Radio', ['journalism', 'arts', 'marketing'], ['Video & Audio Production', 'Social Media'], 'Student-run radio — audio production and on-air experience.'),
  O('Capital News Service', ['journalism'], ['Journalism', 'Video & Audio Production'], 'Merrill College’s student-powered news service covering Maryland and Washington.', 'https://cnsmaryland.org'),
  O('Student Government Association', ['policy', 'nonprofit'], ['Leadership', 'Policy Analysis', 'Communication'], 'Campus policy, budgeting, and advocacy — leadership experience.', 'https://www.umdsga.com'),
  O('Model United Nations', ['policy'], ['Policy Analysis', 'Communication', 'Research Methods'], 'Debate, diplomacy, and research — great for policy and international affairs.'),
  O('Mock Trial', ['legal', 'policy'], ['Legal Research', 'Communication'], 'Competitive trial advocacy — a staple for pre-law and paralegal applicants.'),
  O('Alpha Epsilon Delta (pre-health)', ['health', 'science'], ['Patient Care', 'Research'], 'Pre-health honor society with clinical volunteering and med-school prep.'),
  O('Public Health Student Association', ['health'], ['Public Health', 'Community Outreach'], 'Public health speakers, volunteering, and networking.'),
  O('UX Design Club', ['product', 'design'], ['UI/UX Design', 'Figma', 'UX Research'], 'Design critiques, portfolio reviews, and UX case-study practice.'),
  O('Data Science Club', ['data'], ['Python', 'pandas/NumPy', 'Machine Learning', 'Data Visualization'], 'Hands-on data projects and workshops.'),
  O('Quantum Computing Club', ['eng_elec', 'swe', 'science'], ['Quantum', 'Python'], 'Explore quantum computing — relevant to the College Park quantum ecosystem.'),
  O('Game Development Club', ['swe', 'product', 'arts'], ['C#', 'C++', 'Teamwork'], 'Build games on a team — portfolio projects for software and design roles.'),
  O('Terps for Sustainability', ['environment', 'policy'], ['Community Outreach', 'Policy Analysis'], 'Campus sustainability projects and advocacy.'),
  O('Leadership & Community Service-Learning programs', ['nonprofit', 'education', 'policy'], ['Leadership', 'Community Outreach'], 'Service and leadership programs (e.g., alternative breaks, leadership retreats).', siteSearch('Leadership & Community Service-Learning')),
];

// Skill category -> generic UMD ways to build it (used when no specific org matches).
export const SKILL_BUILDERS = {
  programming: ['Join a Bitcamp or Technica hackathon team', 'Take or audit an upper-level CMSC/ENEE course with a project component (check Testudo)', 'Contribute to Hack4Impact or App Dev Club projects'],
  web: ['Ship a web app with Hack4Impact or App Dev Club', 'Build a hackathon project at Bitcamp/Technica and deploy it'],
  data: ['Do a data project with Data Science Club or Machine Learning @ Maryland', 'Use UMD Libraries data-services workshops', 'Join a faculty research lab via the Maryland Center for Undergraduate Research'],
  cloud: ['Earn AWS Cloud Practitioner/Associate with a deployed side project', 'Run a homelab project and document it on GitHub'],
  security: ['Practice CTFs with the Cybersecurity Club', 'Earn CompTIA Security+ (required for many DoD contractor roles)'],
  eng: ['Join Terps Racing, AIAA, ASME, or Robotics @ Maryland', 'Fabricate a project at Terrapin Works'],
  hardware: ['Build an embedded/PCB project at Terrapin Works', 'Join IEEE or Robotics @ Maryland'],
  lab: ['Find a lab position through the Maryland Center for Undergraduate Research', 'Present at Undergraduate Research Day'],
  finance: ['Pitch stocks with the Lemma Senbet Fund or Mayer Fund', 'Enter a Smith case competition'],
  business: ['Do a pro-bono client project with 180 Degrees Consulting or QUEST', 'Take a leadership role in a student org and quantify the result'],
  marketing: ['Run social media/campaigns for a club and track metrics', 'Join the American Marketing Association chapter'],
  design: ['Build a portfolio case study with UX Design Club', 'Design for a Hack4Impact nonprofit project'],
  policy: ['Do the Federal Semester or a DC internship', 'Write a policy memo through Model UN or SGA work'],
  health: ['Get clinical hours (EMT, scribe, hospital volunteering) — see Pre-Professional Advising', 'Join a public-health research project'],
  education: ['Tutor or mentor through a campus or community program'],
  soft: ['Take on a leadership role in a club', 'Practice with a University Career Center mock interview'],
  language: ['Keep language skills current through department conversation hours and courses'],
  cert: ['Study for the certification and list “expected [month year]” on your resume'],
};
