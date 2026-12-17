// Biochemistry, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog, the Chemistry and Biochemistry
// department's comparison of sample plans (effective Fall 2026) and its benchmark sheet (updated Jan. 2024), read
// Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog asks for 6 credits of approved biology courses without listing them; the plan shows a lower-level BSCI
// course (4 credits) and an upper-level one (3), so those slots stay open. Gen Ed is listed as "Gen Ed (3)" or "(6)";
// the tags show one way to place it, and the slots the major's own courses already cover are "any Gen Ed you still
// need". The benchmark sheet predates BSCI180, so its BSCI171 is shown as BSCI171 or BSCI180.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/computer-mathematical-natural-sciences/chemistry-biochemistry/biochemistry-major/';
const BENCH_NOTE = 'Direct-admit students finish these by their third semester in the major (first review) and fifth semester (second review); transfer students by entry and their second semester. Transfer students can use CHEM132 in place of CHEM177.';

export default {
  id: 'biochemistry',
  name: 'Biochemistry',
  degree: 'B.S.',
  college: 'CMNS',
  subjects: ['BCHM', 'CHEM'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Biochemistry Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'CHEM (B.S./B.A.) and BCHM (B.S.) comparison of sample plans, Fall 2026 (PDF)', url: 'https://chem.umd.edu/sites/default/files/undergrad/chembiochbachelorprograms-f26_v2.pdf' },
    { title: 'Benchmarks and LEP requirements, Chemistry and Biochemistry (PDF)', url: 'https://chem.umd.edu/sites/default/files/CHEM-BCHM-Benchmarks-01-2024_0.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 122,

  groups: [
    { id: 'bchm-lower', title: 'Lower-level chemistry', kind: 'all', minGrade: 'C-', items: ['UNIV100', 'CHEM146|CHEM131', 'CHEM177', 'CHEM237', 'CHEM247', 'CHEM276', 'CHEM277'], note: 'CHEM131 can stand in for CHEM146.' },
    {
      id: 'bchm-support', title: 'Supporting courses', kind: 'all', items: ['BSCI170', 'BSCI180|BSCI171', 'PHYS161', 'PHYS260+PHYS261', 'MATH140', 'MATH141', 'MATH241'],
      note: 'A 2.0 average across the supporting courses. Take MATH241 before Physical Chemistry if you can.',
    },
    { id: 'bchm-upper', title: 'Upper-level chemistry and biochemistry', kind: 'all', minGrade: 'C-', items: ['CHEM395', 'CHEM425', 'CHEM481+CHEM483', 'BCHM461', 'BCHM462', 'BCHM464', 'BCHM465', 'BCHM485'] },
    { id: 'bchm-bio', title: 'Approved biology courses (6 credits)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', chooseFrom: 'the department’s approved biology courses (the plan has one lower-level and one upper-level BSCI course; ask the undergraduate office)' },
  ],

  benchmarks: [
    { by: 45, minGrade: 'C-', items: ['MATH140', 'MATH141', 'CHEM131|CHEM146|CHEM135', 'CHEM132|CHEM177', 'CHEM231+CHEM232|CHEM237'], note: `First benchmark review (45 credits). ${BENCH_NOTE}` },
    {
      by: 75, minGrade: 'C-',
      items: ['MATH140', 'MATH141', 'BSCI170', 'BSCI171|BSCI180', 'CHEM131|CHEM146|CHEM135', 'CHEM132|CHEM177', 'CHEM231+CHEM232|CHEM237', 'CHEM241+CHEM242|CHEM247', 'CHEM271|CHEM276', 'CHEM272|CHEM277', 'PHYS141|PHYS161|PHYS171'],
      note: `Second benchmark review (75 credits). Taking CHEM272 instead of CHEM277 means one more upper-level CHEM credit. ${BENCH_NOTE}`,
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Biochemistry is a Limited Enrollment Program: keep at least a 2.0 GPA, and only one gateway course can be repeated (lep.umd.edu).' },
  ],

  // The department's plan (16 + 14 + 15 + 16 + 15 + 15 + 16 + 15 = 122 credits).
  sample: [
    { label: 'Year 1 Fall', items: ['CHEM146', 'CHEM177', 'MATH140', 'ENGL101', 'UNIV100', '@FSOC'] },
    { label: 'Year 1 Spring', items: ['CHEM237', 'BSCI170', 'MATH141', '@DSHS+SCIS'] },
    { label: 'Year 2 Fall', items: ['CHEM247', 'PHYS161', 'BSCI180', 'MATH241', '@DSHU+SCIS'] },
    { label: 'Year 2 Spring', items: ['CHEM276', 'CHEM277', 'PHYS260+PHYS261', '#bchm-bio:4', '@DSHS+DVUP'] },
    { label: 'Year 3 Fall', items: ['BCHM461', 'CHEM481', '#bchm-bio', '@DSHU+DVUP|DVCC', '~3'] },
    { label: 'Year 3 Spring', items: ['BCHM485', 'CHEM483', 'CHEM395', '@FSPW', '@DSSP', '@any'] },
    { label: 'Year 4 Fall', items: ['BCHM462', 'CHEM425', '@DSSP', '@any', '~3'] },
    { label: 'Year 4 Spring', items: ['BCHM465', 'BCHM464', '@any', '@any', '~3'] },
  ],
};
