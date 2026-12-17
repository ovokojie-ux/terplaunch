// Religions of the Ancient Middle East, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and
// the College of Arts and Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/jewish-studies/religions-ancient-middle-east-major/';
const UPPER = ['CLAS305', 'HIST320', 'HIST428R', 'JWST324', 'JWST325', 'JWST326', 'JWST430', 'JWST468', 'JWST469'];

export default {
  id: 'religions-of-the-ancient-middle-east',
  name: 'Religions of the Ancient Middle East',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['RELS', 'JWST'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Religions of the Ancient Middle East Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Religions of the Ancient Middle East sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1plP1e7d5mrA0V8gPnpWp_CcUWrDt1v_8/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  unverified: Object.fromEntries(['RELS408'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'standard', name: 'Religions of the Ancient Middle East (30 credits)', default: true },
    { id: 'language', name: 'Language track (36 credits)', adds: ['rame-language'], note: 'Six more credits of Hebrew, Arabic, Greek or another relevant language beyond the first year.' },
  ],

  groups: [
    ...arhuGroups(),
    // The major (30 credits)
    { id: 'rame-big-question', title: 'One Big Question course', kind: 'pick', count: 1, minGrade: 'C-', from: ['JWST230', 'RELS271', 'RELS273', 'RELS274'] },
    {
      id: 'rame-foundations', title: 'Three foundation courses in two or more sub-areas', kind: 'pick', count: 3, credits: 9, minGrade: 'C-',
      from: ['HIST120', 'RELS264', 'JWST225', 'JWST231', 'JWST262'],
      note: 'From at least two geographical, chronological or cultural sub-areas.',
    },
    { id: 'rame-capstone', title: 'RELS408, the capstone seminar', kind: 'pick', count: 1, minGrade: 'C-', from: ['RELS408'], note: 'Not in Testudo or PlanetTerp right now; ask the Jewish Studies office when it’s taught.' },
    { id: 'rame-upper', title: 'Four 300-400 level electives', kind: 'pick', count: 4, credits: 12, minGrade: 'C-', from: UPPER, note: 'Other courses with permission.' },
    { id: 'rame-elective', title: 'One more elective (any level)', kind: 'pick', count: 1, minGrade: 'C-', from: [...UPPER, 'HIST110'] },
    {
      id: 'rame-language', title: 'Language track: 6 credits of a relevant language beyond the first year', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: 'language',
      from: ['HEBR2xx', 'HEBR3xx', 'HEBR4xx', 'ARAB2xx', 'ARAB3xx', 'ARAB4xx', 'GREK2xx', 'GREK3xx', 'GREK4xx'],
      note: 'The first year of the language (6-12 credits, depending on the language) comes first; placing into the second year or above means only these 6 credits.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints no credits; with 3 per course and 4 for the lab science, it adds up to 121. For the
  // language track, two upper-level electives become the language courses.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@FSOC', 'RELS271', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSHS', '@DSHU+SCIS+DVUP', '@FSAR', '#rame-foundations', '~3'] },
    { label: 'Year 2 Fall', items: ['@DSNS', '#rame-foundations', '@DSHS', '~3', '#arhu-global'] },
    { label: 'Year 2 Spring', items: ['@DSNL:4', '@DSSP', '#rame-foundations', '~3', '#arhu-global'] },
    { label: 'Year 3 Fall', items: ['#rame-elective', '#rame-upper', '~3', '~3:upper', '#rame-language'] },
    { label: 'Year 3 Spring', items: ['#rame-upper', '#rame-upper', '~3:upper', '~3:upper', '#rame-language'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '#rame-capstone', '~3', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['@DSSP', '#rame-upper', '~3', '~3', '~3'] },
  ],
};
