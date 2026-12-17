// Arabic Studies, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// ARAB102 covers the college's Global Engagement requirement, so the plan has no separate Global Engagement courses.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/languages-literatures-cultures/arabic-studies/arabic-studies-major/';
const [arhu158] = arhuGroups();
const FOUNDATION = ['ARAB190', 'ARAB317', 'ARAB222', 'ARAB322', 'ARAB225', 'ARAB325'];
const OPTIONAL = ['ARAB206', 'ARAB207', 'ARAB250', 'ARAB398*', 'ARAB401', 'ARAB410', 'ARAB499*', 'ARAB386'];

export default {
  id: 'arabic-studies',
  name: 'Arabic Studies',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['ARAB'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Arabic Studies Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Arabic Studies sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/11biF06jxlkxYZ8_71AWJ7ZzpcEx-an7g/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,

  groups: [
    arhu158,
    // The major (36 credits)
    { id: 'arab-core', title: 'Core language sequence (18 credits)', kind: 'all', minGrade: 'C-', items: ['ARAB101', 'ARAB102', 'ARAB201', 'ARAB202', 'ARAB301', 'ARAB302'] },
    { id: 'arab-foundation', title: 'Three foundation electives', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', from: FOUNDATION, note: 'Other ARAB courses can count with the undergraduate advisor’s written approval.' },
    {
      id: 'arab-electives', title: 'Three more electives (foundation or optional)', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', from: [...FOUNDATION, ...OPTIONAL],
      note: 'Optional electives: at most 9 credits, with at least one course taught in Arabic. Some Middle Eastern Studies courses in other departments can count with the advisor’s approval.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'At least 12 of the major’s credits at the 300-400 level. A placement above ARAB101 replaces the core courses you skip, with the advisor’s written approval.' },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints no credits; with 3 per course and 4 for the lab science, it adds up to 121.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '#arab-electives', 'ARAB101', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS', 'ARAB102', '@FSOC'] },
    { label: 'Year 2 Fall', items: ['@DSNL:4', '@DSHS+SCIS', 'ARAB201', 'ARAB222', '~3'] },
    { label: 'Year 2 Spring', items: ['@DSHU+DVUP', '@DSSP', '@DSHS+DVUP', 'ARAB202', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSSP', 'ARAB301', 'ARAB325', '~3', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['@FSPW', 'ARAB302', 'ARAB317', '~3', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['#arab-electives', '~3', '~3:upper', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['#arab-electives', '~3:upper', '~3', '~3', '~3'] },
  ],
};
