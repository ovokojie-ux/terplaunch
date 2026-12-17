// American Studies, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts
// and Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The Americanist Foundation list and the suggested Focus Areas are on the department's site, not in the catalog, so
// the foundation slots stay open. A Focus Area is four 300-400 level courses in one other department (or an approved
// minor); the plan builder keeps them in one subject.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/american-studies/american-studies-major/';

export default {
  id: 'american-studies',
  name: 'American Studies',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['AMST'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'American Studies Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'American Studies sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1nOsCTmVM4dhwKglqMEblqO2pCujWAY_I/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,

  groups: [
    ...arhuGroups(),
    // The major (42 credits)
    { id: 'amst-core', title: 'AMST101, AMST340 and AMST450', kind: 'all', minGrade: 'C-', items: ['AMST101', 'AMST340', 'AMST450'], note: 'AMST340 comes before AMST450, the senior thesis seminar.' },
    { id: 'amst-lower', title: 'One more 100-200 level AMST course', kind: 'pick', count: 1, minGrade: 'C-', from: ['AMST1xx', 'AMST2xx'], exclude: ['AMST101'] },
    {
      id: 'amst-foundation', title: 'Two Americanist Foundation courses', kind: 'pick', count: 2, credits: 6, minGrade: 'C-',
      chooseFrom: 'the department’s list of approved 100-200 level courses in AASP, ARTH, ENGL, HIST, SOCY, WMST and other departments (amst.umd.edu)',
    },
    { id: 'amst-upper', title: 'Four 300-400 level AMST courses', kind: 'pick', count: 4, credits: 12, minGrade: 'C-', from: ['AMST3xx', 'AMST4xx'], exclude: ['AMST340', 'AMST450'] },
    {
      id: 'amst-focus', title: 'Focus Area: four 300-400 level courses in one other department', kind: 'pick', count: 4, credits: 12, minGrade: 'C-',
      from: ['****3xx', '****4xx'], excludeDept: ['AMST'], sameDept: true,
      note: 'Or an approved minor. The department’s site suggests Focus Areas; check yours with an advisor.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'At least 12 of the major’s 300-400 level credits at the 400 level.' },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints no credits; with 3 per course and 4 for the lab science, it adds up to 121. AMST101
  // is Humanities and Understanding Plural Societies; AMST450 is the second Scholarship in Practice.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', '#arhu-158', 'AMST101'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '~3', '~3', '#amst-foundation'] },
    { label: 'Year 2 Fall', items: ['@FSOC', '@DSHU+SCIS+DVUP', '~3', '#arhu-global', '#amst-lower'] },
    { label: 'Year 2 Spring', items: ['@DSSP', '~3', '~3', '#arhu-global', '#amst-foundation'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', '~3', '~3', '#amst-upper', '#amst-focus'] },
    { label: 'Year 3 Spring', items: ['@DSHS', '@FSPW', '~3', '#amst-focus', '#amst-upper'] },
    { label: 'Year 4 Fall', items: ['~3:upper', '~3:upper', '#amst-upper', '#amst-focus', 'AMST340'] },
    { label: 'Year 4 Spring', items: ['~3', '~3', '#amst-upper', '#amst-focus', 'AMST450'] },
  ],
};
