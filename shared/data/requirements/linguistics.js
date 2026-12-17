// Linguistics, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's two sample four-year plans (Language track, Grammars and Cognition track),
// read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The Language track's 12 credits must be language courses (not literature or culture) in one language, and the
// Cognition track's two electives need the linguistics advisor's approval, so those slots stay open. The Language
// track's plan has no Global Engagement courses: its language courses cover it.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/linguistics/linguistics-major/';
const TWO_OF = ['LING312', 'LING322', 'LING320', 'LING410', 'LING440', 'LING444'];
const [arhu158, arhuGlobal] = arhuGroups();

export default {
  id: 'linguistics',
  name: 'Linguistics',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['LING'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Linguistics Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Linguistics sample four-year plan, Language track (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1N4Sf-yodBQvBImqf8enLGN1g3ookBpCy/view' },
    { title: 'Linguistics sample four-year plan, Grammars and Cognition track (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1KT5gd9SfMR4YB1Kh_S3P9-yCgpQmBBRG/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  unverified: Object.fromEntries(['LING440', 'LING444'].map(c => [c, 'In the catalog’s list; not in Testudo for Fall 2026 or Spring 2027, and not in PlanetTerp.'])),
  options: [
    { id: 'language', name: 'Language track', default: true, note: '12 credits of language courses in one language, at least 3 of them at the 200 level or above.' },
    {
      id: 'cognition', name: 'Grammars and Cognition track',
      note: 'PHIL170, Philosophy of Language, and two approved electives in LING, PSYC, HESP, PHIL or CMSC.',
      // The Grammars and Cognition track's own plan (121 credits with 3 per course and 4 for the lab science).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'LING200', 'PHIL170', '#arhu-158'] },
        { label: 'Year 1 Spring', items: ['@DSHS+SCIS+DVUP', 'LING240', '@FSOC', '~3', '~3'] },
        { label: 'Year 2 Fall', items: ['LING311', 'LING321', '@DSNS', '#arhu-global', '~3'] },
        { label: 'Year 2 Spring', items: ['#ling-two', 'LING350|PHIL360', '@DSSP', '#arhu-global', '~3'] },
        { label: 'Year 3 Fall', items: ['#ling-two', '@DSNL:4', '@DSHU+SCIS+DVUP', '~3', '~3'] },
        { label: 'Year 3 Spring', items: ['#ling-cog-electives', '#ling-electives', '#ling-electives', '~3', '~3'] },
        { label: 'Year 4 Fall', items: ['#ling-electives', '@FSPW', '~3:upper', '~3:upper', '~3'] },
        { label: 'Year 4 Spring', items: ['#ling-cog-electives', '@DSSP', '~3:upper', '~3', '~3'] },
      ],
    },
  ],

  groups: [
    arhu158,
    { ...arhuGlobal, option: 'cognition' },
    // The major (39 credits)
    { id: 'ling-core', title: 'Core: LING200, LING240, LING311 and LING321', kind: 'all', minGrade: 'C-', items: ['LING200', 'LING240', 'LING311', 'LING321'], note: 'LING200 then LING240 come before every other major course.' },
    { id: 'ling-cog-core', title: 'Cognition track: PHIL170 and Philosophy of Language', kind: 'all', minGrade: 'C-', option: 'cognition', items: ['PHIL170', 'LING350|PHIL360'] },
    { id: 'ling-two', title: 'Two of LING312, 320, 322, 410, 440 and 444', kind: 'pick', count: 2, minGrade: 'C-', from: TWO_OF },
    {
      id: 'ling-electives', title: 'Three 300-400 level LING electives', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', from: ['LING3xx', 'LING4xx'],
      exclude: ['LING311', 'LING321'],
      note: 'No more than one independent study or lab course (3 credits).',
    },
    {
      id: 'ling-language', title: 'Language track: 12 credits of one language', kind: 'pick', count: 4, credits: 12, minGrade: 'C-', option: 'language',
      chooseFrom: 'courses that teach one language itself (not its history, literature or culture); at least 3 credits at the 200 level or above',
    },
    {
      id: 'ling-cog-electives', title: 'Cognition track: two approved electives in LING, PSYC, HESP, PHIL or CMSC', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: 'cognition',
      chooseFrom: 'courses the linguistics advisor approves',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'A course counts for only one part of the major. Upper-level LING courses beyond LING311 and LING321 are usually taught once a year; check Testudo.' },
    { type: 'note', text: 'C- or higher in every major course and its prerequisites, and a 2.0 GPA in the major.' },
  ],

  // The Language track's plan (121 credits with 3 per course and 4 for the lab science).
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '#ling-language', 'LING200', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['LING240', '#ling-language', '@FSOC', '@FSAR', '~3'] },
    { label: 'Year 2 Fall', items: ['LING311', 'LING321', '#ling-language', '@DSNS', '~3'] },
    { label: 'Year 2 Spring', items: ['#ling-two', '#ling-language', '@DSSP', '@DSHS+SCIS+DVUP', '~3'] },
    { label: 'Year 3 Fall', items: ['#ling-two', '@DSNL:4', '@DSHU+SCIS+DVUP', '~3', '~3'] },
    { label: 'Year 3 Spring', items: ['#ling-electives', '#ling-electives', '~3:upper', '~3:upper', '~3'] },
    { label: 'Year 4 Fall', items: ['#ling-electives', '@FSPW', '~3:upper', '~3:upper', '~3'] },
    { label: 'Year 4 Spring', items: ['@DSSP', '~3:upper', '~3:upper', '~3', '~3'] },
  ],
};
