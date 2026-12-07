// Information Systems, B.S. (Robert H. Smith School of Business). Copied by hand from the Smith School's own
// documents, read Dec 7, 2026. Format: see shared/data/requirements/index.js.
const LIST_A = ['BMGT400', 'BMGT401', 'BMGT404|CMSC320|DATA320', 'BMGT406|INST377', 'BMGT408*', 'BMGT485|INST453'];
const LIST_B = ['BMGT326', 'BMGT430', 'BMGT461', 'BMGT476', 'BMGT484'];

export default {
  id: 'information-systems',
  name: 'Information Systems',
  degree: 'B.S.',
  college: 'BMGT',
  subjects: ['BMGT'],
  read: '2026-12-07',
  effective: 'Spring 2025 (Smith School curriculum checklist 0702B)',
  sources: [
    { title: 'Information Systems (0702B) Curriculum Checklist, Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1dASlE6gEu4C6fvDU9svJfoRSXOVH9R6m/view' },
    { title: 'Business Four Year Academic Plan (Information Systems), Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/14WABYt_TRwLIeWZkL2P3AlmMIKObe8_4/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  // Named by the source but not in Testudo (Fall 2026, Spring 2027). Kept as written.
  unverified: { COMM100: 'Listed by Smith as an Oral Communication option; no such course in Testudo.' },
  // BMGT408 is a lettered topics course (BMGT400 and 401 used to be BMGT408V and 408E). The checklist also names
  // MATH130 and MATH220, older numbers for MATH140 and MATH120.

  groups: [
    {
      id: 'is-gateway', title: 'Gateway courses', kind: 'all', minGrade: 'C-',
      items: ['MATH120|MATH136|MATH140', 'BMGT220', 'BMGT230|BMGT231'],
    },
    {
      id: 'is-lower-core', title: 'Smith School lower-level core', kind: 'all', minGrade: 'C-',
      items: ['BMGT110', 'BMGT221', 'ECON200', 'ECON201', 'COMM100|COMM107|COMM200'],
      note: 'BMGT110 is required for students who enter Smith as freshmen; transfer students are encouraged but not required to take it. Any Gen Ed Oral Communication course can replace COMM100/107/200.',
    },
    {
      id: 'is-upper-core', title: 'Smith School upper-level core', kind: 'all', minGrade: 'C-',
      items: ['BMGT301', 'BMGT340', 'BMGT350', 'BMGT364', 'BMGT367', 'BMGT380', 'BMGT495'],
    },
    {
      id: 'is-major', title: 'Information Systems required courses', kind: 'all', minGrade: 'C-',
      items: ['BMGT302|CMSC132|INST326', 'BMGT402|CMSC424|INST327', 'BMGT403', 'BMGT407'],
      note: 'CMSC132 or INST326 can replace BMGT302; CMSC424 or INST327 can replace BMGT402.',
    },
    {
      id: 'is-list-a', title: 'One List A elective', kind: 'pick', count: 1, minGrade: 'C-', from: LIST_A,
      note: 'CMSC320 or DATA320 can replace BMGT404, INST377 can replace BMGT406, and INST453 can replace BMGT485.',
    },
    {
      id: 'is-elective', title: 'One more elective from List A or List B', kind: 'pick', count: 1, minGrade: 'C-',
      from: [...LIST_A, ...LIST_B],
      note: 'List B pairs IS with a second Smith major: BMGT326 (Accounting), BMGT430 (Finance or OM&BA), BMGT461 (Management), BMGT476 (Supply Chain) and BMGT484 (Marketing). Students thinking about the BS/MS (Plus 1) should plan these with an advisor.',
    },
    {
      id: 'is-writing', title: 'Professional Writing', kind: 'all',
      items: ['ENGL390|ENGL391|ENGL392|ENGL393|ENGL394|ENGL395|ENGL398*'],
      note: 'Smith limits Professional Writing to these ENGL courses.',
    },
  ],

  benchmarks: [
    { by: 45, items: ['MATH120|MATH136|MATH140', 'BMGT220', 'BMGT230|BMGT231'], minGrade: 'C-', note: 'AP, IB and dual-enrollment credits do not count toward the 45.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'upperLevelCredits', min: 58, title: '58 upper-level (300-400) credits' },
    { type: 'deptCredits', dept: 'BMGT', min: 45, title: '45 credits of BMGT courses' },
    { type: 'note', text: 'At most 62 lower-level credits count toward the 120.' },
    { type: 'note', text: 'C- or higher in every Smith required course, and a 2.0 average across them.' },
    { type: 'note', text: 'Half of your BMGT credits and your last 30 credits at UMD.' },
  ],

  // The Smith School's four-year plan, "Early BMGT301 Option" (15 + 16 + 16 + 16 + 15 + 15 + 15 + 12 = 120 credits).
  // As in the other Smith plans, two Distributive Studies courses must also be Big Question (SCIS) courses and the
  // diversity courses come from Distributive Studies courses; the +SCIS and +DV tags show one way to place them.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120|MATH140|MATH136:3', 'ECON200', 'BMGT110', '~3'] },
    { label: 'Year 1 Spring', items: ['ECON201', 'BMGT230', 'COMM100|COMM107|COMM200', '@DSNS', '~3', 'BMGT367'] },
    { label: 'Year 2 Fall', items: ['BMGT220', 'BMGT301', '@DSNL:4', '@DSHU+SCIS+DVUP', '~3'] },
    { label: 'Year 2 Spring', items: ['BMGT221', '~1', 'BMGT302', '@DSSP+DVUP|DVCC', '@DSHU+SCIS', '~3'] },
    { label: 'Year 3 Fall', items: ['BMGT340', 'BMGT350', 'BMGT402', '~3', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['BMGT364', '~3', '#is-writing', '#is-list-a', 'BMGT495'] },
    { label: 'Year 4 Fall', items: ['BMGT380', 'BMGT403', '#is-elective', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['BMGT407', '~3:upper', '~3:upper', '~3:upper'] },
  ],
};
