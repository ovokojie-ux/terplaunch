// Atmospheric and Oceanic Science, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog, the department's
// graduation plan spreadsheet and the college's benchmark page, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// Where the plan and the catalog differ: the catalog names AOSC358L (Computing and Data Analysis) and the plan has
// AOSC247 (Scientific Programming: Python) in that spot, so either counts here; the plan has CHEM132 where the catalog
// has CHEM136 (the college accepts either); and the plan leaves out PHYS174, which the catalog requires, so it's added
// in Year 1 Spring (122 + 1 = 123 credits). The plan shows one Scholarship in Practice course, so a Year 4 elective
// is the second. The catalog doesn't print the list of upper-level AOSC electives.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/computer-mathematical-natural-sciences/atmospheric-oceanic-science/atmospheric-oceanic-science-major/';
const REQUIRED_4XX = ['AOSC431', 'AOSC432', 'AOSC493', 'AOSC494', 'AOSC498'];
const FOUR = ['AOSC400', 'AOSC401', 'AOSC424', 'AOSC433', 'AOSC470'];

export default {
  id: 'atmospheric-and-oceanic-science',
  name: 'Atmospheric and Oceanic Science',
  degree: 'B.S.',
  college: 'CMNS',
  subjects: ['AOSC'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Atmospheric and Oceanic Science Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Sample Four-Year Plans (AOSC Department; links to the plan spreadsheet)', url: 'https://aosc.umd.edu/education/undergrad-major/current-students/4-year-plan' },
    { title: 'Benchmarks (College of Computer, Mathematical, and Natural Sciences)', url: 'https://cmns.umd.edu/undergraduate/current-students/student-services/academic-planning/benchmarks' },
  ],
  totalCredits: 120,
  sampleCredits: 123,

  groups: [
    {
      id: 'aosc-science', title: 'Math, physics and chemistry', kind: 'all', minGrade: 'C-',
      items: ['MATH140', 'MATH141', 'MATH241|MATH340', 'MATH246|MATH341', 'CHEM135', 'CHEM136|CHEM132', 'PHYS161|PHYS171', 'PHYS174', 'PHYS260+PHYS261|PHYS272+PHYS275', 'PHYS270+PHYS271|PHYS273'],
      note: 'The math-major sequence (MATH340, MATH341) and the physics-major sequence (PHYS171, PHYS174, PHYS272, PHYS275, PHYS273) work too.',
    },
    {
      id: 'aosc-core', title: 'Atmospheric and Oceanic Science courses', kind: 'all', minGrade: 'C-',
      items: ['AOSC200', 'AOSC201', 'AOSC358L|AOSC247', 'AOSC431', 'AOSC432', 'AOSC493', 'AOSC494', 'AOSC498'],
      note: 'Another 200-level AOSC course can stand in for AOSC200. The catalog names AOSC358L (Computing and Data Analysis); the department’s plan has AOSC247 (Scientific Programming: Python).',
    },
    { id: 'aosc-four', title: 'Four of these five (12 credits)', kind: 'pick', count: 4, minGrade: 'C-', from: FOUR },
    {
      id: 'aosc-elect', title: 'Upper-level AOSC electives (6 credits)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-',
      from: ['AOSC4xx'], exclude: REQUIRED_4XX,
      note: 'The department’s website has the list of courses that count (the fifth course from the list above counts too).',
    },
  ],

  benchmarks: [
    { by: 30, items: ['AOSC200', 'AOSC201', 'MATH140', 'MATH141', 'PHYS161|PHYS171', 'CHEM135', 'CHEM136|CHEM132'], minGrade: 'C-', note: 'Second-semester benchmark (TerpLaunch counts that as 30 credits).' },
    { by: 60, items: ['MATH241', 'MATH246', 'PHYS260+PHYS261|PHYS272+PHYS275', 'PHYS270+PHYS271|PHYS273'], minGrade: 'C-', note: 'Fourth-semester benchmark, as the department’s plan marks it. The college’s page also lists a programming course and two 400-level AOSC courses.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course required for the major. To work as a federal meteorologist (GS-1340) or oceanographer (GS-1360), choose electives with an advisor.' },
  ],

  // The department's plan starting with MATH140, with PHYS174 added (14 + 15 + 17 + 16 + 15 + 15 + 16 + 15 = 123).
  sample: [
    { label: 'Year 1 Fall', items: ['AOSC200', 'AOSC201', 'MATH140', 'ENGL101', '@SCIS'] },
    { label: 'Year 1 Spring', items: ['MATH141', 'PHYS161', 'PHYS174', 'CHEM135', 'CHEM132', '@FSOC'] },
    { label: 'Year 2 Fall', items: ['#aosc-four', 'MATH241', 'PHYS260+PHYS261', '@DSHS', '~3'] },
    { label: 'Year 2 Spring', items: ['#aosc-four', 'MATH246', 'PHYS270+PHYS271', 'AOSC247', '~3'] },
    { label: 'Year 3 Fall', items: ['AOSC431', '#aosc-four', '@DSSP', '@DSHU+SCIS', '@DVUP'] },
    { label: 'Year 3 Spring', items: ['AOSC432', '#aosc-four', '@FSPW', '@DSHS', '@DVUP|DVCC'] },
    { label: 'Year 4 Fall', items: ['AOSC493', 'AOSC494', '#aosc-elect', '@DSSP', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['AOSC498', '#aosc-elect', '@DSHU', '~3', '~3'] },
  ],
};
