// Philosophy, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog names the areas (logic, history of philosophy, value theory, metaphysics and epistemology) but not
// which courses count for each; that's the department's call, so those slots stay open. The level requirements
// (four courses at the 300 level or above, two of them 400-level) are filled with real PHIL courses.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/philosophy/philosophy-major/';
const DEPT = 'the Philosophy department’s list for this area (ask a Philosophy advisor)';

export default {
  id: 'philosophy',
  name: 'Philosophy',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['PHIL'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Philosophy Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Philosophy sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1kH1bnxhyH-0GSKpI-WH_4SgdmDLdlJTt/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,

  groups: [
    ...arhuGroups(),
    // The major: 12 PHIL courses, 36 credits
    { id: 'phil-logic', title: 'One course in logic (any level)', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: DEPT },
    { id: 'phil-history', title: 'Two courses in the history of pre-twentieth-century philosophy (200 level or above)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', chooseFrom: DEPT },
    { id: 'phil-value', title: 'Two courses in value theory: ethics, aesthetics, political philosophy (200 level or above)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', chooseFrom: DEPT },
    { id: 'phil-meta', title: 'Two courses in metaphysics or epistemology, including philosophy of science, mind and religion (200 level or above)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', chooseFrom: DEPT },
    { id: 'phil-400', title: 'Two 400-level PHIL courses', kind: 'pick', count: 2, minGrade: 'C-', from: ['PHIL4xx'] },
    { id: 'phil-upper', title: 'Two more 300-400 level PHIL courses', kind: 'pick', count: 2, minGrade: 'C-', from: ['PHIL3xx', 'PHIL4xx'], exclude: ['PHIL386'] },
    { id: 'phil-elective', title: 'One more PHIL course', kind: 'pick', count: 1, minGrade: 'C-', from: ['PHIL1xx', 'PHIL2xx', 'PHIL3xx', 'PHIL4xx'] },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: '12 PHIL courses, at least 36 credits. An area course at the 300-400 level also counts toward the four upper-level courses, which frees a slot for another PHIL course.' },
    { type: 'note', text: 'Up to 3 credits of the PHIL386 internship can count. Up to 9 credits from outside PHIL, with the department’s approval.' },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 average across them.' },
  ],

  // The college's plan. It prints no credits; with 3 per course and 4 for the lab science, it adds up to 121. Its
  // PHIL slots are matched to the areas here; any order works as long as the areas and levels are met.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '~3', '#phil-history', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSHU+SCIS', '@DSHS+DVUP', '@FSAR', '#phil-logic', '~3'] },
    { label: 'Year 2 Fall', items: ['@DSNS', '@DSHU+DVUP', '@FSOC', '#phil-history', '#arhu-global'] },
    { label: 'Year 2 Spring', items: ['@DSNL:4', '@DSSP', '~3', '#phil-meta', '#arhu-global'] },
    { label: 'Year 3 Fall', items: ['#phil-value', '#phil-value', '~3', '~3:upper', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['@DSHS+SCIS', '#phil-elective', '~3:upper', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '#phil-meta', '#phil-upper', '#phil-400', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['@DSSP', '#phil-upper', '#phil-400', '~3', '~3'] },
  ],
};
