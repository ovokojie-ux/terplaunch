// Dance, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the Dance major and the College of Arts and
// Humanities pages) and the school's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// Every major takes TDPS479 (Production Practicum, 1-3 credits) for 1 credit, and each area of emphasis adds more
// practicum credit on top. TDPS479 repeats, but the checker counts a course once, so the plan's second practicum is a
// free slot of that many credits ('~1' or '~3').
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/theatre-dance-performance-studies/dance-major/';
const [arhu158, arhuGlobal] = arhuGroups();

// The school's plan (3 per course, 4 for the lab science, 2 for DANC179 and each Dance Forms course); the four
// "Area of Emphasis" slots and the second practicum change with the emphasis. As printed, with the practicum credits
// each emphasis needs, it comes to 116-119 credits, so `fill` adds free elective credits in Year 3 Spring to reach 120.
const plan = ([a1, a2, a3, a4], practicum, fill) => [
  { label: 'Year 1 Fall', items: ['ENGL101', '#arhu-158', 'DANC218', 'DANC179', 'DANC109'] },
  { label: 'Year 1 Spring', items: ['@FSOC', '@FSMA', 'DANC219', 'DANC207', '#dance-forms:2'] },
  { label: 'Year 2 Fall', items: ['#arhu-global', a1, 'DANC318', '#dance-forms:2', 'TDPS201'] },
  { label: 'Year 2 Spring', items: ['@FSAR', '@DSSP', '#arhu-global', 'DANC319', 'DANC383'] },
  { label: 'Year 3 Fall', items: ['@DSHU+SCIS+DVUP', '@DSHS+SCIS', '@DSNS', 'DANC304', a2] },
  { label: 'Year 3 Spring', items: ['@DSNL:4', '@DSHS+DVUP', 'TDPS479:1', '~3:upper', '~3:upper', ...fill] },
  { label: 'Year 4 Fall', items: ['@FSPW', '@DSHU', '#dance-capstone', a3, practicum, '~3'] },
  { label: 'Year 4 Spring', items: ['@DSSP', a4, '~3', '~3', '~3'] },
];

export default {
  id: 'dance',
  name: 'Dance',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['DANC', 'TDPS'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Dance Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Dance sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1RdyaKmH8ft-GLD4UHzet9ubPtwSVD1cr/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['DANC338'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'performance', name: 'Emphasis: Performance and Choreography', default: true },
    {
      id: 'production', name: 'Emphasis: Production',
      // Production is 3 practicum credits plus 9 credits of courses, so the plan's fourth emphasis slot is a free
      // upper-level elective here.
      sample: plan(['#dance-prod', '#dance-prod', '#dance-prod', '~3:upper'], '~3', ['~1']),
    },
    {
      id: 'education', name: 'Emphasis: Education',
      sample: plan(['DANC405', 'DANC371', '#dance-edu-movement', '#dance-edu-technique:2'], '~1', ['~3', '~1']),
    },
  ],

  groups: [
    arhu158,
    arhuGlobal,
    {
      id: 'dance-core', title: 'Required dance courses', kind: 'all', minGrade: 'C-',
      items: ['DANC218', 'DANC219', 'DANC318', 'DANC319', 'DANC109', 'DANC179', 'DANC207', 'DANC383', 'DANC304', 'TDPS201', 'TDPS479'],
      note: 'TDPS479 for 1 credit here; your area of emphasis adds more.',
    },
    { id: 'dance-capstone', title: 'DANC488 or DANC485', kind: 'pick', count: 1, minGrade: 'C-', from: ['DANC488', 'DANC485'] },
    { id: 'dance-forms', title: 'Dance Forms (4 credits)', kind: 'pick', credits: 4, minGrade: 'C-', from: ['DANC138', 'DANC228', 'DANC229', 'DANC328', 'DANC329'] },
    // Performance and Choreography
    {
      id: 'dance-perf', title: 'Performance and Choreography: DANC309 and DANC468', kind: 'all', minGrade: 'C-', option: 'performance', items: ['DANC309', 'DANC468'],
      note: 'Plus 1 more credit of TDPS479. Take a technique class every semester.',
    },
    {
      id: 'dance-perf-more', title: 'Performance and Choreography: 5 more credits', kind: 'pick', credits: 5, minGrade: 'C-', option: 'performance',
      from: ['DANC448', 'DANC449', 'DANC468', 'DANC420', 'DANC466', 'DANC371', 'DANC310', 'DANC399', 'DANC499', 'DANC489*'],
      note: 'At most 6 credits of DANC448 and DANC449 count toward the emphasis. Other courses the program approves count too.',
    },
    // Production
    {
      id: 'dance-prod', title: 'Production: 9 credits', kind: 'pick', credits: 9, minGrade: 'C-', option: 'production',
      from: ['DANC310', 'DANC410', 'THET116', 'THET284', 'THET371', 'THET383', 'THET377', 'THET373', 'THET472', 'THET474'],
      note: 'Plus 3 more credits of TDPS479. The THET courses after THET116 need permission.',
    },
    // Education
    {
      id: 'dance-edu', title: 'Education: DANC405 and DANC371', kind: 'all', minGrade: 'C-', option: 'education', items: ['DANC405', 'DANC371'],
      note: 'Plus 1 more credit of TDPS479.',
    },
    { id: 'dance-edu-technique', title: 'Education: DANC338, Dance Techniques (2 credits)', kind: 'pick', count: 1, minGrade: 'C-', option: 'education', from: ['DANC338'] },
    {
      id: 'dance-edu-movement', title: 'Education: DANC466, or a 3xx-4xx Global Movement Practice course', kind: 'pick', count: 1, minGrade: 'C-', option: 'education',
      from: ['DANC466', 'DANC489F'],
      note: 'The catalog names DANC489F as a Global Movement Practice course.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every dance course, and a 2.0 GPA in the major. Advising is required every semester, and there’s a Mid-Point Assessment portfolio review.' },
  ],

  sample: plan(['DANC309', 'DANC468', '#dance-perf-more', '#dance-perf-more'], '~1', ['~3']),
};
