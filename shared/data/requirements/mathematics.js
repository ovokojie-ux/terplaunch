// Mathematics, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog, read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// Four tracks: traditional, applied mathematics, secondary education and statistics. The department publishes advice
// on planning (linked below) but no semester-by-semester plan, and the college's graduation-plan page links back to
// that advice. So every sample here is TerpLaunch's own layout of the catalog's list, with each course in a semester
// Testudo offers it (Fall 2026, Spring 2027) and MATH410 in the junior fall, as the department advises. Each track
// says so on the page.
//
// How the catalog's lists are modeled:
//   - "Eight courses of 400-level or higher" (seven for secondary education) is a combined rule over the track's
//     400-level groups: 24 credits (21) of those courses. The required ones are their own groups; the electives
//     group takes the rest.
//   - The depth sequence reuses courses the track already requires (MATH410 with MATH411 counts MATH410 once).
//   - Each supporting sequence is one item, its courses joined with "+".
//   - The DE-or-similar course in the introductory sequence doesn't also count among the eight; the catalog lists
//     it separately.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/computer-mathematical-natural-sciences/mathematics/mathematics-major/';
const ADVICE = 'https://www-math.umd.edu/planning-your-courses.html';
const OWN_PLAN = 'The department doesn’t publish a semester-by-semester plan, so this one is TerpLaunch’s layout of the catalog’s list. Check it with a math advisor.';

const UPPER = ['MATH4xx', 'AMSC4xx', 'STAT4xx'];
const NOT_ELECTIVE = ['MATH461', 'MATH478', 'MATH480', 'MATH481', 'MATH482', 'MATH483', 'MATH484', 'STAT464'];
const PROGRAMMING = ['CMSC106', 'CMSC131', 'CMSC132', 'ENAE202', 'ENEE150', 'PHYS265'];
const AT_UMD = 'At least four of the 400-level courses must be taken at College Park.';

// Supporting sequences. The first eight are the same in the traditional, applied and statistics tracks.
const ECON = ['ECON305', 'ECON306', 'ECON325', 'ECON326'].map(c => `ECON200+ECON201+${c}`).join('|');
const SEQ8 = [
  'PHYS161+PHYS260+PHYS261+PHYS270+PHYS271',
  'PHYS171+PHYS272+PHYS273',
  'ENES102+PHYS161+ENES220',
  'CMSC131+CMSC132+CMSC216',
  'CHEM146+CHEM177+CHEM237+CHEM247',
  'CHEM131+CHEM132+CHEM231+CHEM232+CHEM241+CHEM242',
  ECON,
  'BMGT220+BMGT221+BMGT340',
];
const GEOL_TWO = ['GEOL322+GEOL340', 'GEOL322+GEOL341', 'GEOL322+GEOL375', 'GEOL340+GEOL341', 'GEOL340+GEOL375', 'GEOL341+GEOL375'];
const SEQ12 = [
  ...SEQ8,
  'BSCI170+BSCI160+BSCI180+CHEM131+CHEM132|BSCI170+BSCI160+BSCI180+CHEM146+CHEM177',
  'ASTR130+ASTR131+ASTR232',
  GEOL_TWO.map(p => `GEOL100+GEOL110+${p}`).join('|'),
  'AOSC200+AOSC201+AOSC4xx+AOSC4xx',
];
const SEQ_SEC = [
  'CHEM131+CHEM132+CHEM231+CHEM232',
  'PHYS161+PHYS260+PHYS261',
  'BSCI170+BSCI160+BSCI180',
  'ASTR130+ASTR131',
  ['GEOL322', 'GEOL340', 'GEOL341', 'GEOL375'].map(c => `GEOL100+GEOL110+${c}`).join('|'),
  'AOSC200+AOSC201+AOSC4xx',
];
const SEQ_NOTE = 'The sequence is meant to broaden your math experience. The Undergraduate Office can approve another sequence that uses comparable math.';

// Sample plans (TerpLaunch's layouts). Years 1 and 2 are shared: calculus, linear algebra, proofs, programming
// and the physics sequence (Sequence One) where a track has it.
const YEAR1 = [
  { label: 'Year 1 Fall', items: ['MATH140', 'ENGL101', 'CMSC131', '@DSHS+SCIS'] },
  { label: 'Year 1 Spring', items: ['MATH141', 'PHYS161', '@FSOC', '@DSHU+SCIS', '~3'] },
];
const YEAR2 = [
  { label: 'Year 2 Fall', items: ['MATH240', 'MATH241', 'PHYS260+PHYS261', '@DSHS'] },
  { label: 'Year 2 Spring', items: ['MATH246', 'MATH310', 'PHYS270+PHYS271', '@DSHU+DVUP', '~3'] },
];

// Traditional (14 + 16 + 15 + 16 + 15 + 15 + 15 + 14 = 120 credits).
const TRADITIONAL = [
  ...YEAR1, ...YEAR2,
  { label: 'Year 3 Fall', items: ['MATH410', '#math-t-stat', '@FSPW', '@DSSP', '~3'] },
  { label: 'Year 3 Spring', items: ['MATH411', '#math-t-alg', '#math-t-num', '@DVUP|DVCC', '~3'] },
  { label: 'Year 4 Fall', items: ['#math-t-elec', '#math-t-elec', '@any', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['#math-t-elec', '~3', '~3', '~3', '~2'] },
];

// Applied (14 + 16 + 15 + 16 + 15 + 15 + 15 + 14 = 120 credits). Depth: MATH410 with MATH463.
const APPLIED = [
  ...YEAR1, ...YEAR2,
  { label: 'Year 3 Fall', items: ['MATH410', 'STAT410', '@FSPW', '@DSSP', '~3'] },
  { label: 'Year 3 Spring', items: ['MATH463', '#math-a-stat', '#math-a-alg', '@DVUP|DVCC', '~3'] },
  { label: 'Year 4 Fall', items: ['#math-a-num', '#math-a-app', '@any', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['#math-a-elec', '~3', '~3', '~3', '~2'] },
];

// Statistics (14 + 16 + 15 + 16 + 15 + 15 + 15 + 14 = 120 credits).
const STATISTICS = [
  ...YEAR1, ...YEAR2,
  { label: 'Year 3 Fall', items: ['MATH410', 'STAT410', '@FSPW', '@DSSP', '~3'] },
  { label: 'Year 3 Spring', items: ['STAT420', 'STAT430', '#math-s-alg', '@DVUP|DVCC', '~3'] },
  { label: 'Year 4 Fall', items: ['#math-s-num', '#math-s-two', '@any', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['#math-s-two', '~3', '~3', '~3', '~2'] },
];

// Secondary education (15 + 16 + 15 + 15 + 15 + 15 + 16 + 13 = 120 credits). The supporting sequence is Sequence Two
// (PHYS161, PHYS260 and PHYS261); the internship semester is spring only.
const SECONDARY = [
  { label: 'Year 1 Fall', items: ['MATH140', 'ENGL101', 'CMSC131', '@DSHS+SCIS', '~1'] },
  { label: 'Year 1 Spring', items: ['MATH141', 'PHYS161', '@FSOC', '@DSHU+SCIS', '~3'] },
  { label: 'Year 2 Fall', items: ['MATH240', 'MATH241', 'PHYS260+PHYS261', '@DSHS'] },
  { label: 'Year 2 Spring', items: ['MATH246', 'MATH310', '@DSHU+DVUP', '@DSNS', '~3'] },
  { label: 'Year 3 Fall', items: ['MATH410', 'STAT400', '@FSPW', '@DSSP', '~3'] },
  { label: 'Year 3 Spring', items: ['MATH430', 'MATH402', '#math-e-one', '@DVUP|DVCC', '~3'] },
  { label: 'Year 4 Fall', items: ['#math-e-elec', '#math-e-elec', 'TLPL477', '@any', '~3', '~2'] },
  { label: 'Year 4 Spring', items: ['TLPL489D', 'TLPL478D'] },
];

export default {
  id: 'mathematics',
  name: 'Mathematics',
  degree: 'B.S.',
  college: 'CMNS',
  subjects: ['MATH', 'AMSC', 'STAT'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Mathematics Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Planning Your Courses (Department of Mathematics advice; no sample plan)', url: ADVICE },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['ASTR232', 'MATH478', 'MATH483', 'MATH484'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'traditional', name: 'Traditional track', default: true, note: OWN_PLAN },
    { id: 'applied', name: 'Applied mathematics track', sample: APPLIED, sampleCredits: 120, note: OWN_PLAN },
    { id: 'statistics', name: 'Statistics track', sample: STATISTICS, sampleCredits: 120, note: OWN_PLAN },
    {
      id: 'secondary', name: 'Secondary education track', sample: SECONDARY, sampleCredits: 120,
      note: `${OWN_PLAN} The teaching courses need admission to the College of Education first; most students in this track also take the Mathematics Education double major, which has its own plan.`,
    },
  ],

  groups: [
    // Every track
    {
      id: 'math-intro', title: 'Introductory sequence', kind: 'all', minGrade: 'C-',
      items: ['MATH140', 'MATH141', 'MATH240|MATH341', 'MATH241|MATH340', 'MATH310'],
      note: 'The honors sequence MATH340-MATH341 can replace MATH240, MATH241 and MATH246 (MATH340 alone replaces MATH241). You may be exempt from MATH310 with A’s in MATH240 (or MATH461) and MATH241, B’s in MATH340 and MATH341, or a B in CMSC250; ask the department.',
    },
    { id: 'math-de', title: 'One more introductory course', kind: 'pick', count: 1, option: ['traditional', 'applied', 'statistics'], minGrade: 'C-', from: ['MATH246', 'MATH436', 'MATH462'] },
    { id: 'math-e-de', title: 'One more introductory course', kind: 'pick', count: 1, option: 'secondary', minGrade: 'C-', from: ['MATH246', 'MATH341', 'MATH401', 'MATH420', 'MATH452', 'MATH462', 'AMSC460', 'AMSC466'] },
    { id: 'math-prog', title: 'Computer programming', kind: 'pick', count: 1, minGrade: 'C-', from: PROGRAMMING },

    // Traditional track: eight 400-level MATH/AMSC/STAT courses
    { id: 'math-t-410', title: 'Advanced Calculus I', kind: 'all', option: 'traditional', minGrade: 'C-', items: ['MATH410'] },
    { id: 'math-t-alg', title: 'One algebra course', kind: 'pick', count: 1, option: 'traditional', minGrade: 'C-', from: ['MATH401', 'MATH403', 'MATH405', 'MATH423'] },
    { id: 'math-t-num', title: 'One numerical analysis course', kind: 'pick', count: 1, option: 'traditional', minGrade: 'C-', from: ['AMSC460', 'AMSC466'] },
    { id: 'math-t-stat', title: 'One 400-level STAT course (not STAT464)', kind: 'pick', count: 1, option: 'traditional', minGrade: 'C-', from: ['STAT4xx'], exclude: ['STAT464'] },
    {
      id: 'math-t-depth', title: 'Depth: a one-year sequence', kind: 'pick', count: 1, option: 'traditional', minGrade: 'C-',
      from: ['MATH410+MATH411', 'MATH410+MATH463', 'MATH403+MATH404', 'MATH403+MATH405', 'STAT410+STAT420'],
      overlap: ['math-t-410', 'math-t-alg', 'math-t-stat'],
      note: 'A course here can also be one of the required courses above (MATH410 with MATH411 counts MATH410 once).',
    },
    {
      id: 'math-t-elec', title: '400-level MATH, AMSC or STAT electives, to reach eight courses', kind: 'pick', count: 2, option: 'traditional', minGrade: 'C-',
      from: UPPER, exclude: NOT_ELECTIVE,
      note: `Usually three courses (two if your depth sequence adds two new ones). Not MATH461, MATH478, MATH480-MATH484 or STAT464. With the Undergraduate Office’s approval, two outside courses with strong math content can replace one elective. ${AT_UMD}`,
    },
    { id: 'math-t-seq', title: 'One supporting three-course sequence', kind: 'pick', count: 1, option: 'traditional', minGrade: 'C-', from: SEQ8, note: SEQ_NOTE },

    // Applied mathematics track
    { id: 'math-a-req', title: 'Required 400-level courses', kind: 'all', option: 'applied', minGrade: 'C-', items: ['MATH410', 'STAT410'] },
    { id: 'math-a-stat', title: 'One more STAT course (not STAT400, STAT410 or STAT464)', kind: 'pick', count: 1, option: 'applied', minGrade: 'C-', from: ['STAT4xx'], exclude: ['STAT400', 'STAT410', 'STAT464'] },
    { id: 'math-a-alg', title: 'One linear algebra or optimization course', kind: 'pick', count: 1, option: 'applied', minGrade: 'C-', from: ['MATH401', 'MATH405', 'MATH423'] },
    { id: 'math-a-num', title: 'One numerical analysis course', kind: 'pick', count: 1, option: 'applied', minGrade: 'C-', from: ['AMSC460', 'AMSC466'] },
    {
      id: 'math-a-app', title: 'One applied course', kind: 'pick', count: 1, option: 'applied', minGrade: 'C-',
      from: ['MATH416', 'MATH420', 'MATH424', 'MATH431', 'MATH452', 'MATH456', 'MATH462', 'MATH463', 'MATH464', 'MATH475'],
    },
    {
      id: 'math-a-depth', title: 'Depth: a one-year sequence', kind: 'pick', count: 1, option: 'applied', minGrade: 'C-',
      from: ['MATH410+MATH411', 'MATH410+MATH463', 'MATH416+MATH464', 'MATH462+MATH463', 'STAT410+STAT420'],
      overlap: ['math-a-req', 'math-a-stat', 'math-a-app'],
      note: 'A course here can also be one of the required courses above.',
    },
    {
      id: 'math-a-elec', title: '400-level MATH, AMSC or STAT electives, to reach eight courses', kind: 'pick', count: 0, option: 'applied', minGrade: 'C-',
      from: UPPER, exclude: NOT_ELECTIVE,
      note: `As many as you need for eight 400-level courses in all (often one). Not MATH461, MATH478, MATH480-MATH484 or STAT464. ${AT_UMD}`,
    },
    {
      id: 'math-a-seq', title: 'One supporting three-course sequence', kind: 'pick', count: 1, option: 'applied', minGrade: 'C-', from: SEQ12,
      note: `${SEQ_NOTE} The biology sequence is BSCI170, BSCI160 and BSCI180 with CHEM131 and CHEM132 (or CHEM146 and CHEM177). ASTR121 is for Astronomy majors; math majors get a seat only if one is open.`,
    },

    // Statistics track
    { id: 'math-s-req', title: 'Required 400-level courses', kind: 'all', option: 'statistics', minGrade: 'C-', items: ['MATH410', 'STAT410', 'STAT430'] },
    { id: 'math-s-num', title: 'One numerical analysis course', kind: 'pick', count: 1, option: 'statistics', minGrade: 'C-', from: ['AMSC460', 'AMSC466'] },
    { id: 'math-s-alg', title: 'One linear algebra or optimization course', kind: 'pick', count: 1, option: 'statistics', minGrade: 'C-', from: ['MATH401', 'MATH405', 'MATH423'] },
    { id: 'math-s-401', title: 'STAT401 or STAT420', kind: 'pick', count: 1, option: 'statistics', minGrade: 'C-', from: ['STAT401', 'STAT420'] },
    {
      id: 'math-s-two', title: 'Two more courses', kind: 'pick', count: 2, option: 'statistics', minGrade: 'C-',
      from: ['STAT4xx', 'MATH411', 'MATH420', 'MATH424', 'MATH464'], exclude: ['STAT464'],
      note: `Any 400-level STAT course except STAT464, or MATH411, MATH420, MATH424 or MATH464. ${AT_UMD}`,
    },
    { id: 'math-s-seq', title: 'One supporting three-course sequence', kind: 'pick', count: 1, option: 'statistics', minGrade: 'C-', from: SEQ8, note: SEQ_NOTE },

    // Secondary education track: seven 400-level courses
    { id: 'math-e-req', title: 'Required 400-level courses', kind: 'all', option: 'secondary', minGrade: 'C-', items: ['MATH410', 'MATH430', 'MATH402|MATH403', 'STAT400|STAT410'] },
    { id: 'math-e-one', title: 'One of these', kind: 'pick', count: 1, option: 'secondary', minGrade: 'C-', from: ['MATH406', 'MATH445', 'MATH446', 'MATH456', 'MATH475'] },
    {
      id: 'math-e-elec', title: '400-level MATH, AMSC or STAT electives, to reach seven courses', kind: 'pick', count: 2, option: 'secondary', minGrade: 'C-',
      from: UPPER, exclude: NOT_ELECTIVE,
      note: `Not MATH461, MATH478, MATH480-MATH484 or STAT464. MATH401, MATH406, MATH445, MATH470 and MATH475 suit future teachers. ${AT_UMD}`,
    },
    {
      id: 'math-e-educ', title: 'Education courses', kind: 'all', option: 'secondary',
      items: ['TLPL478D', 'TLPL477|TLPL488B', 'TLPL489D'],
      note: 'TLPL478D (1 credit), the diverse-learners seminar (2) and the internship TLPL489D (12), in the spring of senior year. You need admission to the College of Education first. The catalog’s TLPL488B is now TLPL477, same title.',
    },
    { id: 'math-e-seq', title: 'One supporting sequence', kind: 'pick', count: 1, option: 'secondary', minGrade: 'C-', from: SEQ_SEC, note: SEQ_NOTE },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'combined', option: 'traditional', title: 'Eight 400-level MATH, AMSC or STAT courses (24 credits)', groups: ['math-t-410', 'math-t-alg', 'math-t-num', 'math-t-stat', 'math-t-depth', 'math-t-elec'], minCredits: 24, labs: [] },
    { type: 'combined', option: 'applied', title: 'Eight 400-level MATH, AMSC or STAT courses (24 credits)', groups: ['math-a-req', 'math-a-stat', 'math-a-alg', 'math-a-num', 'math-a-app', 'math-a-depth', 'math-a-elec'], minCredits: 24, labs: [] },
    { type: 'combined', option: 'secondary', title: 'Seven 400-level MATH, AMSC or STAT courses (21 credits)', groups: ['math-e-req', 'math-e-one', 'math-e-elec'], minCredits: 21, labs: [] },
    { type: 'note', text: 'C- or better in every course required for the major, and a 2.0 average across the major.' },
  ],

  sample: TRADITIONAL,
};
