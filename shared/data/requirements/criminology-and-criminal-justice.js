// Criminology and Criminal Justice, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the BSOS
// advising center's sample four-year plan, read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/behavioral-social-sciences/criminology-criminal-justice/criminology-criminal-justice-major/';

export default {
  id: 'criminology-and-criminal-justice',
  name: 'Criminology and Criminal Justice',
  degree: 'B.A.',
  college: 'BSOS',
  subjects: ['CCJS'],
  read: '2026-12-16',
  effective: 'Students who entered the UM system Fall 2015 or later (2026-2027 Undergraduate Catalog)',
  sources: [
    { title: 'Criminology and Criminal Justice Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'CCJS Major Checklist and Sample Four Year Plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1caSrA_xDeJw8L_eE5kU1d3xAFu2ZG8zc3QRoFKszSyQ/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  // The catalog also names MATH130 and MATH220, older numbers for MATH140 and MATH120.

  groups: [
    {
      id: 'ccjs-math', title: 'Math for the CCJS gateway', kind: 'all', minGrade: 'C-',
      items: ['MATH107|STAT100|MATH120|MATH140'],
      note: 'MATH107 or STAT100. A calculus course (MATH120 or MATH140) with C- or higher may be used instead.',
    },
    { id: 'ccjs-required', title: 'Required CCJS courses', kind: 'all', minGrade: 'C-', items: ['CCJS100', 'CCJS105', 'CCJS200', 'CCJS230', 'CCJS300'] },
    { id: 'ccjs-justice', title: 'Two criminal justice courses', kind: 'pick', count: 2, minGrade: 'C-', from: ['CCJS340', 'CCJS345', 'CCJS342'] },
    { id: 'ccjs-theory', title: 'One criminology and theory course', kind: 'pick', count: 1, minGrade: 'C-', from: ['CCJS450', 'CCJS451', 'CCJS454'] },
    {
      id: 'ccjs-choice', title: 'Two CCJS courses of choice', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', from: ['CCJS1xx', 'CCJS2xx', 'CCJS3xx', 'CCJS4xx'],
      note: 'Any CCJS course not already used for a requirement (for example CCJS325 or CCJS360). One independent study (up to 3 credits) and one internship (up to 3 credits) can count.',
    },
    {
      id: 'ccjs-choice-400', title: 'Two 400-level CCJS courses of choice', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', from: ['CCJS4xx'],
      note: 'Two of your four CCJS courses of choice must be at the 400 level.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'courseCount', title: '36 credits of CCJS courses', match: ['CCJS1xx', 'CCJS2xx', 'CCJS3xx', 'CCJS4xx'], minCourses: 12, minCredits: 36 },
    { type: 'note', text: 'C- or higher in every course for the major, and a 2.0 average across your CCJS courses.' },
    { type: 'note', text: 'The department enforces every prerequisite and does not add students to closed courses.' },
    { type: 'note', text: '15 of your final 30 credits at the 300-400 level; at least 30 credits at UMD.' },
  ],

  // BSOS advising's sample plan (16 + 15 + 16 + 15 + 15 + 15 + 15 + 13 = 120 credits). Starred Distributive Studies
  // courses there may also be Big Question (SCIS) courses; the +SCIS tags show one way to place the two needed.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH107|STAT100|MATH120|MATH140:3', 'CCJS100', '@DSHU+SCIS', '~3', 'UNIV100|BSOS361:1'] },
    { label: 'Year 1 Spring', items: ['CCJS105', 'CCJS200', '@FSOC', '~3', '~3'] },
    { label: 'Year 2 Fall', items: ['CCJS230', '@DSHU', '@DSNL:4', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['CCJS300', '@DSNS', '@DVUP', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['#ccjs-justice', '#ccjs-choice', '@FSPW', '~3', '~3'] },
    { label: 'Year 3 Spring', items: ['#ccjs-choice', '@DVUP|DVCC', '@DSSP+SCIS', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['#ccjs-justice', '#ccjs-theory', '~3:upper', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['#ccjs-choice-400', '#ccjs-choice-400', '~3', '~3', '~1'] },
  ],
};
