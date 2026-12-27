// Physics, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the Physics Department's "Physics Major
// Specialization Requirements and Plans" (linked from its Degree Requirements page), read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// Four specializations, each with the department's sample schedule. The schedules mostly say "Elective/Gen Ed"; the
// tags here show one way to place Gen Ed, and the rest are free electives. Two schedules list a fall total one lower
// than their courses add up to (Year 2 Fall of the Physics and Education plans); the courses are kept as listed.
// The college's benchmark page still uses older track names and courses (PHYS174, PHYS274), so no benchmarks are
// copied here.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/computer-mathematical-natural-sciences/physics/physics-major/';
const PLANS = 'https://docs.google.com/document/d/1N21ppgKrQJRXlUopLHYxV0BUBVKM182xYiTIliwB2Ww/edit?usp=sharing';
const ELECTIVE_NOTE = 'Any approved 400-level PHYS course not used for another requirement. With a second major in CMNS or Engineering, an upper-level course from that program can stand in for one.';
const PHYSICS_ONLY = ['PHYS401', 'PHYS402', 'PHYS404', 'PHYS405', 'PHYS406', 'PHYS407', 'PHYS410', 'PHYS413'];

// Physics (14 + 15 + 16 + 15 + 16 + 15 + 15 + 15 = 121 credits).
const PHYSICS = [
  { label: 'Year 1 Fall', items: ['MATH140', 'PHYS170', '@FSOC', '@DSHS+SCIS', 'ENGL101'] },
  { label: 'Year 1 Spring', items: ['MATH141', 'PHYS171', 'PHYS275', '@DSHU+SCIS', '~3'] },
  { label: 'Year 2 Fall', items: ['MATH241', 'PHYS272', 'PHYS265', '@DSHS+DVUP', '~3'] },
  { label: 'Year 2 Spring', items: ['MATH243', 'PHYS273', 'PHYS276', '@DSHU+DVUP|DVCC', '~3'] },
  { label: 'Year 3 Fall', items: ['PHYS313', 'PHYS371', 'PHYS375', '@FSPW', '~3'] },
  { label: 'Year 3 Spring', items: ['PHYS401', 'PHYS413', '@DSSP', '~3', '~2'] },
  { label: 'Year 4 Fall', items: ['PHYS402', 'PHYS404', '#phys-electives', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['PHYS405', 'PHYS410', '#phys-electives', '~3', '~3'] },
];

// Applied Physics (15 a semester, 120 credits).
const APPLIED = [
  { label: 'Year 1 Fall', items: ['MATH140', 'PHYS170', 'ENGL101', '@FSOC', '~4'] },
  { label: 'Year 1 Spring', items: ['MATH141', 'PHYS171', 'PHYS275', 'ENME272', '@DSHS+SCIS', '~1'] },
  { label: 'Year 2 Fall', items: ['MATH241', 'PHYS272', 'PHYS265', '~5'] },
  { label: 'Year 2 Spring', items: ['MATH243', 'PHYS273', 'PHYS276', '@DSHU+SCIS', '@DSHS+DVUP'] },
  { label: 'Year 3 Fall', items: ['PHYS313', 'PHYS371', 'PHYS375', '@DSHU+DVUP|DVCC', '~2'] },
  { label: 'Year 3 Spring', items: ['PHYS401', 'PHYS413', 'PHYS456', '@FSPW', '~2'] },
  { label: 'Year 4 Fall', items: ['PHYS404', '#phys-applied-circuits', '@DSSP', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['PHYS474', '#phys-applied-elective', '~3', '~3', '~3'] },
];

// Biophysics (15 + 16 + 14 + 16 + 14 + 15 + 15 + 15 = 120 credits). The plan's last-year choice is PHYS375 or a
// 400-level BSCI course; PHYS375 is shown.
const BIOPHYSICS = [
  { label: 'Year 1 Fall', items: ['MATH140', 'PHYS170', 'ENGL101', 'BSCI170', 'BSCI180|BSCI171', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['MATH141', 'PHYS171', 'PHYS275', 'CHEM131', 'CHEM132', '@DSHS+SCIS'] },
  { label: 'Year 2 Fall', items: ['MATH241', 'PHYS272', 'CHEM231', 'CHEM232', 'PHYS265'] },
  { label: 'Year 2 Spring', items: ['MATH243', 'PHYS273', 'PHYS276', 'CHEM241', 'CHEM242', '@DSHU+SCIS'] },
  { label: 'Year 3 Fall', items: ['PHYS313', 'CHEM271', 'CHEM272', '@DSHS+DVUP', '@DSHU+DVUP|DVCC'] },
  { label: 'Year 3 Spring', items: ['PHYS371', 'BSCI331+BSCI332', 'BCHM461', '@FSPW', '~2'] },
  { label: 'Year 4 Fall', items: ['PHYS404', 'PHYS483', '@DSSP', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['PHYS375', '#phys-bio-elective', '~3', '~3', '~3'] },
];

// Education (15 + 15 + 16 + 15 + 16 + 14 + 14 + 15 = 120 credits). TLPL102 and TLPL401 are Scholarship in Practice,
// TLPL401 is also Cultural Competence, and TLPL414 is History and Social Sciences.
const EDUCATION = [
  { label: 'Year 1 Fall', items: ['MATH140', 'PHYS170', 'TLPL101', 'ENGL101', '@FSOC', '@DSHS+SCIS'] },
  { label: 'Year 1 Spring', items: ['MATH141', 'PHYS171', 'PHYS275', 'TLPL102', '@DSHU+SCIS', '~1'] },
  { label: 'Year 2 Fall', items: ['MATH241', 'PHYS272', 'PHYS265', 'TLPL401', '~3'] },
  { label: 'Year 2 Spring', items: ['MATH243', 'PHYS273', 'PHYS276', '@DSHU+DVUP', '~3'] },
  { label: 'Year 3 Fall', items: ['PHYS313', 'PHYS371', 'TLPL414', '~3', '~3'] },
  { label: 'Year 3 Spring', items: ['PHYS375', 'TLPL415', '@FSPW', '~3', '~2'] },
  { label: 'Year 4 Fall', items: ['EDHD426', '#phys-edu-one', '~3', '~3', '~2'] },
  { label: 'Year 4 Spring', items: ['#phys-edu-elective', '~3', '~3', '~3', '~3'] },
];

export default {
  id: 'physics',
  name: 'Physics',
  degree: 'B.S.',
  college: 'CMNS',
  subjects: ['PHYS'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Physics Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Physics Major Specialization Requirements and Plans (Physics Department)', url: PLANS },
    { title: 'Degree Requirements and Policies (Physics Department)', url: 'https://umdphysics.umd.edu/academics/undergraduate/ugrad-requirements.html' },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  options: [
    { id: 'physics', name: 'Physics', default: true },
    { id: 'applied', name: 'Applied Physics', sample: APPLIED, sampleCredits: 120 },
    { id: 'biophysics', name: 'Biophysics', sample: BIOPHYSICS, sampleCredits: 120, note: 'Thinking about medical school? See a pre-health advisor (prehealth.umd.edu) about more courses.' },
    { id: 'education', name: 'Education Physics', sample: EDUCATION, sampleCredits: 120, note: 'For students earning a teaching certificate through the College of Education; the certificate needs admission to the Secondary Education program and more courses there.' },
  ],

  groups: [
    {
      id: 'phys-intro', title: 'Introductory physics and math (all specializations)', kind: 'all', minGrade: 'C-',
      items: ['PHYS170', 'PHYS171', 'PHYS265|PHYS474', 'PHYS272', 'PHYS273', 'PHYS275', 'PHYS276', 'MATH140', 'MATH141', 'MATH241', 'MATH243|MATH240+MATH246'],
      note: 'With programming experience you can take PHYS474 instead of PHYS265 (it can also count as an advanced elective). PHYS170 is for incoming first-year students.',
    },

    // Physics
    {
      id: 'phys-core', title: 'Upper-level physics', kind: 'all', option: 'physics', minGrade: 'C-',
      items: ['PHYS313', 'PHYS371', 'PHYS375', 'PHYS401', 'PHYS402', 'PHYS404', 'PHYS405|PHYS406+PHYS407', 'PHYS410', 'PHYS413'],
      note: 'PHYS406 with PHYS407 can stand in for PHYS405.',
    },
    { id: 'phys-electives', title: 'Two advanced physics electives', kind: 'pick', count: 2, option: 'physics', minGrade: 'C-', from: ['PHYS4xx'], exclude: PHYSICS_ONLY, note: ELECTIVE_NOTE },

    // Applied Physics
    { id: 'phys-applied-core', title: 'Applied physics courses', kind: 'all', option: 'applied', minGrade: 'C-', items: ['ENME272', 'PHYS313', 'PHYS371', 'PHYS375', 'PHYS401', 'PHYS404', 'PHYS413', 'PHYS474', 'PHYS456'] },
    { id: 'phys-applied-circuits', title: 'Electronics', kind: 'pick', count: 1, option: 'applied', minGrade: 'C-', from: ['PHYS485', 'PHYS487'] },
    { id: 'phys-applied-elective', title: 'An advanced physics elective (3-4 credits)', kind: 'pick', count: 1, option: 'applied', minGrade: 'C-', from: ['PHYS4xx'], exclude: ['PHYS401', 'PHYS404', 'PHYS413', 'PHYS456', 'PHYS474', 'PHYS485', 'PHYS487'], note: ELECTIVE_NOTE },

    // Biophysics
    {
      id: 'phys-bio-core', title: 'Biology, chemistry and biophysics', kind: 'all', option: 'biophysics', minGrade: 'C-',
      items: ['BSCI170', 'BSCI180|BSCI171', 'CHEM131', 'CHEM132', 'CHEM231', 'CHEM232', 'CHEM241', 'CHEM242', 'CHEM271', 'CHEM272', 'BSCI330|BSCI331+BSCI332', 'BCHM461', 'PHYS313', 'PHYS371', 'PHYS404', 'PHYS483', 'PHYS375|BSCI4xx'],
      note: 'PHYS375 or an approved 400-level BSCI course. The catalog names BSCI330 (Cell Biology and Physiology, 4 credits), which is now taught as BSCI331 with its lab BSCI332.',
    },
    { id: 'phys-bio-elective', title: 'An advanced physics elective', kind: 'pick', count: 1, option: 'biophysics', minGrade: 'C-', from: ['PHYS4xx'], exclude: ['PHYS404', 'PHYS483'], note: ELECTIVE_NOTE },

    // Education
    {
      id: 'phys-edu-core', title: 'Education and physics courses', kind: 'all', option: 'education', minGrade: 'C-',
      items: ['TLPL101', 'TLPL102', 'TLPL401', 'TLPL414', 'TLPL415', 'EDHD426', 'PHYS313', 'PHYS371', 'PHYS375'],
      note: 'PHYS375 can be replaced by another approved, non-seminar 400-level PHYS course (3-4 credits) not used elsewhere.',
    },
    { id: 'phys-edu-one', title: 'One upper-level physics course', kind: 'pick', count: 1, option: 'education', minGrade: 'C-', from: ['PHYS401', 'PHYS404', 'PHYS410', 'PHYS413'] },
    { id: 'phys-edu-elective', title: 'An advanced physics elective (3-4 credits)', kind: 'pick', count: 1, option: 'education', minGrade: 'C-', from: ['PHYS4xx'], note: ELECTIVE_NOTE },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course required for the major.' },
  ],

  sample: PHYSICS,
};
