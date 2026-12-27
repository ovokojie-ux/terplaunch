// Secondary Education: Mathematics, B.S. (Terrapin Teachers). Copied by hand from the 2026-2027 Undergraduate
// Catalog (this major's page and the Mathematics major's secondary education track) and the College of Education's
// four-year plan (PDF, January 2024), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// Students normally earn a double major: Mathematics (secondary education track) and Mathematics Education. The
// plan covers both, so this file does too. Where the plan and the catalog disagree:
//   - The catalog's TLPL488B is now TLPL477 (same title), as the plan shows.
//   - The plan schedules TLPL414 and TLPL415 (Terrapin Teachers courses), which the catalog doesn't name. The
//     catalog instead lists an unlettered TLPL488 (1-3 credits) and BSCI348 (1-4 credits). TerpLaunch keeps the
//     plan's courses in the sample and puts the catalog's two in a note, without checking either.
//   - The plan leaves out TLPL250 or TLPL360, which the catalog requires; it takes an elective slot (Year 3 Spring).
//   - The plan counts MATH241 as 3 credits; Testudo says 4.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/teaching-learning-policy-leadership/mathematics-education-major/';
const MATH_CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/computer-mathematical-natural-sciences/mathematics/mathematics-major/';
const PLAN = 'https://education.umd.edu/sites/default/files/uploads/2024/04/Math%20SecEd%204%20Year%20and%20Major%20Bench%20_%202401_1.pdf';
const MATH_GROUPS = ['me-intro-pick', 'me-400-req', 'me-400-pick', 'me-prepro'];

export default {
  id: 'secondary-education-mathematics',
  name: 'Secondary Education: Mathematics',
  degree: 'B.S.',
  college: 'EDUC',
  subjects: ['TLPL', 'MATH'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Secondary Education: Mathematics Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Mathematics Major, secondary education track, 2026-2027 Undergraduate Catalog', url: MATH_CATALOG },
    { title: 'Secondary Mathematics Education four-year plan (PDF)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 123,
  unverified: Object.fromEntries(['MATH478', 'MATH483', 'MATH484'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    // Mathematics major, secondary education track
    { id: 'me-intro', title: 'Mathematics: introductory sequence', kind: 'all', minGrade: 'C-', items: ['MATH140', 'MATH141', 'MATH240', 'MATH241', 'MATH310'], note: 'Or the honors sequence: MATH340 counts for MATH241, and MATH340-MATH341 for MATH240, MATH241 and MATH246.' },
    { id: 'me-intro-pick', title: 'Mathematics: one more course', kind: 'pick', count: 1, minGrade: 'C-', from: ['MATH246', 'MATH341', 'MATH401', 'MATH420', 'MATH452', 'MATH462', 'AMSC460', 'AMSC466'] },
    { id: 'me-400-req', title: 'Mathematics: required 400-level courses', kind: 'all', minGrade: 'C-', items: ['MATH410', 'MATH430', 'MATH402|MATH403', 'STAT400|STAT410'] },
    { id: 'me-400-pick', title: 'Mathematics: one of these', kind: 'pick', count: 1, minGrade: 'C-', from: ['MATH406', 'MATH445', 'MATH446', 'MATH456', 'MATH475'] },
    {
      id: 'me-400', title: 'Mathematics: seven courses at the 400 level (MATH, AMSC or STAT)', kind: 'pick', count: 7, minGrade: 'C-',
      from: ['MATH4xx', 'AMSC4xx', 'STAT4xx'], exclude: ['MATH461', 'MATH478', 'MATH480', 'MATH481', 'MATH482', 'MATH483', 'MATH484', 'STAT464'], overlap: MATH_GROUPS,
      note: 'Including the required and chosen 400-level courses above (MATH470 counts too). At least four at College Park.',
    },
    { id: 'me-prog', title: 'Mathematics: computer programming', kind: 'pick', count: 1, minGrade: 'C-', from: ['CMSC106', 'CMSC131', 'CMSC132', 'ENAE202', 'ENEE150', 'PHYS265'] },
    {
      id: 'me-support', title: 'Mathematics: one supporting sequence', kind: 'pick', count: 1, minGrade: 'C-',
      from: [
        'CHEM131+CHEM132+CHEM231+CHEM232', 'PHYS161+PHYS260+PHYS261', 'BSCI170+BSCI160+BSCI180', 'ASTR130+ASTR131',
        'GEOL100+GEOL110+GEOL322', 'GEOL100+GEOL110+GEOL340', 'GEOL100+GEOL110+GEOL341', 'GEOL100+GEOL110+GEOL375',
      ],
      note: 'Sequence Six is AOSC200 and AOSC201 plus any 400-level AOSC course; TerpLaunch can’t check that one. Other sequences need approval from the math department’s undergraduate office.',
    },

    // Mathematics Education
    { id: 'me-prepro', title: 'Pre-professional education courses', kind: 'all', minGrade: 'C-', items: ['EDHD426', 'TLPL101', 'TLPL102', 'TLPL360|TLPL250', 'MATH274', 'MATH470'] },
    {
      id: 'me-prof', title: 'Professional education courses', kind: 'all', minGrade: 'C-',
      items: ['TLPL401', 'TLPL403', 'TLPL479D', 'TLPL478D', 'TLPL489D', 'TLPL477|TLPL488B'],
      note: 'TLPL403 and TLPL479D are fall only, senior year; the internship (TLPL489D) and TLPL478D follow in the spring. Admission to the College of Education comes first.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every mathematics course, with a 2.0 average across them, and a 2.75 GPA after admission to teacher education.' },
    { type: 'note', text: 'The catalog’s Mathematics Education page also lists TLPL488 (special topics, 1-3 credits) and BSCI348 (1-4 credits); the college’s plan has TLPL414 and TLPL415 instead. Ask your advisor which you need.' },
  ],

  // The college's plan, with the changes above: 123 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH140', 'CHEM131+CHEM132', '@DSHU+SCIS', 'TLPL101', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['MATH141', 'CHEM231+CHEM232', '@FSOC', '@DSHS+SCIS', 'TLPL102'] },
    { label: 'Year 2 Fall', items: ['MATH240', 'MATH241', 'CMSC106', 'TLPL414', 'MATH274'] },
    { label: 'Year 2 Spring', items: ['MATH310', 'MATH470', '@DSSP', '@DSHU', '@DSNS'] },
    { label: 'Year 3 Fall', items: ['MATH410', 'STAT400', '@FSPW', 'TLPL401', '@DVUP'] },
    { label: 'Year 3 Spring', items: ['MATH406', 'MATH430', 'EDHD426', 'TLPL415', 'TLPL360|TLPL250'] },
    { label: 'Year 4 Fall', items: ['MATH401', 'MATH402', 'TLPL403', 'TLPL479D', '~3'] },
    { label: 'Year 4 Spring', items: ['TLPL478D', 'TLPL489D', 'TLPL477'] },
  ],
};
