// Plant Sciences, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the department's graduation plans
// (Google Sheets, "Sample Graduation Plan" tabs), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// Where a plan and the catalog disagree, the catalog wins, and the option's note says what changed:
//   Turf and Golf Course Management: the plan leaves out PLSC201 + PLSC206 and INAG215 or INAG204; each takes a
//     free elective's place, so 121 becomes 122.
//   Urban Forestry: the plan puts an elective "substituted for PLSC472"; the catalog requires PLSC472, so it's kept
//     (as a one-course group: it isn't in Testudo or PlanetTerp).
// PLSC398 (Seminar) is 1 credit and PLSC202 4, as in the catalog and the plans.
// Some plan courses aren't in the catalog's list for the specialization (PLSC460 in all three; PLSC400 and PLSC410 in
// Turf; ENST406 in Urban Forestry). They stay in the sample as the department's picks for free electives.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/agriculture-natural-resources/plant-sciences-landscape-architecture/plant-sciences-major/';
const sheet = id => `https://docs.google.com/spreadsheets/d/${id}/edit?usp=sharing`;
const INTRO = 'PLSC110+PLSC111|PLSC112+PLSC113';

// Plant Biology plan: 15 + 17 + 16 + 14 + 16 + 13 + 13 + 16 = 120 credits.
const BIOLOGY = [
  { label: 'Year 1 Fall', items: ['MATH113|MATH115', '~3', '@FSOC', '@DSHU+SCIS', '@DSHS+DVUP'] },
  { label: 'Year 1 Spring', items: ['ENGL101', 'CHEM131+CHEM132', INTRO, '~3', '@DSHU+SCIS'] },
  { label: 'Year 2 Fall', items: ['ENST200', 'PLSC201+PLSC206', 'PHYS121', 'CHEM231+CHEM232'] },
  { label: 'Year 2 Spring', items: ['BSCI337', 'CHEM241+CHEM242', 'MATH120|MATH140', '@FSAR'] },
  { label: 'Year 3 Fall', items: ['PLSC420', 'PLSC203', '~3', '@DSHS', '@DVCC'] },
  { label: 'Year 3 Spring', items: ['ENGL393', 'PLSC399:3', 'PLSC271', 'PLSC400|BSCI442'] },
  { label: 'Year 4 Fall', items: ['PLSC398:1', '#plsc-bio-plant', '~3', '@DSSP', '@any'] },
  { label: 'Year 4 Spring', items: ['PLSC460', 'PLSC202:4', '#plsc-bio-science', '~3', '~3'] },
];

// Turf and Golf Course Management plan: 16 + 15 + 16 + 14 + 17 + 16 + 13 + 15 = 122 credits.
const TURF = [
  { label: 'Year 1 Fall', items: ['COMM107', 'MATH113|MATH115', 'LARC160', INTRO, '@DSHS+DVUP'] },
  { label: 'Year 1 Spring', items: ['ENGL101', 'BSCI160', 'BSCI170', '~3', '@DSHU+SCIS'] },
  { label: 'Year 2 Fall', items: ['CHEM131+CHEM132', 'INAG235', 'PLSC205', 'ENST200', 'BSCI180'] },
  { label: 'Year 2 Spring', items: ['PHYS121', 'AGST275', 'PLSC201+PLSC206', '@FSAR'] },
  { label: 'Year 3 Fall', items: ['BSCI337', 'PLSC420', 'PLSC453', '@DSHU+SCIS', '@DSHS'] },
  { label: 'Year 3 Spring', items: ['ENGL393', 'PLSC400', 'PLSC401', '@DVCC', '@any'] },
  { label: 'Year 4 Fall', items: ['PLSC389', 'PLSC398:1', '@any', 'INAG204', '~3'] },
  { label: 'Year 4 Spring', items: ['PLSC460', 'PLSC402', 'PLSC410', '~3', '~3'] },
];

// Urban Forestry plan: 15 + 14 + 15 + 17 + 16 + 15 + 13 + 16 = 121 credits.
const FORESTRY = [
  { label: 'Year 1 Fall', items: ['MATH113|MATH115', 'LARC160', 'PLSC171', '@FSOC', '@DSHU+SCIS'] },
  { label: 'Year 1 Spring', items: ['ENGL101', 'CHEM131+CHEM132', INTRO, '@DSHS+DVUP'] },
  { label: 'Year 2 Fall', items: ['AREC240', 'PLSC201+PLSC206', 'PLSC253', 'ENST200'] },
  { label: 'Year 2 Spring', items: ['BMGT220', 'BSCI337', 'CHEM231+CHEM232', 'PLSC254', '@DSHU+SCIS'] },
  { label: 'Year 3 Fall', items: ['ENST411', 'PLSC420', '~3', 'BIOM301', '@DVCC'] },
  { label: 'Year 3 Spring', items: ['ENGL393', 'PLSC272|INAG272', 'PLSC361|PLSC251', '~3', '@any'] },
  { label: 'Year 4 Fall', items: ['PLSC389', 'PLSC398:1', '~3', '#plsc-forestry-472:3', '@any'] },
  { label: 'Year 4 Spring', items: ['PLSC400', 'ENST406', 'PLSC471', 'PLSC460', '~3'] },
];

export default {
  id: 'plant-science',
  name: 'Plant Sciences',
  degree: 'B.S.',
  college: 'AGNR',
  subjects: ['PLSC'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Plant Sciences Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'PLSC Plant Biology graduation plan (department Google Sheet)', url: sheet('1kRWM_ohMFEPPla_FJae8UfPt5skG3IAERyeXQFmqqVo') },
    { title: 'PLSC Turf and Golf Course Management graduation plan (department Google Sheet)', url: sheet('1uoI0-2krEtcAOGNAvkeepjIAOO8z1jSC_BrnfZgSSC4') },
    { title: 'PLSC Urban Forestry graduation plan (department Google Sheet)', url: sheet('1uKtZvCur5hgam7RAyQIRl64V2aMFUmOeQU9ffcZqiXk') },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['PLSC430', 'PLSC456', 'PLSC472'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'biology', name: 'Plant Biology', default: true, note: 'The department’s plan.' },
    { id: 'turf', name: 'Turf and Golf Course Management', sample: TURF, sampleCredits: 122, note: 'The department’s plan, with PLSC201 + PLSC206 and INAG204 (or INAG215) in place of two electives, since the catalog requires them.' },
    { id: 'forestry', name: 'Urban Forestry', sample: FORESTRY, sampleCredits: 121, note: 'The department’s plan. It substitutes an elective for the PLSC472 capstone; TerpLaunch keeps PLSC472, which the catalog requires, so ask your advisor whether the substitution applies to you.' },
  ],

  groups: [
    {
      id: 'plsc-core', title: 'Requirements for every specialization', kind: 'all',
      items: ['CHEM131+CHEM132', 'ENGL101', 'ENGL393', 'ENST200', 'MATH113|MATH115', INTRO, 'PLSC398'],
      note: 'C- or better in each, except ENGL101 and ENGL393.',
    },

    // Plant Biology
    {
      id: 'plsc-bio-req', title: 'Plant Biology: required courses', kind: 'all', option: 'biology', minGrade: 'C-',
      items: ['BSCI337', 'BSCI442|PLSC400', 'CHEM231+CHEM232', 'CHEM241+CHEM242', 'MATH140|MATH120', 'PHYS121', 'PLSC201', 'PLSC206', 'PLSC202', 'PLSC203', 'PLSC271', 'PLSC399', 'PLSC420'],
      note: 'PLSC399 (Special Problems) is 1-3 credits; the plan takes 3.',
    },
    { id: 'plsc-bio-plant', title: 'Plant Biology: one Advanced Plant Science elective', kind: 'pick', count: 1, credits: 3, option: 'biology', minGrade: 'C-', from: ['PLSC403', 'PLSC430', 'PLSC432', 'PLSC433', 'PLSC452', 'PLSC456', 'PLSC474'] },
    { id: 'plsc-bio-science', title: 'Plant Biology: one Advanced Science elective', kind: 'pick', count: 1, credits: 3, option: 'biology', minGrade: 'C-', from: ['BCHM261|BSCI461', 'ENST411', 'ENST417', 'ENST421', 'PHYS122'] },

    // Turf and Golf Course Management
    {
      id: 'plsc-turf-req', title: 'Turf and Golf Course Management: required courses', kind: 'all', option: 'turf', minGrade: 'C-',
      items: ['AGST275', 'BSCI170', 'BSCI160', 'BSCI180|BSCI161+BSCI171', 'BSCI337', 'COMM107', 'PHYS121', 'INAG215|INAG204', 'INAG235', 'PLSC201+PLSC206', 'PLSC205', 'PLSC389', 'PLSC401', 'PLSC402', 'PLSC420', 'PLSC453'],
    },

    // Urban Forestry
    {
      id: 'plsc-forestry-req', title: 'Urban Forestry: required courses', kind: 'all', option: 'forestry', minGrade: 'C-',
      items: ['AREC240', 'BMGT220', 'BSCI337|BSCI497', 'CHEM105|CHEM231+CHEM232', 'ENST411', 'LARC160', 'PLSC171', 'PLSC201', 'PLSC206', 'PLSC253', 'PLSC254', 'PLSC272|INAG272', 'PLSC361|PLSC251', 'PLSC389', 'PLSC400', 'PLSC420', 'PLSC471'],
      note: 'The department’s plan lists PLSC272 as INAG272 and PLSC361 as PLSC251 (their new numbers). For students planning graduate study in forestry, the catalog suggests BIOM301, MATH120, more chemistry and two semesters of physics.',
    },
    { id: 'plsc-forestry-472', title: 'PLSC472 (Capstone: Urban Forest Project Management, 3 credits; required)', kind: 'all', option: 'forestry', minGrade: 'C-', items: ['PLSC472'] },
  ],

  benchmarks: [
    { by: 30, items: ['ENGL101', 'MATH113|MATH115', INTRO], note: 'Benchmark 1, by the end of two semesters (TerpLaunch counts that as 30 credits).' },
    { by: 60, option: 'biology', items: ['CHEM131+CHEM132', 'ENST200', 'PHYS121', 'CHEM231+CHEM232'], minGrade: 'C-', note: 'Benchmark 2, by the end of four semesters (60 credits).' },
    { by: 60, option: 'turf', items: ['CHEM131+CHEM132', 'ENST200', 'PLSC205'], minGrade: 'C-', note: 'Benchmark 2, by the end of four semesters (60 credits).' },
    { by: 60, option: 'forestry', items: ['CHEM231+CHEM232', 'ENST200'], minGrade: 'C-', note: 'Benchmark 2, by the end of four semesters (60 credits).' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
  ],

  sample: BIOLOGY,
};
