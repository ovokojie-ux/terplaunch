// Romance Languages, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts
// and Humanities pages) and the college's three sample four-year plans (French and Italian, French and Spanish,
// Italian and Spanish), read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plans start each language where a student with some high school study would; the intermediate language courses
// (FREN203, ITAL203, SPAN203 and the like) cover the college's Global Engagement requirement. ITAL351 and ITAL352
// aren't in Testudo or PlanetTerp right now.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/languages-literatures-cultures/romance-languages/romance-languages-major/';
const [arhu158] = arhuGroups();
const FRENCH = ['fi', 'fs'];
const ITALIAN = ['fi', 'is'];
const SPANISH = ['fs', 'is'];

export default {
  id: 'romance-languages',
  name: 'Romance Languages',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['FREN', 'ITAL', 'SPAN'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Romance Languages Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Romance Languages sample four-year plan, French and Italian (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1pq1N0dC_-cPZvjmFrqsry1L4FWk0saAN/view' },
    { title: 'Romance Languages sample four-year plan, French and Spanish (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1CYxEmtRxdG4Boj0l2VNZ9_IiBkUSyRTB/view' },
    { title: 'Romance Languages sample four-year plan, Italian and Spanish (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1nL-g2PQXdXaw7Zs4gDP8g8w0Np5suauD/view' },
  ],
  totalCredits: 120,
  sampleCredits: 127,
  options: [
    { id: 'fi', name: 'French and Italian', default: true },
    {
      id: 'fs', name: 'French and Spanish', sampleCredits: 123,
      // The French and Spanish plan (3 per course, 4 for FREN103, FREN203 and the lab science).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'SPAN204', '#arhu-158'] },
        { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', 'FREN103', 'SPAN207', '~3'] },
        { label: 'Year 2 Fall', items: ['FREN203', 'SPAN301', '~3', '~3', '~3'] },
        { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'FREN204', 'SPAN303', '~3'] },
        { label: 'Year 3 Fall', items: ['@DSNL:4', 'FREN250', '#roml-span-survey', '@DSHU+SCIS+DVUP', '~3'] },
        { label: 'Year 3 Spring', items: ['@DSHS+DVUP', 'FREN301', '#roml-span-400', '#roml-span-survey', '~3'] },
        { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', 'FREN351', '#roml-fren-400', '#roml-span-400'] },
        { label: 'Year 4 Spring', items: ['FREN352', '#roml-fren-400', '#roml-extra', '~3', '~3'] },
      ],
    },
    {
      id: 'is', name: 'Italian and Spanish',
      // The Italian and Spanish plan (3 per course, 4 for ITAL203, SPAN203 and the lab science, 1 for each ITAL478).
      // The plan leaves out SPAN301, which the catalog requires, so it takes a Year 3 Spring elective here. The plan's
      // fourth Italian 400-level course is the major's extra 4xx course (its colloquium is the '~1'); its "ITAL 4xx or SPAN 4xx" in Year 4 Spring
      // is one more than the catalog asks for, so it's an upper-level elective here.
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'ITAL203', '#arhu-158'] },
        { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', 'ITAL204', 'SPAN203', '~3'] },
        { label: 'Year 2 Fall', items: ['@FSOC', 'ITAL207', 'SPAN204', '~3', '~3'] },
        { label: 'Year 2 Spring', items: ['@DSSP', 'SPAN207', 'ITAL301', '~3', '~3'] },
        { label: 'Year 3 Fall', items: ['@DSNL:4', '#roml-ital-300', '#roml-ital-400', '#roml-ital-478:1', '~3', '~3'] },
        { label: 'Year 3 Spring', items: ['@DSHS+DVUP', '#roml-ital-400', '#roml-ital-478:1', 'SPAN303', 'SPAN301', '@DSHU+SCIS+DVUP'] },
        { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', '#roml-ital-400', '#roml-ital-478:1', '#roml-extra', '~1', '#roml-span-survey'] },
        { label: 'Year 4 Spring', items: ['~3:upper', '#roml-span-survey', '#roml-span-400', '#roml-span-400', '~3'] },
      ],
    },
  ],

  groups: [
    arhu158,
    // French (21 credits)
    { id: 'roml-fren', title: 'French: FREN204, 250, 301, 351 and 352', kind: 'all', minGrade: 'C-', option: FRENCH, items: ['FREN204', 'FREN250', 'FREN301', 'FREN351', 'FREN352'] },
    { id: 'roml-fren-400', title: 'French: two 400-level literature or civilization courses', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: FRENCH, from: ['FREN4xx'] },
    // Italian (21 credits)
    { id: 'roml-ital', title: 'Italian: ITAL207 and ITAL301', kind: 'all', minGrade: 'C-', option: ITALIAN, items: ['ITAL207', 'ITAL301'] },
    { id: 'roml-ital-300', title: 'Italian: one 300-level literature or culture course', kind: 'pick', count: 1, minGrade: 'C-', option: ITALIAN, from: ['ITAL351', 'ITAL352', 'ITAL361', 'ITAL362'] },
    { id: 'roml-ital-400', title: 'Italian: three 400-level literature or civilization courses', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: ITALIAN, from: ['ITAL4xx'], exclude: ['ITAL478*'] },
    { id: 'roml-ital-478', title: 'Italian: an ITAL478 colloquium (1 credit) with each of them', kind: 'pick', count: 3, credits: 3, minGrade: 'C-', option: ITALIAN, from: ['ITAL478*'] },
    // Spanish (21 credits)
    { id: 'roml-span', title: 'Spanish: SPAN207, SPAN301 and SPAN303', kind: 'all', minGrade: 'C-', option: SPANISH, items: ['SPAN207', 'SPAN301', 'SPAN303'] },
    {
      id: 'roml-span-survey', title: 'Spanish: two survey courses from one option (SPAN331-333 or SPAN361-363)', kind: 'pick', count: 2, minGrade: 'C-', option: SPANISH,
      areas: { spain: ['SPAN331', 'SPAN332', 'SPAN333'], latam: ['SPAN361', 'SPAN362', 'SPAN363'] },
      areaTitles: { spain: 'Option I: Spain', latam: 'Option II: Latin America' },
      areaRule: { only: 1 },
    },
    { id: 'roml-span-400', title: 'Spanish: two 400-level literature or civilization courses', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: SPANISH, from: ['SPAN4xx'] },
    // Both
    {
      id: 'roml-extra', title: 'One more 400-level course in either language', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['FREN4xx', 'ITAL4xx', 'SPAN4xx'], exclude: ['ITAL478*'],
      note: 'In Italian, with its 1-credit ITAL478 colloquium.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'Take each language’s courses in order. C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The French and Italian plan (3 per course, 4 for ITAL103, ITAL203, FREN203 and the lab science, 1 for each
  // ITAL478). The plan's ITAL103 and ITAL203 can be ITAL121 and ITAL122 instead.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'FREN203', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', 'FREN204', 'ITAL103', '~3'] },
    { label: 'Year 2 Fall', items: ['ITAL203', 'FREN250', '~3', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'ITAL204', 'FREN301', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', 'ITAL207', 'FREN351', '@DSHU+SCIS+DVUP', '~3'] },
    { label: 'Year 3 Spring', items: ['@DSHS+DVUP', 'ITAL301', 'FREN352', '#roml-fren-400', '~3'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', '#roml-ital-300', '#roml-fren-400', '#roml-ital-400', '#roml-ital-478:1'] },
    { label: 'Year 4 Spring', items: ['#roml-extra', '#roml-ital-400', '#roml-ital-478:1', '#roml-ital-400', '#roml-ital-478:1', '~3', '~3'] },
  ],
};
