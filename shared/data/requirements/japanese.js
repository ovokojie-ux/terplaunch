// Japanese, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The Japanese courses through JAPN302 are 6 credits each. JAPN102 covers the college's Global Engagement requirement,
// so the plan has no separate Global Engagement courses.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/languages-literatures-cultures/japanese/japanese-major/';
const [arhu158] = arhuGroups();
const LIT = ['JAPN314', 'JAPN315', 'JAPN316', 'JAPN325', 'JAPN424', 'JAPN425', 'JAPN498*'];
const LING = ['JAPN421', 'JAPN422', 'JAPN428', 'JAPN438'];
const GENERAL = ['JAPN311', 'JAPN401', 'JAPN402', 'JAPN407', 'EALL300'];

export default {
  id: 'japanese',
  name: 'Japanese',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['JAPN'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Japanese Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Japanese sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1NkCebF68ZokYba325f7rASFoEz-XZTbX/view' },
  ],
  totalCredits: 120,
  sampleCredits: 124,
  unverified: { JAPN316: 'In the catalog’s literature list; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.' },

  groups: [
    arhu158,
    // The major (42 credits)
    { id: 'japn-language', title: 'Language: JAPN201, JAPN202, JAPN301 and JAPN302 (6 credits each)', kind: 'all', minGrade: 'C-', items: ['JAPN201', 'JAPN202', 'JAPN301', 'JAPN302'], note: 'Take them in order, with C- or higher to move on.' },
    {
      id: 'japn-history', title: 'Civilization and history: HIST284 and HIST483, or HIST285 and HIST482', kind: 'all', minGrade: 'C-',
      items: ['HIST284+HIST483|HIST285+HIST482'],
    },
    { id: 'japn-lit', title: 'One literature or cultural studies course', kind: 'pick', count: 1, minGrade: 'C-', from: LIT },
    { id: 'japn-ling', title: 'One Japanese linguistics course', kind: 'pick', count: 1, minGrade: 'C-', from: LING },
    {
      id: 'japn-electives', title: 'Two more electives', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', from: [...GENERAL, ...LIT, ...LING],
      note: 'Relevant 300-400 level History and Art History courses can count too, with the advisor’s approval.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints 6 credits for each Japanese language course; with 3 for the rest and 4 for the lab
  // science, it adds up to 124. It shows both history pairs "or an elective"; this copy takes HIST284 and HIST483.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'HIST284', 'JAPN101', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS', 'JAPN102'] },
    { label: 'Year 2 Fall', items: ['@DSHU+SCIS', 'JAPN201', '@DSHS+DVUP', '~3'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', '~3', 'JAPN202'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', 'JAPN301', '~3:upper', '~3'] },
    { label: 'Year 3 Spring', items: ['JAPN302', 'HIST483', '~3', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', '#japn-lit', '#japn-electives', '~3'] },
    { label: 'Year 4 Spring', items: ['#japn-ling', '#japn-electives', '~3:upper', '~3', '~3'] },
  ],
};
