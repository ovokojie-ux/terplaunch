// Classics, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's three sample four-year plans (Latin, Latin and Greek, Classical Humanities),
// read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// In the Latin tracks, language courses cover the college's Global Engagement requirement. The beginning courses
// (LATN101, LATN102, GREK101, GREK102) are in the plans but count toward the major only as the second language in
// Latin and Greek. Upper-level Latin and Greek courses rotate (LATN488 topics, for example), so check Testudo for
// what's taught each semester.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/classical-languages-literature/classics-major/';
const [arhu158, arhuGlobal] = arhuGroups();
const LEVELS = ['1xx', '2xx', '3xx', '4xx'];
const CLASSICAL = ['CLAS', 'LATN', 'GREK'];
const any = (subjects, levels) => subjects.flatMap(s => levels.map(l => s + l));

export default {
  id: 'classics',
  name: 'Classics',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: CLASSICAL,
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Classics Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Classics sample four-year plan, Latin (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1XOy6bx6sHIZ2Hkse1JrH1PCCMuFAFiKi/view' },
    { title: 'Classics sample four-year plan, Latin and Greek (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1Go4fyz59qBM5GgDt7xvqJXxnuWw3b3WO/view' },
    { title: 'Classics sample four-year plan, Classical Humanities (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/18tFM357KN3rEkZqtASqHL4ZDB-z-2EYt/view' },
  ],
  totalCredits: 120,
  sampleCredits: 124,
  options: [
    { id: 'latin', name: 'Option A: Latin', default: true },
    {
      id: 'latin-greek', name: 'Option B: Latin and Greek',
      note: '18 credits in one language and 12 in the other (the second language’s beginning courses count), plus 9 supporting credits.',
      // The Latin and Greek plan, with Latin first (16 + 16 + 17 + 16 + 17 + 15 + 15 + 15 = 127 credits; the beginning
      // and intermediate language courses are 4).
      sampleCredits: 127,
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'CLAS170', 'LATN101', '#arhu-158'] },
        { label: 'Year 1 Spring', items: ['LATN102', '#clas-support', '@FSOC', '@FSAR', '@DSHU+DVUP'] },
        { label: 'Year 2 Fall', items: ['LATN201', 'GREK101', '#clas-support', '@DSHS+SCIS', '@DSNS'] },
        { label: 'Year 2 Spring', items: ['#clas-primary', 'GREK102', '@DSHS', '@DSSP', '~3'] },
        { label: 'Year 3 Fall', items: ['#clas-primary', 'GREK201', '@DSNL:4', '~3', '~3:upper'] },
        { label: 'Year 3 Spring', items: ['#clas-primary', '#clas-primary', '~3', '~3:upper', '~3:upper'] },
        { label: 'Year 4 Fall', items: ['#clas-primary', '@FSPW', '~3', '~3:upper', '~3:upper'] },
        { label: 'Year 4 Spring', items: ['~3:upper', '@DSSP+DVUP', '~3:upper', '~3', '~3'] },
      ],
    },
    {
      id: 'humanities', name: 'Option C: Classics in Translation (Classical Humanities)',
      note: '12 credits of 100-200 level courses and eight 300-400 level courses, four in CLAS including the CLAS409 capstone.',
      // The Classical Humanities plan (121 credits with 3 per course and 4 for the lab science).
      sampleCredits: 121,
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'CLAS170', '#clas-found-clas', '#arhu-158'] },
        { label: 'Year 1 Spring', items: ['#clas-found-more', '@DSNS', '@FSOC', '@FSAR', '~3'] },
        { label: 'Year 2 Fall', items: ['#clas-found-more', '#clas-adv-clas', '@DSHU+DVUP', '#arhu-global', '~3'] },
        { label: 'Year 2 Spring', items: ['#clas-adv-clas', '@DSHS+SCIS', '@DSSP', '#arhu-global', '~3'] },
        { label: 'Year 3 Fall', items: ['#clas-adv-clas', '#clas-adv-more', '@DSNL:4', '@DSHS+DVUP', '~3'] },
        { label: 'Year 3 Spring', items: ['#clas-409', '#clas-adv-more', '~3', '~3', '~3:upper'] },
        { label: 'Year 4 Fall', items: ['#clas-adv-more', '@FSPW', '~3', '~3:upper', '~3:upper'] },
        { label: 'Year 4 Spring', items: ['#clas-adv-more', '@DSSP', '~3:upper', '~3', '~3'] },
      ],
    },
  ],

  groups: [
    arhu158,
    { ...arhuGlobal, option: 'humanities' },
    // Option A: Latin (39-42 credits)
    { id: 'clas-409', title: 'CLAS409, Classics Capstone Seminar (junior or senior year)', kind: 'pick', count: 1, minGrade: 'C-', option: 'humanities', from: ['CLAS409*'] },
    { id: 'latn-400', title: '12 credits of 400-level LATN', kind: 'pick', count: 4, credits: 12, minGrade: 'C-', option: 'latin', from: ['LATN4xx'] },
    { id: 'latn-mid', title: '18 credits of 200-300 level LATN', kind: 'pick', count: 6, credits: 18, minGrade: 'C-', option: 'latin', from: ['LATN2xx', 'LATN3xx'] },
    // Option B: Latin and Greek (39 credits)
    {
      id: 'clas-primary', title: 'Primary language: 18 credits of LATN (or of GREK)', kind: 'pick', credits: 18, minGrade: 'C-', option: 'latin-greek',
      from: ['LATN2xx', 'LATN3xx', 'LATN4xx', 'GREK2xx', 'GREK3xx', 'GREK4xx'], sameDept: true,
    },
    {
      id: 'clas-secondary', title: 'Second language: 12 credits of GREK (or of LATN)', kind: 'pick', credits: 12, minGrade: 'C-', option: 'latin-greek',
      from: any(['GREK', 'LATN'], LEVELS), sameDept: true,
      note: 'With no earlier training, the second language’s beginning courses count.',
    },
    {
      id: 'clas-support', title: 'Supporting courses: CLAS, GREK or a related field such as HIST or ARTH', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: ['latin', 'latin-greek'],
      from: any(['CLAS', 'GREK', 'HIST', 'ARTH'], LEVELS),
      note: 'For example CLAS170, HIST110, and a 300-400 level course in Greek or Roman history. In Option A, up to 12 credits.',
    },
    // Option C: Classical Humanities (36 credits)
    { id: 'clas-found-clas', title: 'Two 100-200 level CLAS courses', kind: 'pick', count: 2, minGrade: 'C-', option: 'humanities', from: any(['CLAS'], ['1xx', '2xx']) },
    {
      id: 'clas-found-more', title: 'Two more 100-200 level courses in CLAS, LATN or GREK', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: 'humanities',
      from: any(CLASSICAL, ['1xx', '2xx']),
      note: 'The beginning Latin or Greek sequence taken here covers the foundation courses. Without a language, four courses in English translation, at least two in CLAS.',
    },
    { id: 'clas-adv-clas', title: 'Three more 300-400 level CLAS courses', kind: 'pick', count: 3, minGrade: 'C-', option: 'humanities', from: ['CLAS3xx', 'CLAS4xx'], exclude: ['CLAS409*'] },
    {
      id: 'clas-adv-more', title: 'Four more 300-400 level courses on the classical world', kind: 'pick', count: 4, credits: 12, minGrade: 'C-', option: 'humanities',
      from: any(['CLAS', 'LATN', 'GREK', 'HIST', 'ARTH'], ['3xx', '4xx']),
      note: 'Work with your advisor on a focus: myth and religion, literature in its historical context, visual and material culture, or classical reception. LATN201 or GREK201 may count as one.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The Latin plan (16 + 16 + 17 + 15 + 15 + 15 + 15 + 15 = 124 credits; the Latin courses through LATN201 are 4).
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'CLAS170', 'LATN101', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['LATN102', '@FSOC', '@FSAR', '@DSHU+DVUP', '~3'] },
    { label: 'Year 2 Fall', items: ['LATN201', '@DSHS+SCIS', '@DSNL:4', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['#clas-support', '#latn-mid', '@DSHS+DVUP', '@DSSP', '~3:upper'] },
    { label: 'Year 3 Fall', items: ['#latn-mid', '#latn-mid', '@DSNS', '~3:upper', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['#latn-mid', '#latn-400', '#clas-support', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['#latn-mid', '#latn-400', '@FSPW', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['#latn-400', '#latn-400', '@DSSP', '~3', '~3'] },
  ],
};
