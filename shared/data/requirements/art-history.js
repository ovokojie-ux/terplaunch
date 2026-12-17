// Art History, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog asks for seven 300-400 level ARTH courses (one of them ARTH488) and three supporting courses; the
// college's plan shows six ARTH courses and four supporting slots. The catalog is what's checked, so one of the plan's
// upper-level electives is the seventh ARTH course and its fourth supporting slot is an upper-level elective.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/art-history-archaeology/art-history-major/';

export default {
  id: 'art-history',
  name: 'Art History',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['ARTH'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Art History Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Art History sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1bXaa5dhAxm54n7XLoYOmgO7Drnt3PYXV/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,

  groups: [
    ...arhuGroups(),
    // The major (42 credits)
    { id: 'arth-studio', title: 'ARTT100 or ARTT110', kind: 'all', minGrade: 'C-', items: ['ARTT100|ARTT110'] },
    { id: 'arth-200', title: 'Three 200-level ARTH courses', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', from: ['ARTH2xx'], note: 'One may be a Big Question (I-series) course. No more than 3 credits of ARTH269 or ARTH289.' },
    {
      id: 'arth-488', title: 'ARTH488, the senior seminar', kind: 'pick', count: 1, minGrade: 'C-', from: ['ARTH488*'], afterCredits: 75,
      note: 'For majors with at least 75 credits and 9 credits of 300-level ARTH, or with the department’s permission.',
    },
    {
      id: 'arth-upper', title: 'Six more 300-400 level ARTH courses', kind: 'pick', count: 6, credits: 18, minGrade: 'C-', from: ['ARTH3xx', 'ARTH4xx'], exclude: ['ARTH488*'],
      limits: [{ from: ['ARTH389*'], max: 2 }],
      note: 'No more than two ARTH369 study abroad courses and two ARTH389 special courses.',
    },
    {
      id: 'arth-support', title: 'Supporting area: three 300-400 level courses outside ARTH', kind: 'pick', count: 3, credits: 9, minGrade: 'C-',
      from: ['****3xx', '****4xx'], excludeDept: ['ARTH'],
      note: 'They should hang together around one broad area related to your art history studies, and an ARTH advisor approves them.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every major and supporting course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints no credits; with 3 per course and 4 for the lab science, it adds up to 121.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', '#arhu-158', '#arth-200@DSHU+DVUP'] },
    { label: 'Year 1 Spring', items: ['@FSOC', '@DSHS', '@FSAR', '@DSHU+SCIS+DVUP', '#arth-200'] },
    { label: 'Year 2 Fall', items: ['#arhu-global', '@DSNS', 'ARTT100|ARTT110', '#arth-200', '~3'] },
    { label: 'Year 2 Spring', items: ['#arhu-global', '@DSHU', '#arth-upper', '#arth-upper', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', '#arth-support', '#arth-upper', '#arth-upper', '~3'] },
    { label: 'Year 3 Spring', items: ['@FSPW', '#arth-support', '#arth-upper', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['@DSSP', '#arth-support', '#arth-488', '#arth-upper', '~3'] },
    { label: 'Year 4 Spring', items: ['~3:upper', '~3:upper', '~3', '~3', '~3'] },
  ],
};
