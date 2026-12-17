// Astronomy, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the Astronomy Department's
// requirements and four-year plan PDFs (Oct. 2025), read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// Three specializations, each with its own plan. The Data Science plan also finishes the Data Science minor (DATA110,
// DATA120, DATA200, DATA250, DATA400 and STAT100 are for the minor or are prerequisites, not major requirements).
// The college's benchmark page still lists the old intro courses (ASTR120, ASTR121, PHYS174), so no benchmarks are
// copied here.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/computer-mathematical-natural-sciences/astronomy/astronomy-major/';
const PDF = s => `https://www.astro.umd.edu/sites/default/files/undergrad/bs-${s}_requirements-and-4-year-plan.pdf`;
const ADV_ASTR = ['ASTR406', 'ASTR410', 'ASTR415', 'ASTR421', 'ASTR422', 'ASTR430', 'ASTR435', 'ASTR450', 'ASTR480'];

// Years 1 and 2 match in all three plans, except Year 2 Spring's fourth course.
const start = y2s => [
  { label: 'Year 1 Fall', items: ['ASTR130', 'ENGL101', 'MATH140', '@SCIS+DSHU', '@SCIS'] },
  { label: 'Year 1 Spring', items: ['ASTR131', 'MATH141', 'PHYS171', 'PHYS275', '@DSHS'] },
  { label: 'Year 2 Fall', items: ['#astr-new-astr232:4', 'MATH241', 'PHYS272', 'PHYS265', '@FSOC'] },
  { label: 'Year 2 Spring', items: ['PHYS273', 'PHYS276', 'MATH243', y2s, '@DVUP'] },
];

// Astrophysics (16 + 15 + 17 + 15 + 14 + 15 + 15 + 15 = 122 credits with PHYS404 and PHYS410).
const ASTROPHYSICS = [
  ...start('@DSHU'),
  { label: 'Year 3 Fall', items: ['ASTR310', 'PHYS313', 'PHYS371', '@DSHS'] },
  { label: 'Year 3 Spring', items: ['ASTR320', '#astr-adv', '#astr-phys-adv', '@FSPW', '@DVUP'] },
  { label: 'Year 4 Fall', items: ['#astr-adv', 'ASTR498:3', '#astr-phys-adv', '@DSSP', '~3'] },
  { label: 'Year 4 Spring', items: ['#astr-adv', '@DVUP|DVCC', '~3', '~3', '~3'] },
];

// Data Science, with the Data Science minor (16 + 15 + 17 + 15 + 15 + 16 + 15 + 12 = 121 credits).
const DATA_SCIENCE = [
  ...start('STAT100'),
  { label: 'Year 3 Fall', items: ['ASTR310', 'DATA110+DATA120', 'DATA200', '@DSHS', '@DVUP'] },
  { label: 'Year 3 Spring', items: ['#astr-adv-34', 'DATA250', 'DATA350', '#astr-ds-math', '@FSPW'] },
  { label: 'Year 4 Fall', items: ['#astr-adv-34', 'DATA320', 'DATA400', '#astr-ds-math', '@DSHU'] },
  { label: 'Year 4 Spring', items: ['#astr-adv-34', '#astr-ds-math', '@DSHS', '@DSSP'] },
];

// Physical Science (16 + 15 + 17 + 15 + 16 + 15 + 15 + 12 = 121 credits with 3-credit complementary science courses).
const PHYSICAL_SCIENCE = [
  ...start('#astr-ps-sci'),
  { label: 'Year 3 Fall', items: ['ASTR310', '#astr-ps-apply', '@DSHU', '@DVUP', '~3'] },
  { label: 'Year 3 Spring', items: ['#astr-adv-34', '#astr-ps-sci', '@FSPW', '@DSSP', '~3'] },
  { label: 'Year 4 Fall', items: ['#astr-adv-34', '#astr-ps-sci', '@DSHS', '@DSHU', '~3'] },
  { label: 'Year 4 Spring', items: ['#astr-adv-34', '#astr-ps-apply', '~3', '~3'] },
];

export default {
  id: 'astronomy',
  name: 'Astronomy',
  degree: 'B.S.',
  college: 'CMNS',
  subjects: ['ASTR'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Astronomy Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'BS Astrophysics Specialization: requirements and four-year plan (Astronomy Department PDF)', url: PDF('astrophysics') },
    { title: 'BS Astronomy - Data Science Specialization: requirements and four-year plan (PDF)', url: PDF('astronomy-data-science') },
    { title: 'BS Astronomy - Physical Science Specialization: requirements and four-year plan (PDF)', url: PDF('astronomy-physical-science') },
  ],
  totalCredits: 120,
  sampleCredits: 122,
  unverified: Object.fromEntries(['ASTR232', 'GVPT393'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'astrophysics', name: 'Astrophysics', default: true },
    { id: 'data-science', name: 'Astronomy - Data Science', sample: DATA_SCIENCE, sampleCredits: 121, note: 'The department’s plan also completes the Data Science minor.' },
    { id: 'physical-science', name: 'Astronomy - Physical Science', sample: PHYSICAL_SCIENCE, sampleCredits: 121 },
  ],

  groups: [
    { id: 'astr-intro', title: 'Introductory astronomy', kind: 'all', minGrade: 'C-', items: ['ASTR130', 'ASTR131', 'ASTR310'] },
    // ASTR232 is in the 2026-2027 catalog but not in Testudo or PlanetTerp, so it's its own requirement and the plan
    // points at it without naming a code we can't check.
    { id: 'astr-new-astr232', title: 'ASTR232 Introductory Astrophysics 3: The Milky Way and Beyond (4 credits, required)', kind: 'all', minGrade: 'C-', items: ['ASTR232'] },
    {
      id: 'astr-physics', title: 'Introductory physics', kind: 'all', minGrade: 'C-',
      items: ['PHYS171', 'PHYS265|PHYS474', 'PHYS272', 'PHYS273', 'PHYS275', 'PHYS276'],
      note: 'With a lot of programming experience you can take PHYS474 (or ASTR415) instead of PHYS265; ASTR415 used this way doesn’t also count as an advanced astronomy course.',
    },
    { id: 'astr-math', title: 'Supporting math', kind: 'all', minGrade: 'C-', items: ['MATH140', 'MATH141', 'MATH241', 'MATH243|MATH246+MATH240|MATH246+MATH461'], note: 'MATH246 with MATH240 (or MATH461) can stand in for MATH243.' },

    // Astrophysics
    { id: 'astr-320', title: 'Theoretical Astrophysics', kind: 'all', option: 'astrophysics', minGrade: 'C-', items: ['ASTR320'] },
    { id: 'astr-adv', title: 'Three advanced astronomy courses (9 credits)', kind: 'pick', count: 3, option: 'astrophysics', minGrade: 'C-', from: ADV_ASTR },
    {
      id: 'astr-exp', title: 'Experiential learning (3 credits)', kind: 'pick', credits: 3, option: 'astrophysics', minGrade: 'C-', from: ['ASTR288', 'ASTR498', 'ASTR399'],
      note: 'ASTR399 is by department invitation. Physics or other research credit can count with the Astronomy advisor’s approval, as can a summer internship plus ASTR386 (0 credits) and one more 300-400 level ASTR or PHYS course.',
    },
    { id: 'astr-phys-core', title: 'Advanced physics', kind: 'all', option: 'astrophysics', minGrade: 'C-', items: ['PHYS313', 'PHYS371'] },
    { id: 'astr-phys-adv', title: 'Two more advanced physics courses', kind: 'pick', count: 2, option: 'astrophysics', minGrade: 'C-', from: ['PHYS401', 'PHYS404', 'PHYS410'] },

    // Data Science and Physical Science
    {
      id: 'astr-adv-34', title: 'Three advanced astronomy courses (9 credits)', kind: 'pick', count: 3, option: ['data-science', 'physical-science'], minGrade: 'C-',
      from: ['ASTR320', ...ADV_ASTR, 'ASTR498'], note: 'ASTR498 needs the Astronomy advisor’s approval (at least 3 credits, over one or more semesters).',
    },
    { id: 'astr-ds-core', title: 'Data science', kind: 'all', option: 'data-science', minGrade: 'C-', items: ['DATA320', 'DATA350'], note: 'Both have prerequisites (the Data Science minor’s courses cover them).' },
    { id: 'astr-ds-math', title: 'Three math or statistics courses (9 credits)', kind: 'pick', count: 3, option: 'data-science', minGrade: 'C-', from: ['MATH416', 'MATH423', 'MATH464', 'STAT401', 'STAT430'] },
    {
      id: 'astr-ps-sci', title: 'Three complementary science courses (9 credits)', kind: 'pick', count: 3, option: 'physical-science', minGrade: 'C-',
      from: ['AOSC360', 'AOSC375', 'AOSC401', 'AOSC431', 'AOSC432', 'AOSC433', 'AOSC434', 'AOSC475', 'BSCI331', 'BSCI361', 'BSCI464', 'ENST333', 'ENST360', 'ENST405', 'ENST415', 'ENST436', 'ENST485', 'GEOG301', 'GEOG373', 'GEOG415', 'GEOG417', 'GEOL322', 'GEOL340', 'GEOL341', 'GEOL412', 'GEOL446', 'GEOL457', 'GEOL472'],
    },
    {
      id: 'astr-ps-apply', title: 'Society, communication or applications (two courses from two groups)', kind: 'pick', count: 2, option: 'physical-science', minGrade: 'C-',
      areas: {
        society: ['AREC345', 'AREC365', 'ENSP360', 'GVPT273', 'GVPT373', 'GVPT392', 'GVPT393', 'LARC461', 'PLCY301', 'PLCY380'],
        communication: ['COMM341', 'COMM345', 'COMM365', 'COMM385', 'COMM459C', 'COMM475', 'COMM498R', 'ENGL387', 'ENGL388C', 'ENGL398N', 'ENGL398R', 'ENGL398V', 'ENGL491', 'ENGL493'],
        applications: ['AOSC424', 'AOSC447', 'BSCI374', 'GEOG377', 'GEOG440', 'GEOG472', 'GEOG473', 'GEOG475', 'GEOL447', 'MATH401', 'MATH462', 'STAT426'],
      },
      areaTitles: { society: 'Societal implications', communication: 'Communication', applications: 'Science applications' },
      areaRule: { minAreas: 2, maxPerArea: 1 },
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course for the major. Astronomy majors can’t minor in Physics. After you start the major, at most one 300-400 level study-abroad course can stand in for a required ASTR course.' },
  ],

  sample: ASTROPHYSICS,
};
