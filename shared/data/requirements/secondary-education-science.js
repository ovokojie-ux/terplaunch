// Secondary Education: Science, B.S. (Terrapin Teachers). Copied by hand from the 2026-2027 Undergraduate Catalog and
// the College of Education's five four-year plans (PDFs: Biology, Chemistry and Computer Science from January 2024,
// Geology from January 2021, Physics from August 2025), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// Students also complete a major in their science (Biological Sciences, Chemistry, Computer Science, Geology or
// Physics). The catalog's education page lists only the education courses, so this checklist checks those; the plans'
// science courses are kept in the samples so the years add up, and each science major has its own TerpLaunch
// checklist. Where the plans and the catalog differ:
//   - None of the plans has BSCI348T (Research Methods) or TLPL250/TLPL360, which the catalog requires for every area.
//     The samples add them, in an elective slot where the plan has one, otherwise as extra credits.
//   - The plans have TLPL421 (Practices in Secondary School Science Teaching, 2 credits, spring only) where the catalog
//     has TLPL478F (Student Teaching Seminar in Secondary Science, 2 credits); either counts here.
//   - The catalog's TLPL488B is now TLPL477 (same title), as most plans show.
//   - The Computer Science plan uses the mathematics teaching courses (TLPL403, TLPL479D, TLPL478D, TLPL489D) in place
//     of the science ones; that option follows it.
//   - The older plans use BSCI161 and BSCI171; today's lab for both is BSCI180, so the samples use it.
//   - The plans' Gen Ed slots are tagged so that every Gen Ed requirement is met; with TLPL360 (History/Social Sciences)
//     added, the Chemistry plan's second History/Social Sciences slot takes a Humanities course instead.
//   - Where Testudo's credits differ from a plan's (GEOL341, GEOL393, GEOL443), Testudo's are used.
// Science courses no longer in Testudo but taught recently (BSCI330, PHYS274, PHYS373, PHYS411) are kept at the
// plans' credits. The Physics plan's PHYS411 can be PHYS410 (Classical Mechanics, 3 credits) instead.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/teaching-learning-policy-leadership/science-education-major/';
const PDF = 'https://education.umd.edu/sites/default/files/uploads/';
const PLANS = {
  bio: PDF + 'inline-files/BSCI%20SecEd%204%20Year%20and%20Major%20Bench_2401_0.pdf',
  chem: PDF + 'inline-files/CHEM%20SedEd%204%20Year%20and%20Major%202401.pdf',
  cmsc: PDF + '2025/09/Sci%20CMSC%20SecEd%204%20Year%20and%20Major%20Bench_2401_ud_1.pdf',
  geol: PDF + '2025/09/Sci%20GEOL%204%20Year%20and%20Major%20Bench_%202101%20JP_ud.pdf',
  phys: PDF + '2025/09/Sci%20PHYS%20SecEd%204%20Year%20and%20Major%20Bench_2508_ud.pdf',
};
const SCIENCE = ['bio', 'chem', 'geol', 'phys'];
const SCI_END = { label: 'Year 4 Spring', items: ['TLPL421', 'TLPL489F', 'TLPL477'] };

// Chemistry plan: 125 credits.
const CHEM = [
  { label: 'Year 1 Fall', items: ['MATH140', 'CHEM146+CHEM177', 'ENGL101', 'UNIV100', 'TLPL101'] },
  { label: 'Year 1 Spring', items: ['BSCI170+BSCI180', 'CHEM237', 'MATH141', '@DSHU+SCIS', 'TLPL102'] },
  { label: 'Year 2 Fall', items: ['PHYS161', 'CHEM247', 'MATH241', 'TLPL414', '@DSSP+SCIS'] },
  { label: 'Year 2 Spring', items: ['CHEM276|CHEM271', 'CHEM277', 'PHYS260+PHYS261', '@FSOC', 'EDHD426'] },
  { label: 'Year 3 Fall', items: ['CHEM481', 'CHEM483', 'CHEM401', 'TLPL401', '@FSPW'] },
  { label: 'Year 3 Spring', items: ['CHEM482', 'CHEM484', 'CHEM395', 'BSCI348T:3', '@DSHU+DVUP', 'TLPL415'] },
  { label: 'Year 4 Fall', items: ['CHEM425', '~3:upper', 'TLPL425', 'TLPL479F', '~3:upper', 'TLPL360|TLPL250'] },
  SCI_END,
];

// Computer Science plan: 128 credits.
const CMSC = [
  { label: 'Year 1 Fall', items: ['CMSC131', 'MATH140', 'ENGL101', '@FSOC', 'CMSC100', 'TLPL101', 'UNIV100'] },
  { label: 'Year 1 Spring', items: ['CMSC132', 'MATH141', '@DSNL+SCIS:4', '@DSHS+DVUP', 'TLPL102'] },
  { label: 'Year 2 Fall', items: ['TLPL414', 'CMSC216', 'CMSC250', '@DSHU+SCIS', 'BSCI348T:3'] },
  { label: 'Year 2 Spring', items: ['CMSC330', 'CMSC351', 'MATH240', '@DSNS', '@DSHU'] },
  { label: 'Year 3 Fall', items: ['TLPL401', '~3:upper', '~3:upper', 'STAT400', '@DSSP'] },
  { label: 'Year 3 Spring', items: ['EDHD426', 'TLPL415', '~3:upper', '~3:upper', 'ENGL393'] },
  { label: 'Year 4 Fall', items: ['~3', '~3:upper', '~3:upper', 'TLPL403', 'TLPL479D', 'TLPL360|TLPL250'] },
  { label: 'Year 4 Spring', items: ['TLPL478D', 'TLPL489D', 'TLPL477'] },
];

// Geology plan: 134 credits.
const GEOL = [
  { label: 'Year 1 Fall', items: ['TLPL101', 'ENGL101', 'MATH140', 'GEOL100|GEOL120', 'GEOL110', 'CHEM131+CHEM132', 'UNIV100'] },
  { label: 'Year 1 Spring', items: ['TLPL102', 'GEOL102', 'GEOL322', 'MATH141', '@FSOC'] },
  { label: 'Year 2 Fall', items: ['PHYS161+PHYS174', '~3', 'TLPL414', '@DSHS+DVUP', 'TLPL360|TLPL250'] },
  { label: 'Year 2 Spring', items: ['~4:upper', 'GEOL340', 'EDHD426', '~3:upper', 'BSCI348T:3'] },
  { label: 'Year 3 Fall', items: ['GEOL342', 'GEOL423', '@FSPW', 'TLPL401', '@DSHU+SCIS'] },
  { label: 'Year 3 Spring', items: ['~4:upper', 'TLPL415', 'GEOL341', 'GEOL393', 'GEOL443'] },
  { label: 'Year 4 Fall', items: ['GEOL394', 'TLPL425', 'TLPL479F', '@DSHU+SCIS', '~3', '~3'] },
  SCI_END,
];

// Physics plan: 120 credits.
const PHYS = [
  { label: 'Year 1 Fall', items: ['ENGL101', 'MATH140', 'TLPL101', '@DSHS+DVUP', '@DSHU+SCIS', 'UNIV100'] },
  { label: 'Year 1 Spring', items: ['MATH141', 'PHYS171', '@FSOC', 'TLPL102', 'TLPL360|TLPL250'] },
  { label: 'Year 2 Fall', items: ['MATH241', 'PHYS272+PHYS275', 'TLPL414', '@DSHU+SCIS'] },
  { label: 'Year 2 Spring', items: ['PHYS273', 'PHYS274:3', 'EDHD426', 'BSCI348T:3', '~3'] },
  { label: 'Year 3 Fall', items: ['PHYS371', 'PHYS276', 'TLPL401', '~3', '~3'] },
  { label: 'Year 3 Spring', items: ['TLPL415', 'PHYS373:3', 'PHYS375', '@FSPW', '~3'] },
  { label: 'Year 4 Fall', items: ['TLPL425', 'TLPL479F', '~4', 'PHYS411:4', '~3:upper'] },
  SCI_END,
];

export default {
  id: 'secondary-education-science',
  name: 'Secondary Education: Science',
  degree: 'B.S.',
  college: 'EDUC',
  subjects: ['TLPL'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Secondary Education: Science Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Science Education four-year plan: Biology (PDF)', url: PLANS.bio },
    { title: 'Science Education four-year plan: Chemistry (PDF)', url: PLANS.chem },
    { title: 'Science Education four-year plan: Computer Science (PDF)', url: PLANS.cmsc },
    { title: 'Science Education four-year plan: Geology (PDF)', url: PLANS.geol },
    { title: 'Science Education four-year plan: Physics (PDF)', url: PLANS.phys },
  ],
  totalCredits: 120,
  sampleCredits: 133,
  unverified: Object.fromEntries(['TLPL478F'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'bio', name: 'Biology', default: true, note: 'With a Biological Sciences major.' },
    { id: 'chem', name: 'Chemistry', sample: CHEM, sampleCredits: 125, note: 'With a Chemistry major.' },
    { id: 'cmsc', name: 'Computer Science', sample: CMSC, sampleCredits: 128, note: 'With a Computer Science major. The college’s plan uses the mathematics teaching courses.' },
    { id: 'geol', name: 'Geology', sample: GEOL, sampleCredits: 134, note: 'With a Geology major.' },
    { id: 'phys', name: 'Physics', sample: PHYS, sampleCredits: 120, note: 'With a Physics major.' },
  ],

  groups: [
    {
      id: 'sci-prepro', title: 'Pre-professional education courses', kind: 'all', minGrade: 'C-',
      items: ['TLPL101', 'TLPL102', 'EDHD426', 'TLPL414', 'TLPL415', 'TLPL360|TLPL250'],
    },
    {
      id: 'sci-prof', title: 'Professional education courses (every area)', kind: 'all', minGrade: 'C-',
      items: ['BSCI348T', 'TLPL401', 'TLPL477|TLPL488B'], note: 'BSCI348T is Research Methods (3 credits).',
    },
    {
      id: 'sci-teach', title: 'Science teaching and student teaching', kind: 'all', option: SCIENCE, minGrade: 'C-',
      items: ['TLPL425', 'TLPL479F', 'TLPL421|TLPL478F', 'TLPL489F'],
      note: 'TLPL425 and TLPL479F are fall only, senior year; the internship (TLPL489F) and its seminar follow in the spring. Admission to teacher education comes first.',
    },
    {
      id: 'sci-teach-cmsc', title: 'Teaching and student teaching (Computer Science plan)', kind: 'all', option: 'cmsc', minGrade: 'C-',
      items: ['TLPL403', 'TLPL479D', 'TLPL478D', 'TLPL489D'],
      note: 'From the college’s Computer Science plan; the catalog lists only the science courses. Ask your advisor which you need.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'You also complete the major in your science, with its own requirements; see that major’s checklist.' },
    { type: 'note', text: 'A 2.75 GPA after admission to teacher education, and satisfactory evaluations on the College of Education Foundational Competencies.' },
  ],

  // Biology plan: 133 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['BSCI160', 'MATH135|MATH140', 'CHEM131+CHEM132', 'ENGL101', 'UNIV100', 'TLPL101'] },
    { label: 'Year 1 Spring', items: ['BSCI170+BSCI180', 'CHEM231+CHEM232', 'MATH136|MATH141', '@DSHU+SCIS', 'TLPL102'] },
    { label: 'Year 2 Fall', items: ['BSCI207', 'CHEM241+CHEM242', 'TLPL414', '@FSOC', 'BSCI223'] },
    { label: 'Year 2 Spring', items: ['BSCI222', 'CHEM271+CHEM272', 'PHYS131', 'EDHD426', 'BSCI348T:3'] },
    { label: 'Year 3 Fall', items: ['TLPL401', 'BSCI330:4', 'BCHM463', 'PHYS132', '@DSHU+DVUP'] },
    { label: 'Year 3 Spring', items: ['TLPL415', 'BIOM301|STAT464', '~3:upper', '~3:upper', '@DSSP'] },
    { label: 'Year 4 Fall', items: ['~4:upper', '~3:upper', '@FSPW', 'TLPL425', 'TLPL479F', 'TLPL360|TLPL250'] },
    SCI_END,
  ],
};
