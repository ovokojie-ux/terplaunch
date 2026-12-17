// Italian Studies, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// ITAL203 (or ITAL122) covers the college's Global Engagement requirement, so the plan has no separate Global
// Engagement courses. ITAL103 and ITAL203 (4 credits each) are the major's prerequisites. Each 400-level course comes
// with a 1-credit ITAL478 colloquium.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/languages-literatures-cultures/italian-studies/italian-studies-major/';
const [arhu158] = arhuGroups();

export default {
  id: 'italian-studies',
  name: 'Italian Studies',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['ITAL'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Italian Studies Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Italian Studies sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1DTZOYr6ZR0khHL4nxetKE9C1NGiK6_uu/view' },
  ],
  totalCredits: 120,
  sampleCredits: 126,

  groups: [
    arhu158,
    // The major (36 credits)
    { id: 'ital-core', title: 'Core courses', kind: 'all', minGrade: 'C-', items: ['ITAL204', 'ITAL207', 'ITAL252|ITAL261', 'ITAL301', 'ITAL311', 'ITAL401', 'ITAL361', 'ITAL362'] },
    { id: 'ital-400', title: 'Three more 400-level ITAL courses', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', from: ['ITAL4xx'], exclude: ['ITAL401', 'ITAL478*'] },
    { id: 'ital-478', title: 'An ITAL478 colloquium (1 credit) with each of them', kind: 'pick', count: 3, credits: 3, minGrade: 'C-', from: ['ITAL478*'] },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints no credits; with 4 for ITAL103, ITAL203 and the lab science, 1 for each ITAL478
  // and 3 for the rest, it adds up to 126. It offers ITAL121 and ITAL122 as an accelerated start; this copy takes
  // ITAL103 and ITAL203, and ITAL252 in Year 2 Fall (ITAL261 is the other choice).
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'ITAL103', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS+DVUP', 'ITAL203', '~3'] },
    { label: 'Year 2 Fall', items: ['@DSHU', 'ITAL204', 'ITAL252|ITAL261', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'ITAL207', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', 'ITAL301', 'ITAL361', '~3', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['@DSHS+DVUP', 'ITAL311', 'ITAL362', '~3', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', 'ITAL401', '#ital-400', '#ital-478:1', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['#ital-400', '#ital-478:1', '#ital-400', '#ital-478:1', '~3', '~3', '~3'] },
  ],
};
