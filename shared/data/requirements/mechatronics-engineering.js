// Mechatronics Engineering, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the Clark School's
// graduation plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog lists two technical electives and one program elective without naming courses (the plan shows them as
// ENMT 4xx, ENMT 4xx and ENXX 4xx), so those slots stay open. The sample is 126 credits with the catalog's MATH240 (the
// plan's printed 125 counts MATH461 instead); the catalog's total is 121. Gen Ed: ENES100 counts as Scholarship in Practice.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/aerospace-engineering/mechatronics-engineering-major/';

export default {
  id: 'mechatronics-engineering',
  name: 'Mechatronics Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['ENMT'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Mechatronics Engineering Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Mechatronics Engineering graduation plan (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/mechatronics_fall_2026_gradplan_0.pdf' },
  ],
  totalCredits: 121,
  sampleCredits: 126,
  unverified: Object.fromEntries(['ENMT484'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    {
      id: 'mt-prior', title: 'Before the major: math, science and engineering', kind: 'all',
      items: ['MATH140', 'MATH141', 'MATH241', 'MATH246', 'MATH240|MATH461', 'CHEM135', 'PHYS161', 'PHYS260+PHYS261', 'PHYS270+PHYS271', 'ENES100', 'ENES102', 'ENES220', 'ENES232', 'ENME202|ENAE202'],
      note: 'Finish the Engineering gateway courses, basic math and science, and lower-level Gen Ed (or a Maryland public A.A./A.S.) before entering the major. The plan allows MATH461 in place of MATH240.',
    },
    {
      id: 'mt-core', title: 'Mechatronics Engineering courses', kind: 'all',
      items: ['ENMT301', 'ENMT313', 'ENMT322', 'ENMT332', 'ENMT361', 'ENMT362', 'ENMT372', 'ENMT380', 'ENMT450', 'ENMT471', 'ENMT473', 'ENMT477', 'ENMT483'],
    },
    // ENMT484 is in the 2026-2027 catalog but not in Testudo or PlanetTerp, so it's its own requirement and the plan
    // points at it without naming a code we can't check.
    { id: 'mt-new-enmt484', title: 'ENMT484 Mechatronic Systems II (required; in the 2026-2027 catalog)', kind: 'all', items: ['ENMT484'] },
    { id: 'mt-program', title: 'A program elective (3 credits)', kind: 'pick', count: 1, chooseFrom: 'the program’s list of Mechatronics electives (ask your advisor)' },
    { id: 'mt-tech', title: 'Two technical electives (6 credits, 300-400 level)', kind: 'pick', count: 2, credits: 6, chooseFrom: 'any approved 300-400 level course (ask your advisor)' },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 121 },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules. Transfer students should check with an advisor which earlier courses count.' },
  ],

  // The Clark School's plan (16 + 16 + 17 + 17 + 15 + 15 + 15 + 15 = 126 credits with MATH240).
  sample: [
    { label: 'Year 1 Fall', items: ['MATH140', '@FSOC', 'CHEM135', 'ENES100', 'ENGL101'] },
    { label: 'Year 1 Spring', items: ['MATH141', 'PHYS161', 'ENES102', 'ENAE202|ENME202', '@DSHS+SCIS'] },
    { label: 'Year 2 Fall', items: ['MATH241', 'PHYS260+PHYS261', 'ENES220', '@DSHU+DVUP|DVCC', '@DSHS+DVUP'] },
    { label: 'Year 2 Spring', items: ['MATH246', 'MATH240|MATH461', 'ENES232', 'PHYS270+PHYS271', '@DSHU+SCIS'] },
    { label: 'Year 3 Fall', items: ['ENMT301', 'ENMT322', 'ENMT361', 'ENMT380', '@DSSP'] },
    { label: 'Year 3 Spring', items: ['ENMT313', 'ENMT332', 'ENMT362', 'ENMT372', '@FSPW'] },
    { label: 'Year 4 Fall', items: ['ENMT450', 'ENMT471', 'ENMT473', 'ENMT483', '@any'] },
    { label: 'Year 4 Spring', items: ['ENMT477', '#mt-new-enmt484', '#mt-program', '#mt-tech', '#mt-tech'] },
  ],
};
