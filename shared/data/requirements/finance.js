// Finance, B.S. (Robert H. Smith School of Business). Copied by hand from the Smith School's own documents, read Dec 4, 2026.
// Format: see shared/data/requirements/index.js.
export default {
  id: 'finance',
  name: 'Finance',
  degree: 'B.S.',
  college: 'BMGT',
  subjects: ['BMGT'],
  effective: 'Fall 2024 (Smith School curriculum checklist 0503F)',
  sources: [
    { title: 'Business Four Year Academic Plan (Finance), Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1zl__a5n-jNycoQgslANXfOQ3DfUBq1ZE/view' },
    { title: 'Finance (0503F) Curriculum Checklist, Smith School (Google Drive PDF)', url: 'https://drive.google.com/file/d/1PTKA8eUvxUleozH9EvUCamwUkKX2_5XW/view' },
  ],
  totalCredits: 120,
  // Named by the source but not in Testudo (Fall 2026, Spring 2027) or PlanetTerp. Kept as written.
  unverified: { COMM100: 'Listed by Smith as an Oral Communication option; no such course in Testudo or PlanetTerp.' },
  // Testudo lists BMGT342, 349 and 449 with an F suffix, and BMGT448 and ENGL398 as lettered topics (448X, 398A...).

  groups: [
    {
      id: 'fin-gateway', title: 'Gateway courses', kind: 'all', minGrade: 'C-',
      items: ['MATH120|MATH136|MATH140', 'BMGT220', 'BMGT230|BMGT231'],
    },
    {
      id: 'fin-lower-core', title: 'Smith School lower-level core', kind: 'all', minGrade: 'C-',
      items: ['BMGT110', 'BMGT221', 'ECON200', 'ECON201', 'COMM100|COMM107|COMM200'],
      note: 'BMGT110 is required for students who enter Smith as freshmen; transfer students are encouraged but not required to take it. Any Gen Ed Oral Communication course can replace COMM100/107/200.',
    },
    {
      id: 'fin-upper-core', title: 'Smith School upper-level core', kind: 'all', minGrade: 'C-',
      items: ['BMGT301', 'BMGT340', 'BMGT350', 'BMGT364', 'BMGT367', 'BMGT380', 'BMGT495'],
    },
    { id: 'fin-econ', title: 'Upper-level economics', kind: 'all', minGrade: 'C-', items: ['ECON330|BMGT341'] },
    { id: 'fin-major', title: 'Finance required courses', kind: 'all', minGrade: 'C-', items: ['BMGT343', 'BMGT440'] },
    {
      id: 'fin-electives', title: 'Four finance electives', kind: 'pick', count: 4, minGrade: 'C-',
      from: ['BMGT342F', 'BMGT347', 'BMGT441', 'BMGT442', 'BMGT443', 'BMGT444', 'BMGT445', 'BMGT446', 'BMGT447', 'ECON305', 'ECON325', 'ECON306', 'ECON326', 'BMGT349F', 'BMGT448*', 'BMGT449F'],
      limits: [
        { from: ['ECON305', 'ECON325', 'ECON306', 'ECON326'], max: 1, title: 'At most one intermediate economics course (ECON305/325 or ECON306/326)' },
        { from: ['BMGT349F', 'BMGT448*', 'BMGT449F'], max: 1, title: 'At most one of BMGT349, BMGT448, BMGT449' },
      ],
    },
    {
      id: 'fin-option', title: 'One finance option course', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['BMGT310', 'BMGT313', 'BMGT332', 'BMGT430', 'BMGT394H', 'ECON423'],
      note: 'BMGT394H and ECON423 are approved substitutes.',
    },
    {
      id: 'fin-writing', title: 'Professional Writing', kind: 'all',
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
  // The plan's note says two Distributive Studies courses must also be Big Question (SCIS) courses, and the
  // diversity courses (DVUP, DVUP or DVCC) come from Distributive Studies courses too; the +SCIS and +DV tags
  // show one way to place them.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120|MATH140|MATH136:3', 'ECON200', 'BMGT110', '~3'] },
    { label: 'Year 1 Spring', items: ['ECON201', 'BMGT230', 'COMM100|COMM107|COMM200', '@DSNS', '~3', '~1'] },
    { label: 'Year 2 Fall', items: ['BMGT220', '@DSNL:4', '@DSHU+SCIS+DVUP', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['BMGT221', '@DSHU+SCIS', '@DSSP+DVUP|DVCC', 'BMGT367', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['BMGT301', 'BMGT340', 'BMGT350', 'ECON330|BMGT341', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['BMGT343', 'BMGT440', 'BMGT364', '#fin-writing', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['#fin-option', '#fin-electives', '#fin-electives', 'BMGT380', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['#fin-electives', '#fin-electives', 'BMGT495', '~3:upper'] },
  ],
};
