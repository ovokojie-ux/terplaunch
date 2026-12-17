// Social Data Science, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the program's checklist and
// sample plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// One plan for every track: its "Benchmark 2", "Track 1", "Track 1 or 2" and "Track 2" slots take each track's own
// courses here, in the catalog's order. A track with two Benchmark II courses takes the second in place of a Year 2
// Fall elective (Benchmark II is due within three semesters), and Public Health's seventh course takes a Year 3
// Spring elective. The plan's SDSI414 is INST414, taught under both numbers. The core elective list and the
// Economics Track II list are on the program's website, not in the catalog.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/behavioral-social-sciences/social-data-science-major/';

// Each track: name, math course, Benchmark II courses, then Track I and Track II slots in order ('#group' for a pick).
const TRACKS = {
  aaas: { name: 'African American Studies', math: 'MATH115', b2: ['AAAS101'], rest: ['AAAS210', '#sds-aaas-methods', '#sds-aaas-t2', '#sds-aaas-t2', '#sds-aaas-t2'] },
  'anth-health': { name: 'Anthropology: Health', math: 'MATH115', b2: ['ANTH210'], rest: ['INST314', 'ANTH310', '#sds-anth-health-t2', '#sds-anth-health-t2', '#sds-anth-health-t2'] },
  'anth-heritage': { name: 'Anthropology: Heritage', math: 'MATH115', b2: ['ANTH240', 'INST314'], rest: ['ANTH340', '#sds-anth-heritage-t2', '#sds-anth-heritage-t2', '#sds-anth-heritage-t2'] },
  'anth-environment': { name: 'Anthropology: Environment', math: 'MATH115', b2: ['ANTH222', 'INST314'], rest: ['ANTH322', '#sds-anth-environment-t2', '#sds-anth-environment-t2', '#sds-anth-environment-t2'] },
  ccjs: { name: 'Criminology', math: '#sds-math', b2: ['CCJS100'], rest: ['CCJS105', 'CCJS200', 'CCJS300', '#sds-ccjs-t2', '#sds-ccjs-t2'] },
  econ: { name: 'Economics', math: 'MATH120', b2: ['ECON200'], rest: ['ECON201', 'ECON230', '#sds-econ-inter:4', '#sds-econ-t2', '#sds-econ-t2'] },
  geog: { name: 'Geographical Sciences', math: 'MATH120', b2: ['GEOG202'], rest: ['GEOG306', 'GEOG373', '#sds-geog-t2', '#sds-geog-t2', '#sds-geog-t2'] },
  gvpt: { name: 'Government and Politics', math: 'MATH115', b2: ['GVPT170'], rest: ['GVPT200', 'GVPT201', 'GVPT320', '#sds-gvpt-t2', '#sds-gvpt-t2'] },
  psyc: { name: 'Psychology', math: 'MATH120', b2: ['PSYC100'], rest: ['PSYC200', 'PSYC300', '#sds-psyc-t2', '#sds-psyc-t2', '#sds-psyc-t2'] },
  sph: { name: 'Public Health', math: 'MATH120', b2: ['SPHL100'], rest: ['EPIB301', 'EPIB315', 'HLTH200', '#sds-sph-t2', '#sds-sph-t2', '#sds-sph-t2'] },
  socy: { name: 'Sociology', math: 'MATH115', b2: ['SOCY100'], rest: ['SOCY201', 'SOCY202', '#sds-socy-t2', '#sds-socy-t2', '#sds-socy-t2'] },
};

// The program's plan (its own credit counts: 120, plus a credit for each 4-credit track course).
function plan(id) {
  const t = TRACKS[id];
  const r = [...t.rest];
  const y2fElective = t.b2[1] || '~3';
  if (t.b2[1]) r.push('~3');
  const [t1, t1b, t12, t2, t2b, extra] = r;
  return [
    { label: 'Year 1 Fall', items: ['ENGL101', 'STAT100', 'SDSB123', '@DSHS+SCIS', '@FSOC', '~3'] },
    { label: 'Year 1 Spring', items: [t.math, 'SDSB233', '@DVUP', '@DSSP', '@DSHS+SCIS'] },
    { label: 'Year 2 Fall', items: ['INST327', t.b2[0], '@DSNL:4', '@DSHU', y2fElective] },
    { label: 'Year 2 Spring', items: ['SDSB326', t1, 'INST366', '@DSNS', '~3'] },
    { label: 'Year 3 Fall', items: [t1b, 'INST414', 'INST462', '@DSHU', '~3'] },
    { label: 'Year 3 Spring', items: ['#sds-elective', 'SDSB340', '@FSPW', '~3', extra || '~3'] },
    { label: 'Year 4 Fall', items: [t12, t2, '@DVUP|DVCC', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['#sds-capstone', t2b, '~3:upper', '~3:upper', '~1'] },
  ];
}

const opt = id => Object.entries(TRACKS).filter(([, t]) => t.math === id).map(([k]) => k);
const track = (id, groups) => groups.map(g => ({ ...g, id: `sds-${id}-${g.id}`, option: id, minGrade: 'C-' }));

export default {
  id: 'social-data-science',
  name: 'Social Data Science',
  degree: 'B.S.',
  college: 'BSOS',
  subjects: ['SDSB', 'SDSI'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Social Data Science Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Social Data Science checklist and sample plan (Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1fvXHmAo3CchzwNBukmp6c1eQolC4QckoqclTGZWQagg/edit' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['AAAS395', 'AAAS443'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: Object.entries(TRACKS).map(([id, t], i) => ({
    id, name: `${t.name} track`, ...(i === 0 ? { default: true } : { sample: plan(id) }),
    ...({ 'anth-environment': { sampleCredits: 121 }, econ: { sampleCredits: 121 }, psyc: { sampleCredits: 121 }, socy: { sampleCredits: 122 } })[id],
  })),

  groups: [
    { id: 'sds-benchmark1', title: 'Benchmark I core courses', kind: 'all', minGrade: 'C-', items: ['SDSB123', 'SDSB233', 'STAT100'] },
    { id: 'sds-math-115', title: 'Math: MATH115', kind: 'all', minGrade: 'C-', option: opt('MATH115'), items: ['MATH115'], note: 'Part of Benchmark I.' },
    { id: 'sds-math-120', title: 'Math: MATH120', kind: 'all', minGrade: 'C-', option: opt('MATH120'), items: ['MATH120'], note: 'Part of Benchmark I.' },
    { id: 'sds-math', title: 'Math: MATH115 or MATH120', kind: 'pick', count: 1, minGrade: 'C-', option: 'ccjs', from: ['MATH115', 'MATH120'], note: 'Part of Benchmark I. The catalog doesn’t say which one the Criminology track takes; ask an advisor.' },
    { id: 'sds-core', title: 'Additional core courses', kind: 'all', minGrade: 'C-', items: ['SDSB326', 'INST327', 'INST366', 'INST414|SDSI414', 'INST462', 'SDSB340'] },
    { id: 'sds-elective', title: 'Core elective', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: 'the program’s approved list of electives' },
    { id: 'sds-capstone', title: 'Capstone', kind: 'pick', count: 1, minGrade: 'C-', from: ['SDSI492', 'SDSI496'] },
    // Tracks
    ...track('aaas', [
      { id: 'core', title: 'African American Studies track: AAAS101 and AAAS210', kind: 'all', items: ['AAAS101', 'AAAS210'] },
      { id: 'methods', title: 'African American Studies track: AAAS395 or INST314', kind: 'pick', count: 1, from: ['AAAS395', 'INST314'] },
      { id: 't2', title: 'African American Studies track: 9 credits (Track II)', kind: 'pick', count: 3, credits: 9, from: ['AAAS301', 'AAAS310', 'AAAS320', 'AAAS398*', 'AAAS400', 'AAAS402', 'AAAS411', 'AAAS441', 'AAAS443', 'AAAS498*', 'AAAS499*'] },
    ]),
    ...track('anth-health', [
      { id: 'core', title: 'Anthropology-Health track: ANTH210, INST314 and ANTH310', kind: 'all', items: ['ANTH210', 'INST314', 'ANTH310'] },
      { id: 't2', title: 'Anthropology-Health track: 9 credits (Track II)', kind: 'pick', count: 3, credits: 9, from: ['ANTH411', 'ANTH412', 'ANTH413', 'ANTH415', 'ANTH416'] },
    ]),
    ...track('anth-heritage', [
      { id: 'core', title: 'Anthropology-Heritage track: ANTH240, INST314 and ANTH340', kind: 'all', items: ['ANTH240', 'INST314', 'ANTH340'] },
      { id: 't2', title: 'Anthropology-Heritage track: 9 credits (Track II)', kind: 'pick', count: 3, credits: 9, from: ['ANTH341', 'ANTH440', 'ANTH441', 'ANTH447', 'ANTH448*', 'ANTH451', 'ANTH464', 'ANTH496'] },
    ]),
    ...track('anth-environment', [
      { id: 'core', title: 'Anthropology-Environment track: ANTH222, INST314 and ANTH322', kind: 'all', items: ['ANTH222', 'INST314', 'ANTH322'] },
      { id: 't2', title: 'Anthropology-Environment track: 9 credits (Track II)', kind: 'pick', count: 3, credits: 9, from: ['ANTH450', 'ANTH454', 'ANTH467'] },
    ]),
    ...track('ccjs', [
      { id: 'core', title: 'Criminology track: CCJS100, CCJS105, CCJS200 and CCJS300', kind: 'all', items: ['CCJS100', 'CCJS105', 'CCJS200', 'CCJS300'] },
      { id: 't2', title: 'Criminology track: 6 credits (Track II)', kind: 'pick', count: 2, credits: 6, from: ['CCJS320', 'CCJS340', 'CCJS342', 'CCJS345', 'CCJS346', 'CCJS352', 'CCJS360', 'CCJS405', 'CCJS418*', 'CCJS444', 'CCJS450', 'CCJS451', 'CCJS454'] },
    ]),
    ...track('econ', [
      { id: 'core', title: 'Economics track: ECON200, ECON201 and ECON230', kind: 'all', items: ['ECON200', 'ECON201', 'ECON230'] },
      { id: 'inter', title: 'Economics track: ECON305 or ECON306', kind: 'pick', count: 1, from: ['ECON305', 'ECON306'] },
      { id: 't2', title: 'Economics track: 6 credits of 300-400 level ECON (Track II)', kind: 'pick', count: 2, credits: 6, from: ['ECON3xx', 'ECON4xx'], note: 'From the program’s approved list. The course you took for ECON305 or ECON306 can’t count again here.' },
    ]),
    ...track('geog', [
      { id: 'core', title: 'Geographical Sciences track: GEOG202, GEOG306 and GEOG373', kind: 'all', items: ['GEOG202', 'GEOG306', 'GEOG373'] },
      {
        id: 't2', title: 'Geographical Sciences track: 9 credits, 6 of them 400-level (Track II)', kind: 'pick', count: 3, credits: 9,
        from: ['GEOG276', 'GEOG330', 'GEOG331', 'GEOG333', 'GEOG377', 'GEOG415', 'GEOG416', 'GEOG422', 'GEOG431', 'GEOG432', 'GEOG470', 'GEOG473', 'GEOG475'],
        limits: [{ from: ['GEOG276', 'GEOG330', 'GEOG331', 'GEOG333', 'GEOG377'], max: 1 }],
      },
    ]),
    ...track('gvpt', [
      { id: 'core', title: 'Government and Politics track: GVPT170, GVPT200, GVPT201 and GVPT320', kind: 'all', items: ['GVPT170', 'GVPT200', 'GVPT201', 'GVPT320'] },
      { id: 't2', title: 'Government and Politics track: 6 credits of 300-400 level GVPT (Track II)', kind: 'pick', count: 2, credits: 6, from: ['GVPT3xx', 'GVPT4xx'] },
    ]),
    ...track('psyc', [
      { id: 'core', title: 'Psychology track: PSYC100, PSYC200 and PSYC300', kind: 'all', items: ['PSYC100', 'PSYC200', 'PSYC300'] },
      { id: 't2', title: 'Psychology track: 9 credits of 300-400 level PSYC (Track II)', kind: 'pick', count: 3, credits: 9, from: ['PSYC3xx', 'PSYC4xx'], note: 'PSYC300 can’t count again here.' },
    ]),
    ...track('sph', [
      { id: 'core', title: 'Public Health track: SPHL100, EPIB301, EPIB315 and HLTH200', kind: 'all', items: ['SPHL100', 'EPIB301', 'EPIB315', 'HLTH200'] },
      {
        id: 't2', title: 'Public Health track: 9 credits (Track II)', kind: 'pick', count: 3, credits: 9,
        from: ['EPIB330', 'EPIB463', 'FMSC310', 'FMSC332', 'FMSC460', 'HLSA300', 'HLSA465', 'HLSA484', 'HLTH377', 'HLTH424', 'HLTH431', 'HLTH434', 'HLTH460', 'KNES401', 'PHSC412'],
      },
    ]),
    ...track('socy', [
      { id: 'core', title: 'Sociology track: SOCY100, SOCY201 and SOCY202', kind: 'all', items: ['SOCY100', 'SOCY201', 'SOCY202'] },
      { id: 't2', title: 'Sociology track: 9 credits of 300-400 level SOCY (Track II)', kind: 'pick', count: 3, credits: 9, from: ['SOCY3xx', 'SOCY4xx'] },
    ]),
  ],

  benchmarks: [
    { by: 30, items: ['SDSB123', 'SDSB233', 'STAT100'], minGrade: 'C-', note: 'Benchmark I: C- or higher within your first two semesters in the program, with your track’s math course.' },
    ...Object.entries(TRACKS).map(([id, t]) => ({ by: 45, option: id, items: t.b2, note: 'Benchmark II: within your first three semesters in the program.' })),
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Missing a benchmark can mean probation or dismissal from the major. You can’t double-major in Social Data Science and the BSOS major that matches your track (Public Health track students may double-major in any School of Public Health major).' },
  ],

  sample: plan('aaas'),
};
