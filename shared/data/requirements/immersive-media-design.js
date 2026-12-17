// Immersive Media Design, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of
// Arts and Humanities pages) and the department's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The department's plan is for the Emerging Creatives (Art) track. There's no plan for the Computing track, so its
// sample here is TerpLaunch's own layout of the catalog's list (the option's note says so on the page): the CMSC
// sequence in prerequisite order, and each IMDM course in the semester the department offers it.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/art/immersive-media-design-major/';
const [arhu158, arhuGlobal] = arhuGroups();

export default {
  id: 'immersive-media-design',
  name: 'Immersive Media Design',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['IMDM'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Immersive Media Design Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Immersive Media Design sample four-year plan, Emerging Creatives track (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1UqFgW6mZjaq_xGlEWd68VIJrnYIPq-V2/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  options: [
    { id: 'emerging', name: 'Emerging Creatives (Art) track', default: true },
    {
      id: 'computing', name: 'Computing track',
      note: 'The department has no sample plan for this track, so this one is TerpLaunch’s layout of the catalog’s course list. Check it with an advisor. Transfer students can take Computer Science exemption exams for CMSC131, CMSC132, CMSC216 and CMSC250.',
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', 'MATH140', 'CMSC131', 'IMDM101', '#arhu-158'] },
        { label: 'Year 1 Spring', items: ['MATH141', 'CMSC132', 'IMDM150', 'ARTT100', '@FSOC'] },
        { label: 'Year 2 Fall', items: ['CMSC216', 'CMSC250', 'IMDM227', 'ARTT200', '#arhu-global'] },
        { label: 'Year 2 Spring', items: ['CMSC330', 'IMDM290', 'ARTT255', '#imdm-engl', '#arhu-global'] },
        { label: 'Year 3 Fall', items: ['CMSC351', 'IMDM327', '@DSNL:4', '@DSHS+SCIS+DVUP', '@FSAR'] },
        { label: 'Year 3 Spring', items: ['IMDM390', '#imdm-artt', '@FSPW', '@DSHS+SCIS+DVUP', '@DSNS'] },
        { label: 'Year 4 Fall', items: ['IMDM490', '#imdm-graphics', '@DSSP', '~3:upper'] },
        { label: 'Year 4 Spring', items: ['IMDM491', '#imdm-graphics', '~3:upper', '~3'] },
      ],
    },
  ],

  groups: [
    arhu158,
    arhuGlobal,
    {
      id: 'imdm-core', title: 'Immersive Media and art core', kind: 'all',
      items: ['IMDM101', 'IMDM150', 'IMDM227', 'IMDM290', 'IMDM390', 'IMDM490', 'IMDM491', 'ARTT100', 'ARTT200', 'ARTT255'],
      note: 'IMDM227 and IMDM490 are fall only; IMDM290, IMDM390 and IMDM491 are spring only.',
    },
    { id: 'imdm-engl', title: 'English elective', kind: 'pick', count: 1, from: ['ENGL143', 'ENGL245', 'ENGL255', 'ENGL290', 'ENGL294', 'ENGL295'] },
    // Computing track
    {
      id: 'imdm-computing', title: 'Computing track: math and computer science', kind: 'all', option: 'computing',
      items: ['MATH140', 'MATH141', 'CMSC131', 'CMSC132', 'CMSC216', 'CMSC250', 'CMSC330', 'CMSC351', 'IMDM327'],
    },
    {
      id: 'imdm-graphics', title: 'Computing track: two CMSC 4xx graphics programming electives', kind: 'pick', count: 2, credits: 6, option: 'computing', from: ['CMSC4xx'],
      note: 'The catalog says graphics programming courses; it doesn’t list them, so check with an advisor which CMSC 4xx courses count.',
    },
    { id: 'imdm-artt', title: 'Computing track: an ARTT37x or ARTT47x digital media elective', kind: 'pick', count: 1, option: 'computing', from: ['ARTT37x', 'ARTT47x'] },
    // Emerging Creatives track
    {
      id: 'imdm-art', title: 'Emerging Creatives track: art and computing courses', kind: 'all', option: 'emerging',
      items: ['MATH115', 'CMSC122', 'ARTT110', 'ARTT210', 'ARTT370', 'IMDM127', 'IMDM350'],
      note: 'A portfolio review in the second year (the plan puts it in Year 2 Fall). IMDM350 is fall only.',
    },
    { id: 'imdm-artt479', title: 'Emerging Creatives track: an advanced digital media course (ARTT479A, C, D or E)', kind: 'pick', count: 1, option: 'emerging', from: ['ARTT479A', 'ARTT479C', 'ARTT479D', 'ARTT479E'] },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
  ],

  // The department's Emerging Creatives plan (3 per course, 4 for the lab science). Its "ARTT 37x" is ARTT370, the
  // only 37x course the catalog requires for this track.
  sample: [
    { label: 'Year 1 Fall', items: ['ARTT100', 'CMSC122', 'IMDM101', 'MATH115', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['ARTT110', 'IMDM127', 'IMDM150', 'ENGL101', '@FSOC'] },
    { label: 'Year 2 Fall', items: ['ARTT200', 'ARTT210', 'ARTT255', 'IMDM227', '#arhu-global'] },
    { label: 'Year 2 Spring', items: ['#imdm-engl@DSHU', 'IMDM290', '@DSNS', '@FSAR', '#arhu-global'] },
    { label: 'Year 3 Fall', items: ['ARTT370', 'IMDM350', '@DSHS+SCIS+DVUP', '@DSNL:4', '@DSSP'] },
    { label: 'Year 3 Spring', items: ['IMDM390', '@FSPW', '@DSHS+SCIS+DVUP', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['#imdm-artt479', 'IMDM490', '~3:upper', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['IMDM491', '~3:upper', '~3', '~3', '~3'] },
  ],
};
