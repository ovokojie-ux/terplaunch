// Psychology, B.A. or B.S. Copied by hand from the department's and the BSOS advising center's own pages, read Dec 4, 2026.
// Format: see shared/data/requirements/index.js.
const THEME_I = ['PSYC202', 'PSYC206', 'PSYC301', 'PSYC302', 'PSYC304', 'PSYC307', 'PSYC310', 'PSYC341', 'PSYC355', 'PSYC401', 'PSYC402', 'PSYC403', 'PSYC404', 'PSYC406', 'PSYC407', 'PSYC411', 'PSYC413', 'PSYC414', 'PSYC417', 'PSYC431', 'PSYC440', 'PSYC442', 'PSYC443', 'PSYC455', 'PSYC489C', 'PSYC489G', 'PSYC489J', 'PSYC489N', 'PSYC489X'];
const THEME_II = ['PSYC210', 'PSYC234', 'PSYC262', 'PSYC330', 'PSYC332', 'PSYC336', 'PSYC344', 'PSYC353', 'PSYC381', 'PSYC391', 'PSYC425', 'PSYC432', 'PSYC433', 'PSYC435', 'PSYC436', 'PSYC437', 'PSYC457', 'PSYC459A', 'PSYC489A', 'PSYC489D', 'PSYC489E', 'PSYC489M', 'PSYC489O', 'PSYC489Q', 'PSYC489V', 'PSYC489W'];
const THEME_III = ['PSYC221', 'PSYC221H', 'PSYC232', 'PSYC237', 'PSYC309D', 'PSYC334', 'PSYC354', 'PSYC356', 'PSYC357', 'PSYC361', 'PSYC362', 'PSYC416', 'PSYC420', 'PSYC424', 'PSYC426', 'PSYC447', 'PSYC450', 'PSYC456', 'PSYC460', 'PSYC463', 'PSYC464', 'PSYC465', 'PSYC489F', 'PSYC489I', 'PSYC489J', 'PSYC489K', 'PSYC489L', 'PSYC489P', 'PSYC489T', 'PSYC489Y'];
// 4-credit PSYC labs (bold on the department's course list).
const PSYC_LABS = ['PSYC401', 'PSYC407', 'PSYC417', 'PSYC440', 'PSYC433', 'PSYC457', 'PSYC459A', 'PSYC420', 'PSYC450', 'PSYC456'];

// B.S. list (department PDF, updated Feb 2, 2022). Lecture/lab pairs written as one item.
const BS = [
  'BSCI201', 'BSCI202', 'BSCI207', 'BSCI222', 'BSCI223', 'BSCI224', 'BSCI230', 'BSCI330', 'BSCI312', 'BSCI338*', 'BSCI342', 'BSCI360', 'BSCI361', 'BSCI363', 'BSCI370', 'BSCI375', 'BSCI380', 'BSCI390', 'BSCI394', 'BSCI410', 'BSCI412', 'BSCI413', 'BSCI414', 'BSCI415', 'BSCI416', 'BSCI417', 'BSCI420', 'BSCI421', 'BSCI422', 'BSCI423', 'BSCI424', 'BSCI425', 'BSCI426', 'BSCI430', 'BSCI433', 'BSCI434', 'BSCI436', 'BSCI437', 'BSCI440', 'BSCI441', 'BSCI442', 'BSCI443', 'BSCI444', 'BSCI445', 'BSCI446', 'BSCI447', 'BSCI451', 'BSCI462', 'BSCI463', 'BSCI464', 'BSCI465', 'BSCI470', 'BSCI471', 'BSCI473', 'BSCI474', 'BSCI485',
  'BCHM261', 'BCHM461', 'BCHM462', 'BCHM463', 'BCHM464', 'BCHM465', 'BCHM485',
  'CHEM227', 'CHEM231+CHEM232', 'CHEM237', 'CHEM241+CHEM242', 'CHEM247', 'CHEM271+CHEM272', 'CHEM276+CHEM277', 'CHEM401', 'CHEM403', 'CHEM425', 'CHEM441', 'CHEM450', 'CHEM460', 'CHEM474', 'CHEM481', 'CHEM482', 'CHEM483+CHEM484', 'CHEM491', 'CHEM492', 'CHEM493',
  'CMSC114', 'CMSC131', 'CMSC132', 'CMSC212', 'CMSC214', 'CMSC250', 'CMSC311', 'CMSC330', 'CMSC351', 'CMSC411', 'CMSC412', 'CMSC414', 'CMSC415', 'CMSC417', 'CMSC420', 'CMSC421', 'CMSC422', 'CMSC423', 'CMSC424', 'CMSC426', 'CMSC427', 'CMSC430', 'CMSC433', 'CMSC434', 'CMSC435', 'CMSC450', 'CMSC451', 'CMSC452', 'CMSC456', 'CMSC460', 'CMSC462', 'CMSC466', 'CMSC475', 'CMSC477',
  'MATH121', 'MATH131', 'MATH141', 'MATH221', 'MATH241', 'MATH242', 'MATH246', 'MATH274', 'MATH310', 'MATH340', 'MATH341', 'MATH400', 'MATH401', 'MATH402', 'MATH403', 'MATH404', 'MATH405', 'MATH406', 'MATH410', 'MATH411', 'MATH412', 'MATH414', 'MATH420', 'MATH424', 'MATH430', 'MATH431', 'MATH432', 'MATH436', 'MATH437', 'MATH445', 'MATH446', 'MATH450', 'MATH452', 'MATH456', 'MATH461', 'MATH462', 'MATH463', 'MATH464', 'MATH475',
  'NEUR305', 'NEUR306', 'NEUR405',
  'PHYS141', 'PHYS142', 'PHYS161', 'PHYS165', 'PHYS171+PHYS174', 'PHYS260', 'PHYS261', 'PHYS270', 'PHYS271', 'PHYS272', 'PHYS273', 'PHYS275', 'PHYS276', 'PHYS374', 'PHYS375', 'PHYS401', 'PHYS402', 'PHYS404', 'PHYS405', 'PHYS406', 'PHYS410', 'PHYS411', 'PHYS420', 'PHYS426', 'PHYS429', 'PHYS431', 'PHYS441', 'PHYS451', 'PHYS461', 'PHYS463', 'PHYS465', 'PHYS474', 'PHYS483', 'PHYS485',
  'PSYC302', 'PSYC304', 'PSYC341', 'PSYC355', 'PSYC401', 'PSYC403', 'PSYC406', 'PSYC407', 'PSYC414', 'PSYC417', 'PSYC420', 'PSYC433', 'PSYC437', 'PSYC440', 'PSYC450', 'PSYC464',
  'STAT400', 'STAT401', 'STAT405', 'STAT410', 'STAT420', 'STAT430', 'STAT440', 'STAT464', 'STAT470',
];
// Bold and underlined (labs) on that list.
const BS_LABS = ['BSCI201', 'BSCI202', 'BSCI222', 'BSCI223', 'BSCI224', 'BSCI230', 'BSCI330', 'BSCI312', 'BSCI380', 'BSCI412', 'BSCI414', 'BSCI415', 'BSCI421', 'BSCI424', 'BSCI434', 'BSCI442', 'BSCI445', 'BSCI474', 'BSCI485', 'BCHM465', 'CHEM227', 'CHEM231+CHEM232', 'CHEM241+CHEM242', 'CHEM271+CHEM272', 'CHEM276+CHEM277', 'CHEM425', 'CHEM483+CHEM484', 'CHEM491', 'CHEM492', 'CHEM493', 'CMSC114', 'CMSC131', 'CMSC132', 'CMSC214', 'CMSC330', 'CMSC412', 'NEUR405', 'PHYS141', 'PHYS142', 'PHYS171+PHYS174', 'PHYS261', 'PHYS271', 'PHYS275', 'PHYS276', 'PHYS375', 'PSYC401', 'PSYC407', 'PSYC417', 'PSYC420', 'PSYC433', 'PSYC440', 'PSYC450'];

export default {
  id: 'psychology',
  name: 'Psychology',
  degree: 'B.A. or B.S.',
  college: 'BSOS',
  subjects: ['PSYC'],
  effective: 'Students who added the major after Fall 2021 schedule adjustment',
  sources: [
    { title: 'Degree Requirements (BS and BA), Department of Psychology', url: 'https://psyc.umd.edu/undergraduate/degree-requirements-bs-and-ba' },
    { title: 'PSYC Courses and themes, Department of Psychology', url: 'https://psyc.umd.edu/undergraduate/psyc-courses-psyc-syllabi' },
    { title: 'B.S. additional mathematics and science courses (department PDF)', url: 'https://psyc.umd.edu/sites/psyc.umd.edu/files/2025-03/BS%20Revised%202022_0.pdf' },
    { title: 'Psychology Major Checklist and Sample Four Year Plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1bMx-aAXSCQ0H-apAANTWjPkLE5axnvFLGtf0ET8aMYE/edit' },
  ],
  totalCredits: 120,
  // On the 2022 B.S. list but not in Testudo (Fall 2026, Spring 2027) or PlanetTerp, so probably retired. Kept as written.
  unverified: Object.fromEntries(['BSCI390', 'BSCI470', 'CHEM450', 'CHEM491', 'CHEM493', 'CMSC415', 'CMSC450', 'CMSC462', 'PHYS429', 'PHYS451', 'PHYS461', 'PHYS463']
    .map(c => [c, 'On the B.S. course list (updated Feb 2022); no such course in Testudo or PlanetTerp now.'])),
  options: [
    { id: 'ba', name: 'Bachelor of Arts (B.A.)', default: true },
    { id: 'bs', name: 'Bachelor of Science (B.S.)', adds: ['psyc-bs'], note: 'All B.A. requirements plus three more math or science courses (10 credits, one a lab).' },
  ],

  groups: [
    {
      id: 'psyc-gateway', title: 'Gateway courses', kind: 'all', minGrade: 'C-',
      items: ['PSYC100', 'BSCI170|BSCI171', 'MATH120|MATH136|MATH140'],
      note: 'PSYC100 needs a B- or higher. With AP or IB credit for PSYC100, take PSYC221 instead and earn a B- or higher. MATH136 is only for Biological Sciences majors.',
    },
    { id: 'psyc-foundation', title: 'Foundation courses', kind: 'all', minGrade: 'C-', items: ['PSYC200', 'PSYC300'] },
    {
      id: 'psyc-themes', title: 'Two courses from each of the three themes', kind: 'pick', count: 6, minGrade: 'C-',
      areas: { I: THEME_I, II: THEME_II, III: THEME_III },
      areaTitles: { I: 'Theme I: Mind, Brain, and Behavior', II: 'Theme II: Mental Health and Interventions', III: 'Theme III: Social, Developmental, and Organizational Studies' },
      areaRule: { minPerArea: 2 },
    },
    {
      id: 'psyc-multicultural', title: 'One multicultural PSYC course (can also be a theme course)', kind: 'pick', count: 1, minGrade: 'C-', overlap: ['psyc-themes', 'psyc-400', 'psyc-400-lab'],
      from: ['PSYC232', 'PSYC262', 'PSYC336', 'PSYC354', 'PSYC391', 'PSYC447', 'PSYC489E', 'PSYC489F', 'PSYC489Q'],
      note: 'PSYC489Q is marked on the course list but not on the requirements page; check with an advisor before counting on it.',
    },
    {
      id: 'psyc-400', title: 'Two 400-level PSYC courses that are not labs (can also be theme courses)', kind: 'pick', count: 2, minGrade: 'C-', overlap: ['psyc-themes', 'psyc-multicultural'],
      from: ['PSYC4xx'], exclude: [...PSYC_LABS, 'PSYC478', 'PSYC479'],
    },
    {
      id: 'psyc-400-lab', title: 'One 400-level PSYC lab, after 85 credits (can also be a theme course)', kind: 'pick', count: 1, minGrade: 'C-', overlap: ['psyc-themes', 'psyc-multicultural'],
      from: PSYC_LABS.filter(c => c.startsWith('PSYC4')), afterCredits: 85,
    },
    {
      id: 'psyc-bs', title: 'B.S.: three more math or science courses, at least 10 credits, one a lab', kind: 'pick', count: 3, credits: 10, option: 'bs',
      from: BS, labs: BS_LABS, minLabs: 1,
      note: 'PSYC courses used here do not count toward the themes or the 400-level requirement. Needs a 2.0 average across these courses.',
    },
  ],

  benchmarks: [
    { by: 45, items: ['PSYC100', 'BSCI170|BSCI171', 'MATH120|MATH136|MATH140'], note: 'PSYC100 with B- or higher (or PSYC221 with B- if you have AP or IB credit for PSYC100); the others with C- or higher. AP and IB credit does not count toward the 45.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'courseCount', title: '11 PSYC courses, at least 35 credits, beyond the gateway', match: ['PSYCxxx'], exclude: ['PSYC100', 'PSYC309A', 'PSYC389', 'PSYC478', 'PSYC479'], excludeGroups: ['psyc-bs'], minCourses: 11, minCredits: 35 },
    { type: 'maxPerTerm', title: 'No more than 3 PSYC courses in one semester', match: ['PSYCxxx'], exclude: ['PSYC123', 'PSYC303', 'PSYC309G', 'PSYC309P', 'PSYC309R', 'PSYC389', 'PSYC478', 'PSYC479'], max: 3 },
    { type: 'note', text: '2.0 average in courses used for the major; C- or higher in each.' },
    { type: 'note', text: '15 of your final 30 credits at the 300-400 level; 12 upper-level major credits at UMD; at least 30 credits at UMD.' },
  ],

  // BSOS advising's sample four-year plan (16 + 15 + 15 + 16 + 16 + 15 + 14 + 13 = 120 credits).
  // The plan's note says two Distributive Studies courses (starred: DSHU, DSHS) must also be Big Question (SCIS)
  // courses; the +SCIS tags show one way to place them.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120|MATH140:3', 'PSYC100', '@DSHU+SCIS', '~3', 'UNIV100|BSOS361:1'] },
    { label: 'Year 1 Spring', items: ['PSYC200', 'BSCI170', '@FSOC', '~3', '~3'] },
    { label: 'Year 2 Fall', items: ['#psyc-themes/III', '@DSHS+SCIS', '@DSHU', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['#psyc-themes/I', '#psyc-bs', '@DSNL:4', '@DVUP', '~3'] },
    { label: 'Year 3 Fall', items: ['PSYC300', '#psyc-themes/II', '#psyc-themes/III', '@FSPW', '~3'] },
    { label: 'Year 3 Spring', items: ['#psyc-themes/I', '#psyc-multicultural', '#psyc-bs', '@DSSP', '~3'] },
    { label: 'Year 4 Fall', items: ['#psyc-themes/II', '#psyc-400', '#psyc-bs', '~3', '~2'] },
    { label: 'Year 4 Spring', items: ['#psyc-400-lab:4', '#psyc-400', '@DVUP|DVCC', '~3'] },
  ],
};
