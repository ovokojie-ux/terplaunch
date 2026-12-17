// Jewish Studies, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog lists the 200-level foundation courses by area, but not which 300-400 level courses belong to each core
// area; the area of emphasis is filled with 300-400 level JWST and ISRL courses, and keeping them in one area is left
// to the student and advisor.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/jewish-studies/jewish-studies-major/';
const UPPER = ['JWST3xx', 'JWST4xx', 'ISRL3xx', 'ISRL4xx'];
const ALL = ['JWST1xx', 'JWST2xx', ...UPPER, 'ISRL1xx', 'ISRL2xx'];
const CAPSTONE = ['JWST409*', 'ISRL448*'];

export default {
  id: 'jewish-studies',
  name: 'Jewish Studies',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['JWST', 'ISRL'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Jewish Studies Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Jewish Studies sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1PDQm3Yaw9ilNtPnjFPwD6U-3It5SrZ32/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  options: [
    { id: 'general', name: 'General Jewish Studies track', default: true },
    {
      id: 'language', name: 'Language Enhanced track',
      note: '6 credits of 300-400 level Hebrew or Yiddish and 9 credits in one core area, in place of the general track’s four area courses.',
      // The college's plan with the language track's five area-of-emphasis courses in place of the general track's four.
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSOC', '@DSNS', 'JWST187|JWST171', '#arhu-158'] },
        { label: 'Year 1 Spring', items: ['@FSMA', '@DSHS+SCIS', '@DSHU', '#jwst-foundations/history', '~3'] },
        { label: 'Year 2 Fall', items: ['@FSAR', '@DSHU', '@DSHS+DVUP', '#jwst-foundations/literature', '#arhu-global'] },
        { label: 'Year 2 Spring', items: ['@DSNL:4', '@DSSP', '#jwst-foundations/thought', '#jwst-area-language', '#arhu-global'] },
        { label: 'Year 3 Fall', items: ['@DSSP', '#jwst-language', '#jwst-electives', '~3', '~3:upper'] },
        { label: 'Year 3 Spring', items: ['#jwst-area-language', '@FSPW', '#jwst-language', '~3:upper', '~3:upper'] },
        { label: 'Year 4 Fall', items: ['#jwst-area-language', '#jwst-electives', '~3:upper', '~3:upper', '~3:upper'] },
        { label: 'Year 4 Spring', items: ['#jwst-capstone', '#jwst-electives', '~3:upper', '~3', '~3'] },
      ],
    },
  ],

  groups: [
    ...arhuGroups(),
    // Required of all students (15 credits)
    { id: 'jwst-big-question', title: 'Big Question course: JWST187 or JWST171', kind: 'pick', count: 1, minGrade: 'C-', from: ['JWST187', 'JWST171'] },
    {
      id: 'jwst-foundations', title: 'Three foundation courses from at least two areas', kind: 'pick', count: 3, credits: 9, minGrade: 'C-',
      areas: {
        history: ['JWST231', 'JWST233', 'JWST275', 'ISRL289*'],
        literature: ['JWST272', 'ISRL282'],
        thought: ['JWST250', 'JWST262', 'ISRL249*'],
      },
      areaTitles: { history: 'History', literature: 'Literature and/or Film', thought: 'Thought, Culture, and/or Religion' },
      areaRule: { minAreas: 2 },
    },
    { id: 'jwst-capstone', title: 'Capstone seminar: JWST409 or ISRL448', kind: 'pick', count: 1, minGrade: 'C-', from: CAPSTONE },
    // Tracks
    {
      id: 'jwst-area', title: 'General track: four 300-400 level courses in one core area', kind: 'pick', count: 4, credits: 12, minGrade: 'C-', option: 'general',
      from: UPPER, exclude: CAPSTONE, note: 'All four in one area: history; literature and film; or thought, culture and religion.',
    },
    {
      id: 'jwst-area-language', title: 'Language track: three 300-400 level courses in one core area', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: 'language',
      from: UPPER, exclude: CAPSTONE,
    },
    {
      id: 'jwst-language', title: 'Language track: 6 credits of 300-400 level Hebrew or Yiddish', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: 'language',
      from: ['HEBR3xx', 'HEBR4xx', 'YIDD3xx', 'YIDD4xx'], note: 'Other languages with the JWST advisor’s written permission.',
    },
    { id: 'jwst-electives', title: 'Three Jewish Studies electives', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', from: ALL, exclude: CAPSTONE },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan (general track). It prints no credits; with 3 per course and 4 for the lab science, it adds up
  // to 121.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSOC', '@DSNS', 'JWST187|JWST171', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@FSMA', '@DSHS+SCIS', '@DSHU', '#jwst-foundations/history', '~3'] },
    { label: 'Year 2 Fall', items: ['@FSAR', '@DSHU', '@DSHS+DVUP', '#jwst-foundations/literature', '#arhu-global'] },
    { label: 'Year 2 Spring', items: ['@DSNL:4', '@DSSP', '#jwst-foundations/thought', '#jwst-area', '#arhu-global'] },
    { label: 'Year 3 Fall', items: ['@DSSP', '#jwst-area', '#jwst-electives', '~3', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['#jwst-area', '@FSPW', '~3', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['#jwst-area', '#jwst-electives', '~3:upper', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['#jwst-capstone', '#jwst-electives', '~3:upper', '~3', '~3'] },
  ],
};
