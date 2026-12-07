// Marketing, B.S. (Robert H. Smith School of Business). Copied by hand from the Smith School's own documents,
// read Dec 7, 2026. Format: see shared/data/requirements/index.js.
export default {
  id: 'marketing',
  name: 'Marketing',
  degree: 'B.S.',
  college: 'BMGT',
  subjects: ['BMGT'],
  read: '2026-12-07',
  effective: 'Fall 2023 (Smith School curriculum checklist 0503M)',
  sources: [
    { title: 'Marketing (0503M) Curriculum Checklist, Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1of7M39imwUOPjnDF-sCFJTFPauGNlP_2/view' },
    { title: 'Business Four Year Academic Plan (Marketing), Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1hSmDqUTEpGBlUSoEtWvxGsrL6_EMdo9i/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  // Named by the source but not in Testudo (Fall 2026, Spring 2027). Kept as written.
  unverified: {
    COMM100: 'Listed by Smith as an Oral Communication option; no such course in Testudo.',
    BMGT357: 'Marketing Internship, listed by Smith; not offered in Fall 2026 or Spring 2027.',
    BMGT455: 'Sales Management, listed by Smith; not offered in Fall 2026 or Spring 2027.',
  },
  // BMGT458 is a lettered topics course in Testudo (BMGT458A, 458B...). The checklist also names MATH130
  // and MATH220, older numbers for MATH140 and MATH120.

  groups: [
    {
      id: 'mkt-gateway', title: 'Gateway courses', kind: 'all', minGrade: 'C-',
      items: ['MATH120|MATH136|MATH140', 'BMGT220', 'BMGT230|BMGT231'],
    },
    {
      id: 'mkt-lower-core', title: 'Smith School lower-level core', kind: 'all', minGrade: 'C-',
      items: ['BMGT110', 'BMGT221', 'ECON200', 'ECON201', 'COMM100|COMM107|COMM200'],
      note: 'BMGT110 is required for students who enter Smith as freshmen; transfer students are encouraged but not required to take it. Any Gen Ed Oral Communication course can replace COMM100/107/200.',
    },
    {
      id: 'mkt-upper-core', title: 'Smith School upper-level core', kind: 'all', minGrade: 'C-',
      items: ['BMGT301', 'BMGT340', 'BMGT350', 'BMGT364', 'BMGT367', 'BMGT380', 'BMGT495'],
    },
    {
      id: 'mkt-major', title: 'Marketing required courses', kind: 'all', minGrade: 'C-', items: ['BMGT351', 'BMGT354', 'BMGT457'],
      note: 'BMGT351 was BMGT452 and BMGT354 was BMGT451.',
    },
    {
      id: 'mkt-electives', title: 'Three marketing electives (9 credits)', kind: 'pick', count: 3, minGrade: 'C-',
      from: ['BMGT357', 'BMGT372', 'BMGT450', 'BMGT453', 'BMGT454', 'BMGT455', 'BMGT456', 'BMGT458*', 'BMGT484'],
      limits: [
        { from: ['BMGT357'], max: 1, title: 'At most 3 credits of BMGT357 (Marketing Internship)' },
        { from: ['BMGT458*'], max: 2, title: 'At most 6 credits of BMGT458 (special topics)' },
      ],
      note: 'BMGT453 was BMGT353 and BMGT456 was BMGT352.',
    },
    {
      id: 'mkt-writing', title: 'Professional Writing', kind: 'all',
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
    { label: 'Year 3 Fall', items: ['BMGT301', 'BMGT340', 'BMGT350', '~3:upper', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['BMGT351', '#mkt-electives', 'BMGT364', '#mkt-writing', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['BMGT354', '#mkt-electives', 'BMGT380', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['BMGT457', '#mkt-electives', 'BMGT495', '~3:upper'] },
  ],
};
