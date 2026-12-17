// Women, Gender, and Sexuality Studies, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog: the major page,
// the College of Arts and Humanities page, and the catalog's Addenda page, plus the department's sample four-year
// plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The Addenda page (published Oct 21, 2026) adds courses to the lists, effective Spring 2027. It only adds choices, so
// the lists here are the updated ones (a course on the old list still counts). The new ones are WGSS201, WGSS221,
// WGSS264, WGSS298L and WGSS298N (lower level), LGBT475, WGSS305, WGSS317 and WGSS441 (upper-level core), and WGSS422,
// JWST373, PLCY311, PSYC354, SOCY335, SOCY435, SOCY470, SPAN412, SPAN433 and SPAN471 (upper-level electives).
// A pair joined by "|" is one cross-listed course. The special-topics numbers (LGBT298, LGBT398, LGBT448, WGSS298,
// WGSS379, WGSS428, WGSS498) are always offered with a topic letter, so any topic counts (LGBT448*); the three LGBT448
// topics the catalog names as upper-level electives count there, not as core.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/women-gender-sexuality-studies/womens-gender-sexuality-studies-major/';
const ADDENDA = 'https://academiccatalog.umd.edu/undergraduate/addenda/';

const INTRO = ['LGBT200', 'WGSS105', 'WGSS200', 'WGSS205', 'WGSS250', 'WGSS263'];
const LLC = ['LGBT200', 'LGBT264', 'LGBT298*', 'WGSS105', 'WGSS115', 'WGSS200', 'WGSS201', 'WGSS205', 'WGSS221', 'WGSS250',
  'WGSS263', 'WGSS264', 'WGSS265', 'WGSS267', 'WGSS271', 'WGSS280', 'WGSS290', 'WGSS291'];
const LLE = ['LGBT265', 'WGSS210', 'WGSS211', 'WGSS212', 'WGSS230', 'WGSS255', 'WGSS275', 'WGSS298*', 'WGSS298L', 'WGSS298N',
  'FMSC190', 'HIST215', 'KNES225'];
const ULC = ['LGBT310', 'LGBT327', 'LGBT350', 'LGBT386', 'LGBT398*', 'LGBT411', 'LGBT448*', 'LGBT475', 'LGBT488', 'LGBT499',
  'WGSS302', 'WGSS305', 'WGSS315', 'WGSS317', 'WGSS319', 'WGSS330', 'WGSS358', 'WGSS360', 'WGSS368', 'WGSS370', 'WGSS378',
  'WGSS379*', 'WGSS410', 'WGSS428*', 'WGSS441', 'WGSS468', 'WGSS486', 'WGSS488', 'WGSS489', 'WGSS497', 'WGSS498Z', 'WGSS499'];
const ULE = ['LGBT359|ENGL359', 'LGBT448C', 'LGBT448W', 'LGBT448Y|ENGL439D', 'WGSS314', 'WGSS320', 'WGSS325', 'WGSS326',
  'WGSS336', 'WGSS348|ENGL348', 'WGSS408|ENGL408', 'WGSS420', 'WGSS422', 'WGSS425', 'WGSS444|ENGL444', 'WGSS448|ENGL448',
  'WGSS452', 'WGSS455', 'WGSS456', 'WGSS457', 'WGSS458', 'WGSS469', 'WGSS471', 'WGSS491', 'WGSS492', 'WGSS498', 'WGSS498*',
  'AASP493', 'AMST320', 'ANTH403', 'CCJS346', 'CINE423', 'COMM324', 'ENGL329A', 'ENGL329C|CMLT398L', 'ENGL329Y', 'ENGL362',
  'ENGL388D', 'FMSC310', 'FMSC330', 'HESI422', 'HIST338A', 'HIST360|WGSS498M', 'HIST412', 'HIST467', 'HLTH377', 'HLTH424',
  'JAPN316', 'JWST373', 'PLCY311', 'PSYC354', 'SOCY335', 'SOCY435', 'SOCY470', 'SPAN412', 'SPAN433', 'SPAN471'];

const [arhu158, arhuGlobal] = arhuGroups();

export default {
  id: 'women-gender-and-sexuality-studies',
  name: 'Women, Gender, and Sexuality Studies',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['WGSS', 'LGBT'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog, with its Spring 2027 addendum',
  sources: [
    { title: 'Women, Gender, and Sexuality Studies Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Addenda to the 2026-2027 Undergraduate Catalog (Women, Gender, and Sexuality Studies Major, effective Spring 2027)', url: ADDENDA },
    ARHU_SOURCE,
    { title: 'Women, Gender, and Sexuality Studies sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1LJeussxI358rB4P4J7pbCZeQlEgE6jOv/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  unverified: Object.fromEntries(['AASP493', 'ENGL348', 'ENGL359', 'JAPN316', 'LGBT359', 'LGBT411', 'SPAN471', 'WGSS212', 'WGSS267', 'WGSS317', 'WGSS319', 'WGSS348', 'WGSS408', 'WGSS410', 'WGSS420', 'WGSS425', 'WGSS441', 'WGSS448', 'WGSS455', 'WGSS456', 'WGSS457', 'WGSS458', 'WGSS468', 'WGSS469', 'WGSS486', 'WGSS488', 'WGSS491', 'WGSS492'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    arhu158,
    arhuGlobal,
    { id: 'wgss-intro', title: 'Introductory course', kind: 'pick', count: 1, minGrade: 'C-', from: INTRO },
    { id: 'wgss-foundation', title: 'Foundation courses: WGSS301 and WGSS487', kind: 'all', minGrade: 'C-', items: ['WGSS301', 'WGSS487'] },
    {
      id: 'wgss-lower', title: 'Lower level: two courses, at least one from the Lower Level Core', kind: 'pick', count: 2, credits: 6, minGrade: 'C-',
      from: [...LLC, ...LLE], limits: [{ from: LLE, max: 1 }],
      note: 'At most one Lower Level Elective; a second core or introductory course works instead.',
    },
    { id: 'wgss-ulc', title: 'Upper Level Core: three courses (9 credits)', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', from: ULC, exclude: ['LGBT448C', 'LGBT448W', 'LGBT448Y'] },
    { id: 'wgss-ule', title: 'Upper Level Electives: two courses (6 credits)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', from: ULE },
    { id: 'wgss-upper', title: 'One more upper-level course from either list', kind: 'pick', count: 1, minGrade: 'C-', from: [...ULC, ...ULE] },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'At least 24 of the major’s 33 credits at the 300-400 level. C- or higher in every major course, and a 2.0 GPA in the major. Plan your courses with a WGSS advisor.' },
  ],

  // The department's plan (3 per course, 4 for the lab science). It lists History/Social Sciences three times; the
  // third is kept as written.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', '#arhu-158', '#wgss-intro'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS+DVUP', '@FSOC', '~3'] },
    { label: 'Year 2 Fall', items: ['@DSHU+DVUP', '@DSNL:4', '#arhu-global', 'WGSS301', '~3'] },
    { label: 'Year 2 Spring', items: ['@DSHS', '@DSSP', '#arhu-global', '#wgss-lower', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSSP', '#wgss-lower', '~3', '~3', '~3'] },
    { label: 'Year 3 Spring', items: ['@DSHS', '#wgss-ulc', '#wgss-ulc', '~3:upper', '~3'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '#wgss-upper', '#wgss-ule', '~3:upper', '~3'] },
    { label: 'Year 4 Spring', items: ['#wgss-ulc', '#wgss-ule', 'WGSS487', '~3:upper', '~3:upper'] },
  ],
};
