// Geology, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog, the Department of Geological, Environmental,
// and Planetary Sciences' sample curricula (as of fall 2023) and the college's benchmark page, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// Three tracks. The department's sample curricula give credit ranges and leave room ("GenEd as needed",
// "Elective"); with 3-credit choices they come to less than 120, so free electives fill each plan to 120, and the
// tags on the Gen Ed slots show one way to place them. Professional: the sample lists GEOL341 in both Year 2
// semesters; it's in fall here, when it's offered. Geophysics: the sample predates the catalog (it has PHYS165 and
// PHYS274, and no GEOL446), so that track's plan is TerpLaunch's layout of the catalog's courses on the sample's
// pattern, and its option note says so.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/computer-mathematical-natural-sciences/geology/geology-major/';
const DEPT = 'https://www.geol.umd.edu/undergraduate/';
const CHEM = ['CHEM131|CHEM135', 'CHEM132|CHEM136'];
const PHYS = 'PHYS161+PHYS261|PHYS171+PHYS261';
const GEOL_UPPER = ['GEOL3xx', 'GEOL4xx'];
// The electives are 3-4 credit courses, so the 1-credit colloquium doesn't count.
const PRO_REQUIRED = ['GEOL488', 'GEOL322', 'GEOL341', 'GEOL342', 'GEOL423', 'GEOL443', 'GEOL393', 'GEOL394', 'GEOL490'];
const EAES_REQUIRED = ['GEOL488', 'GEOL322', 'GEOL340', 'GEOL341', 'GEOL342'];

// Professional (15 + 15 + 16 + 15 + 15 + 13 + 6 + 12 + 13 = 120 credits).
const PROFESSIONAL = [
  { label: 'Year 1 Fall', items: ['GEOL100|GEOL120', 'GEOL110', 'CHEM131+CHEM132|CHEM135+CHEM136', 'MATH140', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['GEOL102', 'GEOL322', 'MATH141', 'ENGL101'] },
  { label: 'Year 2 Fall', items: ['GEOL341', 'PHYS161', 'GEOL423', 'GEOL342', 'PHYS261'] },
  { label: 'Year 2 Spring', items: ['#geol-pro-surface', '@DSHS+SCIS', '@DSHU+DVUP|DVCC', '~3', '~3'] },
  { label: 'Year 3 Fall', items: ['@FSPW', '#geol-pro-quant', '#geol-pro-geophysics', '@DSHS+DVUP', '~3'] },
  { label: 'Year 3 Spring', items: ['GEOL443', '#geol-pro-geochem', '@DSHU+SCIS', '@DSSP'] },
  { label: 'Summer after Year 3', items: ['#geol-field-camp:6'] },
  { label: 'Year 4 Fall', items: ['GEOL393', '#geol-pro-geobio', '@any', '~3'] },
  { label: 'Year 4 Spring', items: ['GEOL394', '#geol-pro-elective', '~3', '~4'] },
];

// Earth and Environmental Sciences (15 + 14 + 16 + 16 + 13 + 16 + 15 + 15 = 120 credits). GEOL386 is the
// experiential learning course (an internship for credit; the sample also allows GEOL499 in the summer).
const EAES = [
  { label: 'Year 1 Fall', items: ['GEOL100|GEOL120', 'GEOL110', 'CHEM131+CHEM132|CHEM135+CHEM136', 'MATH140', 'ENGL101'] },
  { label: 'Year 1 Spring', items: ['#geol-eaes-intro', 'GEOL102', 'MATH141', '@FSOC'] },
  { label: 'Year 2 Fall', items: ['GEOL341', 'PHYS161', '#geol-eaes-support', '@DSHS+SCIS', '@DSHU+DVUP|DVCC'] },
  { label: 'Year 2 Spring', items: ['GEOL322', 'GEOL340', 'PHYS261', '@DSHS+DVUP', '~4'] },
  { label: 'Year 3 Fall', items: ['GEOL342', '#geol-eaes-analytic', '#geol-eaes-environment', '@DSHU+SCIS'] },
  { label: 'Year 3 Spring', items: ['GEOL443', '#geol-eaes-geophysics', '@FSPW', '@DSSP', '~3'] },
  { label: 'Year 4 Fall', items: ['GEOL386', '#geol-eaes-geobio', '#geol-eaes-elective', '#geol-eaes-elective', '~3'] },
  { label: 'Year 4 Spring', items: ['@DSSP', '@any', '~3', '~3', '~3'] },
];

// Geophysics, TerpLaunch's layout (14 + 16 + 16 + 14 + 14 + 16 + 15 + 15 = 120 credits).
const GEOPHYSICS = [
  { label: 'Year 1 Fall', items: ['GEOL100|GEOL120', 'GEOL110', 'MATH140', '@FSOC', '@DSHS+SCIS'] },
  { label: 'Year 1 Spring', items: ['ENGL101', 'MATH141', 'PHYS161', '@DSHU+SCIS', '~3'] },
  { label: 'Year 2 Fall', items: ['MATH241', 'PHYS265', '@DSHS+DVUP', '@DSHU+DVUP|DVCC', '@any'] },
  { label: 'Year 2 Spring', items: ['PHYS272', 'PHYS275', '#geol-gp-depth', '@DSSP', '~3'] },
  { label: 'Year 3 Fall', items: ['@FSPW', 'MATH246', 'PHYS273', 'PHYS276', '#geol-gp-depth'] },
  { label: 'Year 3 Spring', items: ['MATH240', '#geol-gp-depth', '#geol-gp-context', '@any', '~3'] },
  { label: 'Year 4 Fall', items: ['GEOL393', 'GEOL446', '#geol-gp-breadth', '#geol-gp-context', '~3'] },
  { label: 'Year 4 Spring', items: ['GEOL394', '#geol-gp-breadth', '~3', '~3', '~3'] },
];

const pick = (id, title, option, from, extra = {}) => ({ id, title, kind: 'pick', count: 1, option, minGrade: 'C-', from, ...extra });

export default {
  id: 'geology',
  name: 'Geology',
  degree: 'B.S.',
  college: 'CMNS',
  subjects: ['GEOL'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Geology Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Sample curriculum, Professional Track (Geology department)', url: `${DEPT}ugdtemplatege.php` },
    { title: 'Sample curriculum, Earth and Environmental Sciences Track', url: `${DEPT}ugdtemplateeaes.php` },
    { title: 'Sample curriculum, Geophysics Track', url: `${DEPT}ugdtemplategegphys.php` },
    { title: 'Benchmarks (College of Computer, Mathematical, and Natural Sciences)', url: 'https://cmns.umd.edu/undergraduate/current-students/student-services/academic-planning/benchmarks' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['GEOL490'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'professional', name: 'Professional track', default: true },
    { id: 'eaes', name: 'Earth and Environmental Sciences track', sample: EAES },
    { id: 'geophysics', name: 'Geophysics track', sample: GEOPHYSICS, note: 'This plan is TerpLaunch’s layout of the catalog’s courses: the department’s sample for this track predates the current requirements.' },
  ],

  groups: [
    // Shared by the Professional and Earth and Environmental Sciences tracks
    { id: 'geol-support', title: 'Supporting courses', kind: 'all', option: ['professional', 'eaes'], minGrade: 'C-', items: [...CHEM, 'MATH140', 'MATH141', PHYS] },

    // Professional
    {
      id: 'geol-pro-core', title: 'Required geology courses', kind: 'all', option: 'professional', minGrade: 'C-',
      items: ['GEOL100|GEOL120', 'GEOL110', 'GEOL102', 'GEOL322', 'GEOL341', 'GEOL342', 'GEOL423', 'GEOL443', 'GEOL393', 'GEOL394'],
    },
    { id: 'geol-field-camp', title: 'GEOL490 Geology Field Camp (6 credits, summer)', kind: 'all', option: 'professional', minGrade: 'C-', items: ['GEOL490'] },
    pick('geol-pro-quant', 'Core discipline: quantitative reasoning', 'professional', ['GEOL351', 'GEOL413', 'GEOL447']),
    pick('geol-pro-surface', 'Core discipline: surface processes', 'professional', ['GEOL340', 'GEOL451']),
    pick('geol-pro-geophysics', 'Core discipline: geophysics', 'professional', ['GEOL446', 'GEOL455', 'GEOL457', 'GEOL460']),
    pick('geol-pro-geochem', 'Core discipline: geochemistry', 'professional', ['GEOL444', 'GEOL445', 'GEOL463']),
    pick('geol-pro-geobio', 'Core discipline: geobiology', 'professional', ['GEOL331', 'GEOL435', 'GEOL436', 'GEOL437']),
    pick('geol-pro-elective', 'A geology elective (300-400 level, 3-4 credits)', 'professional', GEOL_UPPER, { exclude: PRO_REQUIRED, note: 'Any 300-400 level GEOL course not used above, or a substitute the department approves.' }),

    // Earth and Environmental Sciences
    {
      id: 'geol-eaes-core', title: 'Required geology courses', kind: 'all', option: 'eaes', minGrade: 'C-',
      items: ['GEOL100|GEOL120', 'GEOL110', 'GEOL102', 'GEOL322', 'GEOL340', 'GEOL341', 'GEOL342'],
    },
    pick('geol-eaes-intro', 'An introductory earth science course', 'eaes', ['GEOL123', 'GEOL124', 'GEOL200', 'GEOL204', 'GEOL212'], { note: 'AOSC123 and GEOL123 can’t both count.' }),
    pick('geol-eaes-exp', 'Experiential learning in earth sciences (3-6 credits)', 'eaes', ['GEOL386', 'GEOL490', 'GEOL499'], { note: 'GEOL490 Field Camp also counts as one of the two earth science electives.' }),
    pick('geol-eaes-analytic', 'Core discipline: analytic methods', 'eaes', ['GEOG373', 'GEOL351', 'GEOL413', 'GEOL447']),
    pick('geol-eaes-environment', 'Core discipline: environmental geosciences', 'eaes', ['GEOL375', 'GEOL423', 'GEOL437', 'GEOL451', 'GEOL452', 'GEOL453']),
    pick('geol-eaes-geophysics', 'Core discipline: geophysics', 'eaes', ['GEOL446', 'GEOL455', 'GEOL456', 'GEOL457', 'GEOL460']),
    pick('geol-eaes-materials', 'Core discipline: earth materials', 'eaes', ['GEOL443', 'GEOL444', 'GEOL445']),
    pick('geol-eaes-geobio', 'Core discipline: geobiology', 'eaes', ['GEOL331', 'GEOL391', 'GEOL431', 'GEOL435', 'GEOL436', 'GEOL437']),
    pick('geol-eaes-elective', 'Two earth science electives (300-400 level, 6-8 credits)', 'eaes', GEOL_UPPER, { count: 2, exclude: EAES_REQUIRED, note: 'Any 300-400 level GEOL courses not used above, or substitutes the department approves.' }),
    pick('geol-eaes-support', 'A supporting science course', 'eaes', ['AOSC123', 'AOSC200', 'ASTR120', 'TLPL101+TLPL102']),

    // Geophysics
    {
      id: 'geol-gp-core', title: 'Required math, physics and geology', kind: 'all', option: 'geophysics', minGrade: 'C-',
      items: ['GEOL100|GEOL120', 'GEOL110', 'MATH140', 'MATH141', 'MATH241', 'PHYS161|PHYS171', 'PHYS265', 'PHYS272|PHYS260', 'PHYS273|PHYS270', 'PHYS275', 'PHYS276', 'MATH240+MATH246|MATH243+GEOL351', 'GEOL393', 'GEOL394', 'GEOL446'],
      note: 'CHEM131 with CHEM132 (or CHEM135 with CHEM136) is recommended.',
    },
    pick('geol-gp-depth', 'Depth: three geophysics courses (9 credits)', 'geophysics', ['GEOL447', 'GEOL455', 'GEOL456', 'GEOL457', 'GEOL460', 'GEOL472'], { count: 3, note: 'Or another 300-400 level GEOL course the undergraduate director approves.' }),
    pick('geol-gp-context', 'Context: two courses (6-8 credits)', 'geophysics', ['AOSC400', 'AOSC424', 'AOSC431', 'AOSC432', 'ASTR415', 'ASTR430', 'ASTR435', 'GEOL322', 'GEOL340', 'GEOL341', 'GEOL342', 'GEOL412', 'GEOL423', 'GEOL443', 'GEOL451'], { count: 2 }),
    pick('geol-gp-breadth', 'Breadth: two physics courses (6-8 credits)', 'geophysics', ['PHYS313', 'PHYS371', 'PHYS401', 'PHYS404', 'PHYS410', 'PHYS413'], { count: 2 }),
  ],

  benchmarks: [
    {
      by: 60, option: ['professional', 'eaes'], items: ['MATH140', 'MATH141', 'PHYS141|PHYS161+PHYS174|PHYS161+PHYS261'], minGrade: 'C-',
      note: 'Fourth-semester benchmark (TerpLaunch counts that as 60 credits): also four 3-4 credit major courses by the second semester and two more by the fourth. The college’s page names PHYS141 or PHYS161 with PHYS174; the catalog’s lab with PHYS161 is PHYS261.',
    },
    {
      by: 60, option: 'geophysics', items: ['MATH140', 'MATH141'], minGrade: 'C-',
      note: 'Fourth-semester benchmark (TerpLaunch counts that as 60 credits): also four 3-4 credit major courses by the second semester and two more by the fourth. The college’s page also names PHYS141 or PHYS161 with PHYS174, which this track’s physics sequence doesn’t use; ask an advisor which physics course they review.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course for the major. Some courses have field trips; students pay for their own room and board. Geology majors take their courses on campus unless the department approves otherwise.' },
  ],

  sample: PROFESSIONAL,
};
