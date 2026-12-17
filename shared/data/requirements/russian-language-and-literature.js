// Russian Language and Literature, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the
// College of Arts and Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// RUSS102 covers the college's Global Engagement requirement, so the plan has no separate Global Engagement courses.
// RUSS101 and RUSS102 (6 credits each) come before the major; RUSS201 and RUSS202 are 5 credits each.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/languages-literatures-cultures/russian-language-literature/russian-language-literature-major/';
const [arhu158] = arhuGroups();
const CORE = ['RUSS201', 'RUSS202', 'RUSS301', 'RUSS302', 'RUSS401', 'RUSS402'];

export default {
  id: 'russian-language-and-literature',
  name: 'Russian Language and Literature',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['RUSS'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Russian Language and Literature Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Russian sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1Z_eMIfEE0R2R1ipjzgVF7pQcOaxzJ2vb/view' },
  ],
  totalCredits: 120,
  sampleCredits: 122,

  groups: [
    arhu158,
    // The major (40 credits)
    { id: 'russ-core', title: 'Required courses', kind: 'all', minGrade: 'C-', items: CORE, note: 'Take the language courses in order.' },
    { id: 'russ-300', title: 'One more 300-level RUSS course', kind: 'pick', count: 1, minGrade: 'C-', from: ['RUSS3xx'], exclude: CORE },
    { id: 'russ-400', title: 'One more 400-level RUSS course', kind: 'pick', count: 1, minGrade: 'C-', from: ['RUSS4xx'], exclude: CORE },
    {
      id: 'russ-upper', title: 'Two 300-400 level RUSS electives taught in Russian', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', from: ['RUSS3xx', 'RUSS4xx'], exclude: CORE,
      note: 'Check that the course is taught in Russian.',
    },
    {
      id: 'russ-electives', title: 'Two RUSS electives (any level)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', from: ['RUSS1xx', 'RUSS2xx', 'RUSS3xx', 'RUSS4xx'],
      exclude: [...CORE, 'RUSS101', 'RUSS102'],
      note: 'One 300-400 level course outside the department can count, with the advisor’s approval first.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan, with the credits it prints for the Russian language courses and 3 for the rest (4 for the
  // lab science): 122 credits. The plan puts the two RUSS electives in Year 2; few RUSS courses beyond the
  // language sequence are open to second-years, so this copy places them in Year 4.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'RUSS101', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS+DVUP', 'RUSS102'] },
    { label: 'Year 2 Fall', items: ['@DSHU', 'RUSS201', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'RUSS202', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', 'RUSS301', '#russ-300', '~3', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['@DSHS+DVUP', 'RUSS302', '#russ-upper', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', 'RUSS401', '#russ-upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['RUSS402', '#russ-400', '#russ-electives', '#russ-electives', '~3'] },
  ],
};
