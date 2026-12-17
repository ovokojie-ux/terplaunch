// German Studies, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// GERS203 covers the college's Global Engagement requirement, so the plan has no separate Global Engagement courses.
// GERS103 and GERS203 (4 credits each) are the major's prerequisites.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/languages-literatures-cultures/germanic-studies/german-studies-major/';
const [arhu158] = arhuGroups();
const LANGUAGE = ['GERS315', 'GERS319*', 'GERS402', 'GERS419*', 'GERS473'];
const LITERATURE = ['GERS320', 'GERS322', 'GERS331', 'GERS436', 'GERS439*', 'GERS442', 'GERS443', 'GERS444', 'GERS458*'];
const CULTURE = ['GERS356', 'GERS399*', 'GERS441', 'GERS449*', 'GERS489*'];
const IN_ENGLISH = ['GERS255', 'GERS289*', 'GERS299*', 'GERS339*', 'GERS349*', 'GERS367', 'GERS383', 'GERS385', 'GERS389*'];

export default {
  id: 'german-studies',
  name: 'German Studies',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['GERS'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'German Studies Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'German Studies sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1hDoLft_mRqAwKEzh2voKvNnt32zj761n/view' },
  ],
  totalCredits: 120,
  sampleCredits: 123,
  unverified: Object.fromEntries(['GERS331', 'GERS441', 'GERS443', 'GERS444', 'GERS473'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    arhu158,
    // The major (36 credits)
    { id: 'gers-core', title: 'Core language sequence', kind: 'all', minGrade: 'C-', items: ['GERS204', 'GERS301', 'GERS302'] },
    { id: 'gers-language', title: 'Two language courses (300-400 level)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', from: LANGUAGE },
    { id: 'gers-literature', title: 'Two literature courses (300-400 level)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', from: LITERATURE },
    { id: 'gers-culture', title: 'Two culture courses (300-400 level)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', from: CULTURE },
    {
      id: 'gers-electives', title: 'Three 200-400 level GERS electives', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', from: ['GERS2xx', 'GERS3xx', 'GERS4xx'],
      exclude: ['GERS203', 'GERS204', 'GERS301', 'GERS302'],
      note: 'The courses taught in English (GERS255, 289, 299, 339, 349, 367, 383, 385, 389) count here.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'No more than 9 of the 36 major credits taught in English; with the advisor’s approval, 6 of those may be outside the department.' },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints no credits; with 4 for GERS103, GERS203 and the lab science and 3 for the rest, it
  // adds up to 123.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'GERS103', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS+DVUP', 'GERS203', '~3'] },
    { label: 'Year 2 Fall', items: ['@DSHU', 'GERS204', '~3', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'GERS301', '#gers-electives', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', 'GERS302', '#gers-electives', '~3', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['@DSHS+DVUP', '#gers-culture', '#gers-literature', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', '#gers-language', '#gers-culture', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['#gers-language', '#gers-literature', '#gers-electives', '~3', '~3'] },
  ],
};
