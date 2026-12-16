// Kinesiology, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the School of Public Health's
// sample graduation plan and major checklist (7/1/2026), read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/public-health/kinesiology/kinesiology-major/';

export default {
  id: 'kinesiology',
  name: 'Kinesiology',
  degree: 'B.S.',
  college: 'SPHL',
  subjects: ['KNES'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Kinesiology Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'KNES 4 Year Plan Template and Major Checklist (School of Public Health, PDF)', url: 'https://sph.umd.edu/sites/default/files/2026-07/KNES%204%20year%20plan%20template%20and%20%20Major%20Checklist.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    {
      id: 'knes-supporting', title: 'Supporting courses', kind: 'all', minGrade: 'C-',
      items: ['BSCI170', 'BSCI180|BSCI171', 'BSCI201', 'BSCI202', 'MATH113|MATH115|MATH120|MATH140', 'STAT100'],
      note: 'Math: MATH113 or a higher course (the checklist names MATH115, MATH120 and MATH140). Statistics: STAT100 is recommended; talk with a KNES advisor about other courses.',
    },
    { id: 'knes-foundation', title: 'Foundation courses', kind: 'all', minGrade: 'C-', items: ['SPHL100', 'KNES200'] },
    {
      id: 'knes-core', title: 'KNES core', kind: 'all', minGrade: 'C-',
      items: ['KNES285', 'KNES287', 'KNES300', 'KNES350', 'KNES360', 'KNES370', 'KNES385'],
      note: 'Take them in any order once you have the prerequisites (KNES300 and KNES385 need BSCI201 and the math requirement; KNES360 needs BSCI201 and BSCI202).',
    },
    {
      id: 'knes-options', title: 'KNES upper-level option courses, 15 credits', kind: 'pick', count: 5, credits: 15, minGrade: 'C-', afterCredits: 75,
      chooseFrom: 'the approved KNES option courses (300-400 level; go.umd.edu/KNESundergrad)',
      note: 'Usually taken after 75 credits. Every option course needs one or more KNES core courses first, passed with C- or higher.',
    },
    {
      id: 'knes-activity', title: 'Four different physical activity courses', kind: 'pick', count: 4, from: ['KNES1xx'],
      note: 'All KNES physical activity courses are numbered KNES1xx; choose four different activities. Ask a KNES advisor about using a DANC course.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['KNES200'], minGrade: 'C-', note: 'Benchmark 1: by the end of your second semester in the major. Also attempt Academic Writing and Math by 30 credits and pass them with C- or higher by 60.' },
    { by: 60, items: ['BSCI202'], minGrade: 'C-', note: 'Benchmark 2: BSCI202 and three KNES core courses with C- or higher by the end of your fourth semester in the major.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or higher in every major requirement.' },
    { type: 'note', text: 'One Scholarship in Practice (DSSP) course must be outside the major and not count for any KNES requirement, options included.' },
    { type: 'note', text: '15 of your final 30 credits at the 300-400 level; at least 30 credits at UMD.' },
  ],

  // The school's sample plan for a student who starts in MATH113 (16 + 15 + 15 + 15 + 15 + 15 + 16 + 13 = 120 credits).
  sample: [
    { label: 'Year 1 Fall', items: ['MATH113', 'ENGL101', 'SPHL100', '@DSSP', '~3', 'UNIV100:1'] },
    { label: 'Year 1 Spring', items: ['BSCI170', 'KNES285', 'KNES200', '@FSOC', 'STAT100'] },
    { label: 'Year 2 Fall', items: ['BSCI180|BSCI171', 'BSCI201', 'KNES370', '@DSHU+SCIS', '~3', '~1'] },
    { label: 'Year 2 Spring', items: ['BSCI202', 'KNES287', '#knes-activity:1', '~3', '~3', '~1'] },
    { label: 'Year 3 Fall', items: ['KNES360', 'KNES350', '#knes-activity:1', '@DSSP+SCIS', '~3', '~1'] },
    { label: 'Year 3 Spring', items: ['#knes-options', 'KNES300', '#knes-activity:1', '@FSPW', '~3', '~1'] },
    { label: 'Year 4 Fall', items: ['#knes-options', '#knes-options', 'KNES385', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['#knes-options', '#knes-options', '#knes-activity:1', '~3', '~3'] },
  ],
};
