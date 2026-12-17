// Theatre, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the Theatre major and the College of Arts and
// Humanities pages) and the school's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// TDPS479 (Production Practicum) is taken four times for 1 credit each, in three different areas. The checker counts a
// course once, so the plan's first practicum is TDPS479 and the other three are '~1' slots.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/theatre-dance-performance-studies/theatre-major/';
const [arhu158, arhuGlobal] = arhuGroups();

const DESIGN_LOWER = ['THET274', 'THET282', 'THET284'];
const DESIGN_UPPER = ['THET371', 'THET372', 'THET373', 'THET377', 'THET380', 'THET383', 'THET384', 'THET465', 'THET471', 'THET472',
  'THET473', 'THET474', 'THET475', 'THET477', 'THET481', 'THET482'];

export default {
  id: 'theatre',
  name: 'Theatre',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['THET', 'TDPS'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Theatre Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Theatre sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1W2lqXy4Ra_wafe8_uFEihlgakWSZOBZK/view' },
  ],
  totalCredits: 120,
  sampleCredits: 122,
  unverified: Object.fromEntries(['THET482', 'THET488', 'THET489'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    arhu158,
    arhuGlobal,
    {
      id: 'thet-foundation', title: 'Foundation Series', kind: 'all', minGrade: 'C-', items: ['TDPS201', 'THET116', 'THET222', 'THET223', 'TDPS479'],
      note: 'TDPS479 four times, 1 credit each, in three different areas (costume, scenic, lighting and sound), after TDPS201: one by 30 credits, all four by 90.',
    },
    {
      id: 'thet-performance', title: 'Performance Area (3 credits)', kind: 'pick', credits: 3, minGrade: 'C-',
      from: ['THET210', 'THET285', 'THET310', 'THET324', 'THET325', 'THET330', 'THET360', 'THET411', 'THET420', 'THET424', 'THET425', 'THET430', 'THET451', 'THET452'],
      note: 'Many need an audition, and you may audition twice for each.',
    },
    { id: 'thet-design-upper', title: 'Design/Production Area: one 3xx-4xx course', kind: 'pick', count: 1, minGrade: 'C-', from: DESIGN_UPPER, note: 'Some need department or instructor approval.' },
    { id: 'thet-design', title: 'Design/Production Area: one more course', kind: 'pick', count: 1, minGrade: 'C-', from: [...DESIGN_LOWER, ...DESIGN_UPPER] },
    { id: 'thet-history', title: 'History/Theory: THET390 and THET391', kind: 'all', minGrade: 'C-', items: ['THET390', 'THET391'] },
    {
      id: 'thet-history-4xx', title: 'History/Theory: one 4xx course', kind: 'pick', count: 1, minGrade: 'C-', from: ['THET408', 'THET488', 'THET489'],
      note: 'THET408 and the other 4xx seminars need the instructor’s permission and THET488 or THET489 first.',
    },
    {
      id: 'thet-supporting', title: 'Supporting courses (15 credits)', kind: 'pick', credits: 15, minGrade: 'C-', from: ['THETxxx', 'TDPSxxx'],
      note: 'At least 12 credits THET or TDPS, and 12 at the 3xx-4xx level, from any of the area menus. Your advisor can approve other courses that fit your focus; the school’s website lists more.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['THET222', 'THET223', 'TDPS479', 'THET116|TDPS201'], note: 'By the end of your second semester or 30 credits.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'The major is 49 credits, at least 28 of them at the 3xx-4xx level. C- or higher in every major and supporting course, and a 2.0 GPA in the major. No major course Pass/Fail or Audit.' },
  ],

  // The school's plan (3 per course, 4 for the lab science, 1 for each practicum).
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '#arhu-158', 'THET222', 'TDPS201', 'TDPS479:1'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS+DVUP', 'THET223', 'THET116'] },
    { label: 'Year 2 Fall', items: ['@DSHU', '#arhu-global', 'THET390', '#thet-performance', '~1', '~3'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', '#arhu-global', '#thet-design', '#thet-supporting', '~1'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', '#thet-supporting', '#thet-design-upper', '#thet-history-4xx', '~3'] },
    { label: 'Year 3 Spring', items: ['@DSHS+SCIS+DVUP', '@DSHS', '#thet-supporting', 'THET391', '~1', '~3'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', '#thet-supporting', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['#thet-supporting', '~3:upper', '~3', '~3'] },
  ],
};
