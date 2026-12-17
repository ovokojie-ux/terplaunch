// Chinese, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plan has no Global Engagement courses: the Chinese language courses cover it. CHIN121 and CHIN122 come before
// the major's language sequence. CHIN305, CHIN306, EALL284 and EALL285 aren't in Testudo or PlanetTerp right now; the
// catalog says EALL284 and EALL285 are taught when HIST284 and HIST285 aren't.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/languages-literatures-cultures/chinese/chinese-major/';
const [arhu158] = arhuGroups();

export default {
  id: 'chinese',
  name: 'Chinese',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['CHIN'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Chinese Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Chinese sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1DA9AvJMUDq0Hn4oYY6xIH-u4XFD9C1lg/view' },
  ],
  totalCredits: 120,
  sampleCredits: 122,
  unverified: Object.fromEntries(['CHIN305', 'CHIN306', 'EALL284', 'EALL285'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    arhu158,
    // The major (38 credits)
    {
      id: 'chin-language', title: 'Language sequence (17 credits)', kind: 'all', minGrade: 'C-', items: ['CHIN206', 'CHIN207', 'CHIN301|CHIN305', 'CHIN302|CHIN306', 'CHIN401'],
      note: 'With the right placement level and the advisor’s approval, CHIN207 can be swapped for a 3-credit upper-level CHIN course and 1 credit of CHIN386.',
    },
    { id: 'chin-history', title: 'History and culture: East Asian Cultures I and II', kind: 'all', minGrade: 'C-', items: ['HIST284|EALL284', 'HIST285|EALL285'] },
    { id: 'chin-topics', title: 'Linguistics and literature: CHIN307, CHIN315 and CHIN441', kind: 'all', minGrade: 'C-', items: ['CHIN307', 'CHIN315', 'CHIN441'] },
    {
      id: 'chin-elective-1', title: 'One CHIN elective (200 level or above)', kind: 'pick', count: 1, minGrade: 'C-', from: ['CHIN2xx', 'CHIN3xx', 'CHIN4xx'],
      note: 'Electives need the Chinese advisor’s approval. Special topics and colloquium courses may count, depending on the topic.',
    },
    { id: 'chin-elective-2', title: 'One CHIN elective (300 level or above)', kind: 'pick', count: 1, minGrade: 'C-', from: ['CHIN3xx', 'CHIN4xx'] },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'At least 15 of the major’s 38 credits at the 300-400 level.' },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints no credits; with 4 for the 100-200 level CHIN courses and the lab science and 3 for
  // the rest, it adds up to 122.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'CHIN121', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS', 'CHIN122', 'HIST285|EALL285'] },
    { label: 'Year 2 Fall', items: ['@DSHU+DVUP', 'CHIN206', 'HIST284|EALL284', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'CHIN207', 'CHIN315', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', 'CHIN301|CHIN305', 'CHIN441', '~3', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['@DSHS', '@DSSP', 'CHIN302|CHIN306', 'CHIN307', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['@FSPW', 'CHIN401', '#chin-elective-1', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['#chin-elective-2', '~3', '~3', '~3:upper'] },
  ],
};
