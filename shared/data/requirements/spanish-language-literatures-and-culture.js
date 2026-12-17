// Spanish Language, Literatures, and Culture, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major
// and the College of Arts and Humanities pages) and the college's three sample four-year plans (one per track), read
// Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// SPAN203 covers the college's Global Engagement requirement, so the plans have no separate Global Engagement courses.
// SPAN103, SPAN203 (4 credits each) and SPAN204 are the major's prerequisites. The catalog doesn't list which 400-level
// courses are "literature, culture and media"; here that's every 400-level SPAN course except the linguistics and
// professional ones it names, and the 9 supporting credits (one area, approved by the Spanish advisor) stay open.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/languages-literatures-cultures/spanish-language-literatures-culture/spanish-language-literatures-culture-major/';
const [arhu158] = arhuGroups();
const PROFESSIONAL = ['SPAN318', 'SPAN370', 'SPAN371', 'SPAN372', 'SPAN373', 'SPAN374', 'SPAN375'];
const LIT_400 = { from: ['SPAN4xx'], exclude: ['SPAN422', 'SPAN425', 'SPAN426', 'SPAN480'] };

export default {
  id: 'spanish-language-literatures-and-culture',
  name: 'Spanish Language, Literatures, and Culture',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['SPAN'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Spanish Language, Literatures, and Culture Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Spanish sample four-year plan, Literature, Culture, and Media track (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1eL0ki-g1XSznVOHn0HAHu_yuCddYjLpq/view' },
    { title: 'Spanish sample four-year plan, Linguistics, Culture, and Education track (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/139qrMn2SvwHU7jkbVgDX6hNFt6wFi9Hj/view' },
    { title: 'Spanish sample four-year plan, Language, Culture, and Professional Contexts track (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1Lz_BBrjv7AeI3bf8GHRH5cBrNQBC0baF/view' },
  ],
  totalCredits: 120,
  sampleCredits: 123,
  options: [
    { id: 'literature', name: 'Track 1: Spanish and Latin American Literature, Culture, and Media', default: true },
    {
      id: 'linguistics', name: 'Track 2: Spanish Linguistics, Culture, and Education',
      note: 'SPAN325, SPAN425 and SPAN426 plus two 400-level literature, culture and media courses.',
      // The Linguistics, Culture, and Education plan (123 credits as above).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'SPAN103', '#arhu-158'] },
        { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', 'SPAN203', '~3', '~3'] },
        { label: 'Year 2 Fall', items: ['SPAN204', 'SPAN207|SPAN206', '~3', '~3', '~3'] },
        { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'SPAN301|SPAN306', '@DSNL:4', '#span-support'] },
        { label: 'Year 3 Fall', items: ['SPAN303', 'SPAN311|SPAN316', '@DSHS+SCIS+DVUP', '~3', '~3'] },
        { label: 'Year 3 Spring', items: ['SPAN332|SPAN362', '#span-support', '#span-lit-2', '~3:upper', '@DVUP|DVCC'] },
        { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', 'SPAN325', 'SPAN425', 'SPAN331|SPAN361'] },
        { label: 'Year 4 Spring', items: ['#span-lit-2', '#span-support', 'SPAN426', 'SPAN333|SPAN363', '~3'] },
      ],
    },
    {
      id: 'professional', name: 'Track 3: Spanish Language, Culture, and Professional Contexts',
      note: 'Two professional-context courses, SPAN422 or SPAN480, and two 400-level literature, culture and media courses.',
      // The Language, Culture, and Professional Contexts plan (123 credits as above). It lists "SPAN 422 or 470" for
      // the course the catalog gives as SPAN422 or SPAN480; the catalog's pair is what's checked.
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'SPAN103', '#arhu-158'] },
        { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', 'SPAN203', '~3', '~3'] },
        { label: 'Year 2 Fall', items: ['SPAN204', 'SPAN207|SPAN206', '~3', '~3', '~3'] },
        { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'SPAN301|SPAN306', '@DSNL:4', '#span-support'] },
        { label: 'Year 3 Fall', items: ['SPAN303', 'SPAN311|SPAN316', '@DSHS+SCIS+DVUP', '~3', '~3'] },
        { label: 'Year 3 Spring', items: ['#span-prof', 'SPAN332|SPAN362', '#span-support', '@FSPW', '@DVUP|DVCC'] },
        { label: 'Year 4 Fall', items: ['@DSSP', 'SPAN331|SPAN361', '#span-prof', 'SPAN333|SPAN363', '#span-lit-2'] },
        { label: 'Year 4 Spring', items: ['#span-prof-400', '#span-lit-2', '#span-support', '~3', '~3'] },
      ],
    },
  ],

  groups: [
    arhu158,
    // The major (45 credits with the prerequisites)
    { id: 'span-core', title: 'Core sequence', kind: 'all', minGrade: 'C-', items: ['SPAN207|SPAN206', 'SPAN301|SPAN306', 'SPAN303', 'SPAN311|SPAN316'], note: 'SPAN206 and SPAN306 are for heritage speakers; SPAN311 is not for native, near-native or fluent speakers.' },
    { id: 'span-sequence', title: 'One survey sequence: SPAN331-333 (Spain) or SPAN361-363 (Latin America)', kind: 'all', minGrade: 'C-', items: ['SPAN331+SPAN332+SPAN333|SPAN361+SPAN362+SPAN363'] },
    // Track 1
    { id: 'span-lit-prof', title: 'Track 1: one language and professional contexts course', kind: 'pick', count: 1, minGrade: 'C-', option: 'literature', from: [...PROFESSIONAL, 'SPAN480'] },
    { id: 'span-lit-4', title: 'Track 1: four 400-level literature, culture and media courses', kind: 'pick', count: 4, credits: 12, minGrade: 'C-', option: 'literature', ...LIT_400 },
    // Track 2
    { id: 'span-ling', title: 'Track 2: SPAN325, SPAN425 and SPAN426', kind: 'all', minGrade: 'C-', option: 'linguistics', items: ['SPAN325', 'SPAN425', 'SPAN426'] },
    // Track 3
    { id: 'span-prof', title: 'Track 3: two language and professional contexts courses', kind: 'pick', count: 2, minGrade: 'C-', option: 'professional', from: PROFESSIONAL },
    { id: 'span-prof-400', title: 'Track 3: SPAN422 or SPAN480', kind: 'pick', count: 1, minGrade: 'C-', option: 'professional', from: ['SPAN422', 'SPAN480'] },
    { id: 'span-lit-2', title: 'Two 400-level literature, culture and media courses', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: ['linguistics', 'professional'], ...LIT_400 },
    {
      id: 'span-support', title: 'Supporting area: 9 credits in one subject other than Spanish', kind: 'pick', count: 3, credits: 9, minGrade: 'C-',
      chooseFrom: 'one area of your choice, 6 of the credits at the 300-400 level, approved by the Spanish advisor (talk to them early)',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'Heritage and native speakers: ask the Spanish advisor about placement and substitutions.' },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The Literature, Culture, and Media plan. It prints no credits; with 4 for SPAN103, SPAN203 and the lab science and
  // 3 for the rest, it adds up to 123.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'SPAN103', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', 'SPAN203', '~3', '~3'] },
    { label: 'Year 2 Fall', items: ['SPAN204', 'SPAN207|SPAN206', '~3', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'SPAN301|SPAN306', '#span-support', '@DSNL:4'] },
    { label: 'Year 3 Fall', items: ['SPAN303', 'SPAN311|SPAN316', '@DSHS+SCIS+DVUP', '~3', '~3'] },
    { label: 'Year 3 Spring', items: ['@FSPW', 'SPAN332|SPAN362', '#span-lit-prof', '@DVUP|DVCC', '~3'] },
    { label: 'Year 4 Fall', items: ['@DSSP', '#span-support', 'SPAN331|SPAN361', '#span-lit-4', '#span-lit-4'] },
    { label: 'Year 4 Spring', items: ['#span-support', 'SPAN333|SPAN363', '#span-lit-4', '#span-lit-4', '~3'] },
  ],
};
