// Chemistry, B.S. and B.A. Copied by hand from the 2026-2027 Undergraduate Catalog, the department's comparison of
// sample plans (effective Fall 2026) and its benchmark sheet (updated Jan. 2024), read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plans list Gen Ed as "Gen Ed (3)" or "(6)"; the tags here show one way to place them, and the four Gen Ed
// slots the major's own courses already cover are left as "any Gen Ed you still need". The benchmark sheet predates
// BSCI180, so its BSCI171 is shown as BSCI171 or BSCI180.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/computer-mathematical-natural-sciences/chemistry-biochemistry/chemistry-major/';
const UL = ['CHEM3xx', 'CHEM4xx', 'BCHM4xx'];
const REQUIRED_UL = ['CHEM395', 'CHEM401', 'CHEM425', 'CHEM480', 'CHEM481', 'CHEM482', 'CHEM483', 'CHEM484', 'BCHM461'];
const UL_NOTE = 'From the department’s approved list, for example BCHM461 or BCHM463, CHEM403, CHEM433, CHEM441, CHEM460 or CHEM498 (the Undergraduate Office has the full list).';
const BENCH_NOTE = 'Direct-admit students finish these by their third semester in the major (first review) and fifth semester (second review); transfer students by entry and their second semester. Transfer students can use CHEM132 in place of CHEM177.';

// B.A.: the department's plan (15 + 14 + 14 + 18 + 15 + 16 + 15 + 15 = 122 credits).
const BA = [
  { label: 'Year 1 Fall', items: ['CHEM131', 'CHEM132', 'MATH135', 'ENGL101', 'UNIV100', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['CHEM237', 'MATH136', 'BSCI170', '@DSHS+SCIS'] },
  { label: 'Year 2 Fall', items: ['CHEM247', 'PHYS131', '@DSHU+SCIS', '@DSHS+DVUP'] },
  { label: 'Year 2 Spring', items: ['CHEM271', 'CHEM277', 'PHYS132', '@DSHU+DVUP|DVCC', '~3', '~3'] },
  { label: 'Year 3 Fall', items: ['CHEM480', 'BCHM461', '@DSSP', '~3', '~3'] },
  { label: 'Year 3 Spring', items: ['#chem-ul-ba', 'CHEM395', '@FSPW', '@DSSP', '~3', '~3'] },
  { label: 'Year 4 Fall', items: ['BCHM477', '@any', '@any', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['CHEM401', '@any', '@any', '~3', '~3'] },
];

export default {
  id: 'chemistry',
  name: 'Chemistry',
  degree: 'B.A. or B.S.',
  college: 'CMNS',
  subjects: ['CHEM', 'BCHM'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Chemistry Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'CHEM (B.S./B.A.) and BCHM (B.S.) comparison of sample plans, Fall 2026 (PDF)', url: 'https://chem.umd.edu/sites/default/files/undergrad/chembiochbachelorprograms-f26_v2.pdf' },
    { title: 'Benchmarks and LEP requirements, Chemistry and Biochemistry (PDF)', url: 'https://chem.umd.edu/sites/default/files/CHEM-BCHM-Benchmarks-01-2024_0.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  options: [
    { id: 'bs', name: 'B.S.', default: true },
    { id: 'ba', name: 'B.A.', sample: BA, sampleCredits: 122 },
  ],

  groups: [
    // B.S.
    {
      id: 'chem-bs-lower', title: 'Lower-level chemistry', kind: 'all', option: 'bs', minGrade: 'C-',
      items: ['CHEM146|CHEM131', 'CHEM177', 'CHEM237', 'CHEM247', 'CHEM276', 'CHEM277'], note: 'CHEM131 can stand in for CHEM146.',
    },
    { id: 'chem-bs-support', title: 'Supporting courses', kind: 'all', option: 'bs', items: ['BSCI170', 'BSCI180|BSCI171', 'PHYS161', 'PHYS260+PHYS261', 'MATH140', 'MATH141', 'MATH241'], note: 'A 2.0 average across the supporting courses.' },
    { id: 'chem-bs-upper', title: 'Upper-level chemistry', kind: 'all', option: 'bs', minGrade: 'C-', items: ['CHEM395', 'CHEM425', 'CHEM481+CHEM483', 'CHEM401', 'CHEM482+CHEM484'] },
    { id: 'chem-ul-bs', title: 'Upper-level CHEM or BCHM electives (6 credits)', kind: 'pick', credits: 6, option: 'bs', minGrade: 'C-', from: UL, exclude: REQUIRED_UL, note: UL_NOTE },

    // B.A.
    {
      id: 'chem-ba-lower', title: 'Lower-level chemistry', kind: 'all', option: 'ba', minGrade: 'C-',
      items: ['CHEM146|CHEM131', 'CHEM237', 'CHEM247', 'CHEM276|CHEM271', 'CHEM177+CHEM272|CHEM132+CHEM277'],
      note: 'Four credits of general chemistry labs: CHEM177 with CHEM272, or CHEM132 with CHEM277. CHEM131 can stand in for CHEM146.',
    },
    { id: 'chem-ba-support', title: 'Supporting courses', kind: 'all', option: 'ba', items: ['MATH135', 'MATH136', 'PHYS131', 'PHYS132', 'BSCI170'], note: 'A 2.0 average across the supporting courses.' },
    { id: 'chem-ba-upper', title: 'Upper-level chemistry', kind: 'all', option: 'ba', minGrade: 'C-', items: ['CHEM395', 'CHEM401', 'BCHM461|BCHM463', 'CHEM480'], note: 'BCHM463 can stand in for BCHM461.' },
    { id: 'chem-ba-lab', title: 'An upper-level lab', kind: 'pick', count: 1, option: 'ba', minGrade: 'C-', from: ['CHEM425', 'BCHM464', 'BCHM477'] },
    { id: 'chem-ul-ba', title: 'An upper-level CHEM or BCHM elective (3 credits)', kind: 'pick', credits: 3, option: 'ba', minGrade: 'C-', from: UL, exclude: [...REQUIRED_UL, 'BCHM463', 'BCHM464', 'BCHM477'], note: UL_NOTE },
  ],

  benchmarks: [
    { by: 45, option: 'bs', minGrade: 'C-', items: ['MATH140', 'MATH141', 'CHEM131|CHEM146|CHEM135', 'CHEM132|CHEM177', 'CHEM231+CHEM232|CHEM237'], note: `First benchmark review (45 credits). ${BENCH_NOTE}` },
    {
      by: 75, option: 'bs', minGrade: 'C-',
      items: ['MATH140', 'MATH141', 'BSCI170', 'BSCI171|BSCI180', 'CHEM131|CHEM146|CHEM135', 'CHEM132|CHEM177', 'CHEM231+CHEM232|CHEM237', 'CHEM241+CHEM242|CHEM247', 'CHEM271|CHEM276', 'CHEM272|CHEM277', 'PHYS141|PHYS161|PHYS171'],
      note: `Second benchmark review (75 credits). Taking CHEM272 instead of CHEM277 means one more upper-level CHEM credit. ${BENCH_NOTE}`,
    },
    { by: 45, option: 'ba', minGrade: 'C-', items: ['MATH135+MATH136|MATH135+MATH140|MATH140+MATH141', 'CHEM131|CHEM146|CHEM135', 'CHEM132|CHEM177', 'CHEM231+CHEM232|CHEM237'], note: `First benchmark review (45 credits). ${BENCH_NOTE}` },
    {
      by: 75, option: 'ba', minGrade: 'C-',
      items: ['MATH135+MATH136|MATH135+MATH140|MATH140+MATH141', 'CHEM131|CHEM146|CHEM135', 'CHEM132|CHEM177', 'CHEM231+CHEM232|CHEM237', 'CHEM241+CHEM242|CHEM247', 'CHEM271|CHEM276', 'CHEM277|CHEM272', 'PHYS131|PHYS141|PHYS161'],
      note: `Second benchmark review (75 credits). B.A. students take CHEM177 with CHEM272, or CHEM132 with CHEM277. ${BENCH_NOTE}`,
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Chemistry is a Limited Enrollment Program: keep at least a 2.0 GPA, and only one gateway course can be repeated (lep.umd.edu). An ACS-certified B.S. needs some extra courses; ask the department.' },
  ],

  // B.S.: the department's plan (16 + 14 + 14 + 16 + 14 + 15 + 16 + 15 = 120 credits).
  sample: [
    { label: 'Year 1 Fall', items: ['CHEM146', 'CHEM177', 'MATH140', 'ENGL101', 'UNIV100', '@FSOC'] },
    { label: 'Year 1 Spring', items: ['CHEM237', 'BSCI170', 'MATH141', '@DSHS+SCIS'] },
    { label: 'Year 2 Fall', items: ['CHEM247', 'PHYS161', 'BSCI180', '@DSHU+SCIS', '@DSHS+DVUP'] },
    { label: 'Year 2 Spring', items: ['CHEM276', 'CHEM277', 'PHYS260+PHYS261', 'MATH241', '@DSHU+DVUP|DVCC'] },
    { label: 'Year 3 Fall', items: ['CHEM481', 'CHEM483', '@FSPW', '@DSSP', '~3'] },
    { label: 'Year 3 Spring', items: ['CHEM482', 'CHEM484', 'CHEM395', '@DSSP', '@any', '~3'] },
    { label: 'Year 4 Fall', items: ['CHEM425', '#chem-ul-bs', '@any', '@any', '~3'] },
    { label: 'Year 4 Spring', items: ['CHEM401', '#chem-ul-bs', '@any', '~3', '~3'] },
  ],
};
