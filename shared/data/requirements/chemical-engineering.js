// Chemical and Biomolecular Engineering, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog (for students
// entering Fall 2018 or later) and the Clark School's graduation plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The degree is 128 credits. The plan adds up to 125: it shows one Gen Ed course fewer than the catalog's template,
// so Year 4 Spring gets that course here. The technical elective list is on the department's website, not in the
// catalog. Gen Ed: ENES100 counts as Scholarship in Practice; the tags on the plan's Gen Ed slots show one way to
// place the Big Question and diversity courses.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/chemical-biomolecular-engineering/chemical-biomolecular-engineering-major/';

export default {
  id: 'chemical-engineering',
  name: 'Chemical and Biomolecular Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['CHBE'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Chemical and Biomolecular Engineering Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Chemical Engineering graduation plan, Fall 2021 to present (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/chemical_fall_2026_gradplan_1.pdf' },
  ],
  totalCredits: 128,
  sampleCredits: 128,

  groups: [
    {
      id: 'chbe-science', title: 'Math and science', kind: 'all',
      items: ['MATH140', 'MATH141', 'MATH241', 'MATH246', 'CHEM135', 'CHEM136', 'CHEM231', 'CHEM232', 'CHEM241', 'CHEM242', 'CHEM272', 'PHYS161', 'PHYS260+PHYS261', 'PHYS270+PHYS271', 'BIOE120'],
    },
    { id: 'chbe-bchm', title: 'Biochemistry: BCHM461 or BCHM463', kind: 'pick', count: 1, from: ['BCHM461', 'BCHM463'], note: 'BCHM461 must be followed by BCHM462, which counts as an out-of-major technical elective.' },
    { id: 'chbe-materials', title: 'CHBE457 or ENMA300', kind: 'pick', count: 1, from: ['CHBE457', 'ENMA300'] },
    {
      id: 'chbe-core', title: 'Chemical and Biomolecular Engineering courses', kind: 'all',
      items: ['ENES100', 'CHBE101', 'CHBE250', 'CHBE301', 'CHBE302', 'CHBE333', 'CHBE410', 'CHBE422', 'CHBE424', 'CHBE426', 'CHBE437', 'CHBE440', 'CHBE442', 'CHBE444', 'CHBE446'],
      note: 'Nearly all CHBE courses are offered once a year, so follow the plan’s order.',
    },
    { id: 'chbe-tech', title: 'Three technical electives', kind: 'pick', count: 3, chooseFrom: 'the department’s approved list (chbe.umd.edu/undergraduate/current; see your advisor)' },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 128 },
    { type: 'note', text: 'A 2.0 cumulative GPA. The Clark School sets minimum grades in key prerequisite courses.' },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules.' },
  ],

  // The Clark School's plan (14 + 16 + 18 + 17 + 17 + 16 + 15 + 12 = 125), plus the catalog's last Gen Ed course.
  sample: [
    { label: 'Year 1 Fall', items: ['ENES100', 'MATH140', 'CHEM135', 'CHEM136', '@DSHU+SCIS'] },
    { label: 'Year 1 Spring', items: ['CHBE101', 'MATH141', 'PHYS161', 'ENGL101', 'BIOE120'] },
    { label: 'Year 2 Fall', items: ['MATH241', 'CHEM231', 'CHEM232', 'PHYS260+PHYS261', 'CHBE250', 'CHBE301'] },
    { label: 'Year 2 Spring', items: ['MATH246', 'PHYS270+PHYS271', 'CHEM241', 'CHEM242', 'CHBE302', '@FSOC'] },
    { label: 'Year 3 Fall', items: ['CHBE410', 'CHBE422', 'CHBE440', 'CHEM272', '@FSPW', '@DSSP'] },
    { label: 'Year 3 Spring', items: ['#chbe-bchm', '#chbe-materials', 'CHBE424', 'CHBE426', 'CHBE333', '@DSHU+DVUP'] },
    { label: 'Year 4 Fall', items: ['CHBE437', 'CHBE442', 'CHBE444', '#chbe-tech', '@DSHS+SCIS'] },
    { label: 'Year 4 Spring', items: ['CHBE446', '#chbe-tech', '#chbe-tech', '@DSHS+DVUP|DVCC', '@any'] },
  ],
};
