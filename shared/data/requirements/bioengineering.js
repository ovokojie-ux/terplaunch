// Bioengineering, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the Clark School's graduation plan,
// read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The foundational, BIOE, biological science and breadth elective lists are on the department's website
// (bioe.umd.edu/undergraduate/electives), not in the catalog, so those slots stay open. The plan's first biological
// science elective is a 4-credit BSCI 2xx course, so it adds up to 127 credits (the catalog's template says 126).
// Gen Ed: ENES100 counts as Scholarship in Practice and ENES200 as Humanities and Big Question.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/bioengineering/bioengineering-major/';
const ELECTIVES = 'the department’s approved list (bioe.umd.edu/undergraduate/electives)';

export default {
  id: 'bioengineering',
  name: 'Bioengineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['BIOE'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Bioengineering Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Bioengineering graduation plan, Fall 2026 (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/bioe_fall_2026_gradplan_0.pdf' },
  ],
  totalCredits: 126,
  sampleCredits: 127,

  groups: [
    {
      id: 'bioe-science', title: 'Math and science', kind: 'all',
      items: ['MATH140', 'MATH141', 'MATH241', 'MATH243', 'CHEM135', 'CHEM136', 'CHEM231', 'CHEM232', 'PHYS161', 'PHYS260+PHYS261', 'BSCI331+BSCI332|BSCI330'],
      note: 'BSCI330 can stand in for BSCI331 and BSCI332.',
    },
    { id: 'bioe-eng', title: 'Engineering sciences', kind: 'all', items: ['ENES100', 'ENES102', 'ENES200'] },
    {
      id: 'bioe-core', title: 'Bioengineering courses', kind: 'all',
      items: ['BIOE120', 'BIOE121', 'BIOE221', 'BIOE232', 'BIOE241', 'BIOE246', 'BIOE331', 'BIOE340', 'BIOE372', 'BIOE457', 'BIOE485', 'BIOE486'],
    },
    { id: 'bioe-foundational', title: 'Two BIOE Foundational courses', kind: 'pick', count: 2, chooseFrom: ELECTIVES },
    { id: 'bioe-electives', title: 'Four BIOE electives', kind: 'pick', count: 4, chooseFrom: ELECTIVES },
    { id: 'bioe-bio', title: 'Two biological science electives', kind: 'pick', count: 2, chooseFrom: ELECTIVES, note: 'The plan takes a 4-credit BSCI 2xx course for the first.' },
    { id: 'bioe-breadth', title: 'A breadth elective', kind: 'pick', count: 1, chooseFrom: ELECTIVES },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 126 },
    { type: 'note', text: 'Meet with an advisor every semester. The Clark School sets minimum grades in key prerequisite courses and reviews academic benchmarks (4yearplans.umd.edu).' },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules.' },
  ],

  // The Clark School's plan (14 + 17 + 17 + 16 + 16 + 17 + 15 + 15 = 127 credits).
  sample: [
    { label: 'Year 1 Fall', items: ['ENES100', 'CHEM135', 'CHEM136', 'MATH140', 'ENGL101'] },
    { label: 'Year 1 Spring', items: ['BIOE241', 'MATH141', 'PHYS161', 'BIOE120', 'BIOE121', '@DSHS+SCIS'] },
    { label: 'Year 2 Fall', items: ['CHEM231', 'CHEM232', 'MATH241', 'MATH243', 'PHYS260+PHYS261', 'BIOE221'] },
    { label: 'Year 2 Spring', items: ['BIOE232', 'ENES102', 'BIOE246', '#bioe-bio:4', 'ENES200'] },
    { label: 'Year 3 Fall', items: ['BIOE331', 'BIOE372', 'BSCI331+BSCI332', '#bioe-foundational', '@FSOC'] },
    { label: 'Year 3 Spring', items: ['BIOE340', 'BIOE457', '#bioe-foundational', '#bioe-electives', '@DSSP'] },
    { label: 'Year 4 Fall', items: ['BIOE485', '#bioe-electives', '#bioe-electives', '#bioe-breadth', '@DSHU+DVUP'] },
    { label: 'Year 4 Spring', items: ['BIOE486', '#bioe-electives', '#bioe-bio', '@FSPW', '@DSHS+DVUP|DVCC'] },
  ],
};
