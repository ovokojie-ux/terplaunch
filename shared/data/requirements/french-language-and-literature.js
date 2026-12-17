// French Language and Literature, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the
// College of Arts and Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// FREN203 covers the college's Global Engagement requirement, so the plan has no separate Global Engagement courses.
// FREN103 and FREN203 (4 credits each) come before the major.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/languages-literatures-cultures/french-language-literature/french-major/';
const [arhu158] = arhuGroups();

export default {
  id: 'french-language-and-literature',
  name: 'French Language and Literature',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['FREN'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'French Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'French sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/17UqV14aynMTWEgyBOex0GzaajjhDtcjc/view' },
  ],
  totalCredits: 120,
  sampleCredits: 123,

  groups: [
    arhu158,
    // The major (36 credits)
    { id: 'fren-core', title: 'Required courses', kind: 'all', minGrade: 'C-', items: ['FREN204', 'FREN250', 'FREN301', 'FREN387', 'FREN351', 'FREN352'] },
    { id: 'fren-two', title: 'Two of FREN302, 306, 312, 313 and 399', kind: 'pick', count: 2, minGrade: 'C-', from: ['FREN302', 'FREN306', 'FREN312', 'FREN313', 'FREN399'] },
    {
      id: 'fren-400', title: 'Four 400-level FREN courses', kind: 'pick', count: 4, credits: 12, minGrade: 'C-', from: ['FREN4xx'],
      note: 'In literature, linguistics, film and culture; only one may be taught in English. FREN387 comes before any 400-level course taught in French.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints no credits; with 4 for FREN103, FREN203 and the lab science and 3 for the rest, it
  // adds up to 123.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'FREN103', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', 'FREN203', '~3', '~3'] },
    { label: 'Year 2 Fall', items: ['@DSHU+SCIS+DVUP', 'FREN204', '~3', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'FREN250', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', 'FREN301', '~3', '~3', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['@DSHS+DVUP', '#fren-two', 'FREN352', 'FREN387', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', 'FREN351', '#fren-400', '#fren-400'] },
    { label: 'Year 4 Spring', items: ['#fren-400', '#fren-400', '#fren-two', '~3', '~3'] },
  ],
};
