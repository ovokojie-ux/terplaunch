// Management, B.S. (Robert H. Smith School of Business). Copied by hand from the Smith School's own documents,
// read Dec 7, 2026. Format: see shared/data/requirements/index.js.
export default {
  id: 'management',
  name: 'Management',
  degree: 'B.S.',
  college: 'BMGT',
  subjects: ['BMGT'],
  read: '2026-12-07',
  effective: 'Fall 2017 (Smith School curriculum checklist 0503G)',
  sources: [
    { title: 'Management (0503G) Curriculum Checklist, Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1aXgUG9-pd0wBVQa43N_YGdVC9dfjYCeS/view' },
    { title: 'Business Four Year Academic Plan (Management), Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1cIEAr3Z1SeiOrHHL8CnM5NuwoyTQEJqo/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  // Named by the source but not in Testudo (Fall 2026, Spring 2027). Kept as written.
  unverified: {
    COMM100: 'Listed by Smith as an Oral Communication option; no such course in Testudo.',
    BMGT469: 'Short-term study abroad course listed by Smith; not offered in Fall 2026 or Spring 2027.',
  },
  // BMGT468 is a lettered topics course in Testudo (BMGT468A, 468J...). The checklist also names MATH130
  // and MATH220, older numbers for MATH140 and MATH120.

  groups: [
    {
      id: 'mgmt-gateway', title: 'Gateway courses', kind: 'all', minGrade: 'C-',
      items: ['MATH120|MATH136|MATH140', 'BMGT220', 'BMGT230|BMGT231'],
    },
    {
      id: 'mgmt-lower-core', title: 'Smith School lower-level core', kind: 'all', minGrade: 'C-',
      items: ['BMGT110', 'BMGT221', 'ECON200', 'ECON201', 'COMM100|COMM107|COMM200'],
      note: 'BMGT110 is required for students who enter Smith as freshmen; transfer students are encouraged but not required to take it. Any Gen Ed Oral Communication course can replace COMM100/107/200.',
    },
    {
      id: 'mgmt-upper-core', title: 'Smith School upper-level core', kind: 'all', minGrade: 'C-',
      items: ['BMGT301', 'BMGT340', 'BMGT350', 'BMGT364', 'BMGT367', 'BMGT380', 'BMGT495'],
    },
    { id: 'mgmt-major', title: 'Management required courses', kind: 'all', minGrade: 'C-', items: ['BMGT362', 'BMGT363'] },
    {
      id: 'mgmt-electives', title: 'Four management electives (12 credits)', kind: 'pick', count: 4, minGrade: 'C-',
      from: ['BMGT360', 'BMGT366', 'BMGT461', 'BMGT463', 'BMGT466', 'BMGT468*', 'BMGT469'],
      limits: [{ from: ['BMGT468*', 'BMGT469'], max: 2, title: 'At most 6 credits of BMGT468 and BMGT469 combined' }],
    },
    {
      id: 'mgmt-writing', title: 'Professional Writing', kind: 'all',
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

  // The Smith School's four-year plan (15 + 16 + 16 + 16 + 15 + 15 + 15 + 12 = 120 credits).
  // As in the other Smith plans, two Distributive Studies courses must also be Big Question (SCIS) courses and the
  // diversity courses come from Distributive Studies courses; the +SCIS and +DV tags show one way to place them.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120|MATH140|MATH136:3', 'ECON200', 'BMGT110', '~3'] },
    { label: 'Year 1 Spring', items: ['ECON201', 'BMGT230', 'COMM100|COMM107|COMM200', '@DSNS', '~3', '~1'] },
    { label: 'Year 2 Fall', items: ['BMGT220', '@DSNL:4', '@DSHU+SCIS+DVUP', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['BMGT221', '@DSHU+SCIS', '@DSSP+DVUP|DVCC', 'BMGT367', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['BMGT362', 'BMGT301', 'BMGT340', 'BMGT350', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['BMGT363', 'BMGT364', '#mgmt-writing', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['#mgmt-electives', '#mgmt-electives', 'BMGT380', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['#mgmt-electives', '#mgmt-electives', 'BMGT495', '~3:upper'] },
  ],
};
