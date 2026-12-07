// Accounting, B.S. (Robert H. Smith School of Business), both tracks. Copied by hand from the Smith School's own
// documents, read Dec 7, 2026. Format: see shared/data/requirements/index.js.
const ADVISORY_LIST = ['BMGT311', 'BMGT313', 'BMGT323', 'BMGT410', 'BMGT411', 'BMGT417', 'BMGT422', 'BMGT423', 'BMGT424', 'BMGT428*'];

export default {
  id: 'accounting',
  name: 'Accounting',
  degree: 'B.S.',
  college: 'BMGT',
  subjects: ['BMGT'],
  read: '2026-12-07',
  effective: 'Fall 2024 (Smith School curriculum checklists 0503A and the Advisory track)',
  sources: [
    { title: 'Accounting: Public Accounting (CPA) Track, Curriculum Checklist 0503A, Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1jfNXQkyh1MekPbTe0ObZ_ia-_QgTCu3a/view' },
    { title: 'Business Four Year Academic Plan (Accounting: Public Accounting/CPA Track), Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1v8e3iCQbtn6j90NkhcQaLFNfkuG7uIaw/view' },
    { title: 'Accounting: Business and Accounting Advisory Track, Curriculum Checklist, Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1lul_RQfaaeX0G0FE2ROooAVc84KqcbN_/view' },
    { title: 'Business Four Year Academic Plan (Accounting: Business and Accounting Advisory Track), Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1sxnwZal5e80gvW6AjavevxGAFvDS1Y_N/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  // Named by the source but not in Testudo (Fall 2026, Spring 2027). Kept as written.
  unverified: {
    COMM100: 'Listed by Smith as an Oral Communication option; no such course in Testudo.',
    BMGT424: 'Advanced Accounting, listed by Smith; not offered in Fall 2026 or Spring 2027.',
  },
  // The checklists also name MATH130 and MATH220, older numbers for MATH140 and MATH120. BMGT428 is a lettered
  // topics course in Testudo (BMGT428J, 428L, 428M...).

  options: [
    { id: 'cpa', name: 'Public Accounting (CPA) track', default: true },
    {
      id: 'advisory', name: 'Business and Accounting Advisory track',
      // The Advisory track's own four-year plan (15 + 16 + 16 + 16 + 15 + 15 + 15 + 12 = 120 credits).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120|MATH140|MATH136:3', 'ECON200', 'BMGT110', '~3'] },
        { label: 'Year 1 Spring', items: ['ECON201', 'BMGT230', 'COMM100|COMM107|COMM200', '@DSNS', '~3', '~1'] },
        { label: 'Year 2 Fall', items: ['BMGT220', '@DSNL:4', '@DSHU+SCIS+DVUP', '~3', '~3'] },
        { label: 'Year 2 Spring', items: ['BMGT221', '@DSHU+SCIS', '@DSSP+DVUP|DVCC', 'BMGT367', '~3', '~3'] },
        { label: 'Year 3 Fall', items: ['BMGT310', 'BMGT321', 'BMGT301', 'BMGT340', '~3:upper'] },
        { label: 'Year 3 Spring', items: ['BMGT326', 'BMGT350', 'BMGT364', '#acct-writing', '~3:upper'] },
        { label: 'Year 4 Fall', items: ['#acct-adv-two', 'BMGT380', '~3:upper', '~3:upper', '~3:upper'] },
        { label: 'Year 4 Spring', items: ['#acct-adv-two', '#acct-adv-one', 'BMGT495', '~3:upper'] },
      ],
    },
  ],

  groups: [
    {
      id: 'acct-gateway', title: 'Gateway courses', kind: 'all', minGrade: 'C-',
      items: ['MATH120|MATH136|MATH140', 'BMGT220', 'BMGT230|BMGT231'],
    },
    {
      id: 'acct-lower-core', title: 'Smith School lower-level core', kind: 'all', minGrade: 'C-',
      items: ['BMGT110', 'BMGT221', 'ECON200', 'ECON201', 'COMM100|COMM107|COMM200'],
      note: 'BMGT110 is required for students who enter Smith as freshmen; transfer students are encouraged but not required to take it. Any Gen Ed Oral Communication course can replace COMM100/107/200.',
    },
    {
      id: 'acct-upper-core', title: 'Smith School upper-level core', kind: 'all', minGrade: 'C-',
      items: ['BMGT301', 'BMGT340', 'BMGT350', 'BMGT364', 'BMGT367', 'BMGT380', 'BMGT495'],
    },
    { id: 'acct-major', title: 'Accounting required courses', kind: 'all', minGrade: 'C-', items: ['BMGT310', 'BMGT321', 'BMGT326'] },
    { id: 'acct-cpa', title: 'CPA track required courses', kind: 'all', minGrade: 'C-', option: 'cpa', items: ['BMGT311', 'BMGT323', 'BMGT411', 'BMGT422'] },
    {
      id: 'acct-cpa-option', title: 'One CPA track option course', kind: 'pick', count: 1, minGrade: 'C-', option: 'cpa',
      from: ['BMGT313', 'BMGT410', 'BMGT417', 'BMGT423', 'BMGT424', 'BMGT428*'],
    },
    {
      id: 'acct-adv-two', title: 'Two accounting courses (6 credits)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: 'advisory',
      from: ADVISORY_LIST,
    },
    {
      id: 'acct-adv-one', title: 'One more business or accounting course', kind: 'pick', count: 1, minGrade: 'C-', option: 'advisory',
      from: ['BMGT362', 'BMGT372', 'BMGT385', 'BMGT392', 'BMGT402', 'BMGT440', 'BMGT454', 'BMGT461', ...ADVISORY_LIST],
      note: 'Or one more accounting course not already counted above.',
    },
    {
      id: 'acct-writing', title: 'Professional Writing', kind: 'all',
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

  // The CPA track's four-year plan (15 + 16 + 16 + 16 + 15 + 15 + 15 + 12 = 120 credits). As in Finance, two
  // Distributive Studies courses must also be Big Question (SCIS) courses, and the diversity courses come from
  // Distributive Studies courses; the +SCIS and +DV tags show one way to place them.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120|MATH140|MATH136:3', 'ECON200', 'BMGT110', '~3'] },
    { label: 'Year 1 Spring', items: ['ECON201', 'BMGT230', 'COMM100|COMM107|COMM200', '@DSNS', '~3', '~1'] },
    { label: 'Year 2 Fall', items: ['BMGT220', '@DSNL:4', '@DSHU+SCIS+DVUP', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['BMGT221', '@DSHU+SCIS', '@DSSP+DVUP|DVCC', 'BMGT367', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['BMGT310', 'BMGT321', 'BMGT301', 'BMGT340', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['BMGT311', 'BMGT323', 'BMGT350', 'BMGT364', '#acct-writing'] },
    { label: 'Year 4 Fall', items: ['BMGT326', 'BMGT422', 'BMGT380', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['BMGT411', '#acct-cpa-option', 'BMGT495', '~3:upper'] },
  ],
};
