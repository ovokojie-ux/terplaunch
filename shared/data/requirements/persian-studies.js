// Persian Studies, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts
// and Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// PERS104 covers the college's Global Engagement requirement, so the plan has no separate Global Engagement courses.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/languages-literatures-cultures/persian-studies/persian-studies-major/';
const [arhu158] = arhuGroups();
const FOUNDATION = ['PERS251', 'PERS252', 'PERS283', 'PERS371'];
const ELECTIVES = ['PERS280', 'PERS298*', 'PERS299', 'PERS301', 'PERS302', 'PERS311', 'PERS312', 'PERS353', 'PERS385', 'PERS386', 'PERS399', 'PERS405', 'PERS406', 'PERS498*'];

export default {
  id: 'persian-studies',
  name: 'Persian Studies',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['PERS'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Persian Studies Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Persian Studies sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1oulxmIQPz-P4OVNev8Vz1UTs5iFtNuzZ/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,

  groups: [
    arhu158,
    // The major (36 credits)
    { id: 'pers-core', title: 'Core language sequence (12 credits)', kind: 'all', minGrade: 'C-', items: ['PERS103', 'PERS104', 'PERS201', 'PERS202'], note: 'Talk to the Persian advisor about placement first.' },
    { id: 'pers-foundation', title: 'Three foundation courses', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', from: FOUNDATION, note: 'Substitutions need the undergraduate advisor’s approval; the list is updated regularly.' },
    { id: 'pers-electives', title: 'Five electives (15 credits)', kind: 'pick', count: 5, credits: 15, minGrade: 'C-', from: ELECTIVES },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'At least 15 of the major’s 36 credits at the 300-400 level.' },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints no credits; with 3 per course and 4 for the lab science, it adds up to 121.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '#arhu-158', 'PERS103', 'PERS251'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS', 'PERS104', '~3'] },
    { label: 'Year 2 Fall', items: ['@DSHS+SCIS', '@DSHU+DVUP', 'PERS201', 'PERS283', '~3'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', '@DSHS+DVUP', 'PERS202', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', 'PERS301', '~3:upper', '~3:upper', '~3'] },
    { label: 'Year 3 Spring', items: ['PERS302', 'PERS371', '~3:upper', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', 'PERS311', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['PERS312', '#pers-electives', '~3:upper', '~3', '~3'] },
  ],
};
