// Nutrition and Food Science, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the department's Food
// Science graduation plan for students starting Fall 2026 or later (Google Sheet), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The department's 4-year-plan page has a plan for Food Science only. Dietetics and Nutritional Science use
// TerpLaunch's layout (their option notes say so): the same chemistry sequence as the Food Science plan, with each
// NFSC course in the semester Testudo offers it (Fall 2026 and Spring 2027).
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/agriculture-natural-resources/nutrition-food-science/nutrition-food-science-major/';
const LAYOUT = 'TerpLaunch’s layout: the department posts no plan for this concentration. It follows the Food Science plan’s chemistry sequence, with each NFSC course in the semester it’s offered (most are fall-only or spring-only).';
const ALTERNATE = 'An alternate course can count with your advisor’s approval.';

// Food Science plan: 16 + 14 + 14 + 17 + 15 + 16 + 15 + 15 = 122 credits.
const FOOD = [
  { label: 'Year 1 Fall', items: ['MATH120|MATH140', 'NFSC112', 'CHEM131+CHEM132', 'BSCI170', 'ENGL101'] },
  { label: 'Year 1 Spring', items: ['MATH121|MATH141', 'NFSC100', 'CHEM231+CHEM232', 'BSCI180', 'COMM200'] },
  { label: 'Year 2 Fall', items: ['CHEM241+CHEM242', 'BSCI223', '@DSHS', '@DSHU'] },
  { label: 'Year 2 Spring', items: ['CHEM271+CHEM272', 'PHYS121', '@DSHU', '@DSHS', '~3'] },
  { label: 'Year 3 Fall', items: ['BCHM463', 'ENGL393', '@DVUP', '@DVUP|DVCC', 'BIOM301'] },
  { label: 'Year 3 Spring', items: ['NFSC414:4', 'NFSC430', 'NFSC434', '@SCIS', '@DSSP'] },
  { label: 'Year 4 Fall', items: ['NFSC421', 'NFSC422', 'NFSC423', '#nfsc-food-elective', '~3'] },
  { label: 'Year 4 Spring', items: ['NFSC412', 'NFSC431', 'NFSC398', 'NFSC450', '~3'] },
];

// Dietetics (TerpLaunch's layout): 16 + 14 + 14 + 16 + 17 + 15 + 15 + 13 = 120 credits.
const DIETETICS = [
  { label: 'Year 1 Fall', items: ['MATH115', 'NFSC112', 'CHEM131+CHEM132', 'BSCI170', 'ENGL101'] },
  { label: 'Year 1 Spring', items: ['NFSC100', 'CHEM231+CHEM232', 'BSCI180', 'PSYC100', '@FSOC'] },
  { label: 'Year 2 Fall', items: ['CHEM241+CHEM242', 'BSCI223', 'SOCY100', '@DSHU+SCIS'] },
  { label: 'Year 2 Spring', items: ['CHEM271+CHEM272', 'NFSC315', 'BIOM301', '@DSHU', '@DVUP'] },
  { label: 'Year 3 Fall', items: ['BCHM461', 'BSCI331+BSCI332', 'NFSC380', 'NFSC440', '@FSPW'] },
  { label: 'Year 3 Spring', items: ['BCHM462', 'BSCI450', 'BMGT364', 'NFSC470', '#nfsc-diet-elective'] },
  { label: 'Year 4 Fall', items: ['NFSC350', 'NFSC455', '#nfsc-diet-elective', '#nfsc-diet-elective'] },
  { label: 'Year 4 Spring', items: ['NFSC456', 'NFSC491', '#nfsc-diet-elective', '@DSSP'] },
];

// Nutritional Science (TerpLaunch's layout): 16 + 14 + 14 + 15 + 17 + 15 + 15 + 15 = 121 credits.
const NUTRITION = [
  { label: 'Year 1 Fall', items: ['MATH120', 'NFSC112', 'CHEM131+CHEM132', 'BSCI170', 'ENGL101'] },
  { label: 'Year 1 Spring', items: ['NFSC100', 'CHEM231+CHEM232', 'BSCI180', '@FSOC', '@DSHS+DVUP'] },
  { label: 'Year 2 Fall', items: ['CHEM241+CHEM242', 'BSCI223', '@DSHU+SCIS', '@DSHS'] },
  { label: 'Year 2 Spring', items: ['CHEM271+CHEM272', 'PHYS121', 'BSCI222', 'NFSC315'] },
  { label: 'Year 3 Fall', items: ['BCHM461', 'BSCI331+BSCI332', 'NFSC440', 'BIOM301', '@FSPW'] },
  { label: 'Year 3 Spring', items: ['BCHM462', 'BSCI450', '@DSHU', '@DVCC', '@DSSP'] },
  { label: 'Year 4 Fall', items: ['BCHM464', 'NFSC421', '#nfsc-nutri-elective', '@DSSP', '~3'] },
  { label: 'Year 4 Spring', items: ['BCHM465', 'NFSC450', '~3', '~3', '~3'] },
];

export default {
  id: 'nutrition-and-food-science',
  name: 'Nutrition and Food Science',
  degree: 'B.S.',
  college: 'AGNR',
  subjects: ['NFSC'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Nutrition and Food Science Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'NFSC Food Science graduation plan, Fall 2026 and later (department Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1V3Ph4mzQ6xihXvcdppEfJB1zBvFV4Xnn_2dSlfg7u_A/edit?usp=sharing' },
  ],
  totalCredits: 120,
  sampleCredits: 122,
  options: [
    { id: 'food', name: 'Food Science', default: true, note: 'The department’s plan for students starting Fall 2026 or later. NFSC412 and NFSC414 alternate spring semesters (NFSC414 in even years, NFSC412 in odd years), so swap them to match the year you started.' },
    { id: 'dietetics', name: 'Dietetics', sample: DIETETICS, sampleCredits: 120, note: LAYOUT },
    { id: 'nutrition', name: 'Nutritional Science', sample: NUTRITION, sampleCredits: 121, note: LAYOUT },
  ],

  groups: [
    {
      id: 'nfsc-base', title: 'Base curriculum for every concentration', kind: 'all', minGrade: 'C-',
      items: ['NFSC100', 'NFSC112', 'BSCI170', 'BSCI180|BSCI171', 'BSCI223', 'CHEM131', 'CHEM132', 'CHEM231', 'CHEM232', 'CHEM241', 'CHEM242', 'CHEM271', 'CHEM272'],
    },

    // Dietetics
    {
      id: 'nfsc-diet-req', title: 'Dietetics: required courses', kind: 'all', option: 'dietetics', minGrade: 'C-',
      items: ['NFSC315', 'NFSC350', 'NFSC380', 'NFSC440', 'NFSC470', 'NFSC455', 'NFSC456', 'NFSC491', 'BCHM461', 'BCHM462', 'BMGT364', 'BSCI331+BSCI332', 'BSCI450', 'MATH113|MATH115', 'PSYC100', 'EDMS451|BIOM301', 'SOCY100'],
    },
    {
      id: 'nfsc-diet-elective', title: 'Dietetics: restricted electives (12 credits)', kind: 'pick', count: 4, credits: 12, option: 'dietetics', minGrade: 'C-',
      from: ['AREC250', 'BMGT220', 'BMGT360', 'BSCI222', 'BSCI422', 'EDCP210', 'KNES360', 'NFSC421', 'NFSC425', 'NFSC430', 'NFSC498', 'NFSC450'], note: ALTERNATE,
    },

    // Food Science
    {
      id: 'nfsc-food-req', title: 'Food Science: required courses', kind: 'all', option: 'food', minGrade: 'C-',
      items: ['NFSC398', 'NFSC412', 'NFSC414', 'NFSC421', 'NFSC422', 'NFSC423', 'NFSC430', 'NFSC431', 'NFSC434', 'NFSC450', 'BCHM463', 'BIOM301', 'MATH120|MATH140', 'MATH121|MATH141', 'PHYS121'],
    },
    {
      id: 'nfsc-food-elective', title: 'Food Science: one restricted elective (3 credits)', kind: 'pick', count: 1, credits: 3, option: 'food', minGrade: 'C-',
      from: ['AREC250', 'BMGT220', 'BMGT360', 'BSCI222', 'BMGT364', 'BSCI422', 'ENST333', 'KNES360', 'NFSC425'], note: ALTERNATE,
    },

    // Nutritional Science
    {
      id: 'nfsc-nutri-req', title: 'Nutritional Science: required courses', kind: 'all', option: 'nutrition', minGrade: 'C-',
      items: ['NFSC315', 'NFSC421', 'NFSC440', 'NFSC450', 'BCHM461', 'BCHM462', 'BCHM464', 'BCHM465', 'BIOM301', 'BSCI222', 'BSCI331+BSCI332', 'BSCI450', 'MATH120|MATH140', 'PHYS121'],
    },
    {
      id: 'nfsc-nutri-elective', title: 'Nutritional Science: one restricted elective (3 credits)', kind: 'pick', count: 1, credits: 3, option: 'nutrition', minGrade: 'C-',
      from: ['BSCI410', 'BSCI422', 'BSCI430', 'BSCI447', 'NFSC380', 'NFSC455', 'NFSC456', 'NFSC470'], note: ALTERNATE,
    },
  ],

  benchmarks: [
    { by: 30, option: 'food', items: ['NFSC100', 'NFSC112', 'BSCI170', 'CHEM231+CHEM232'], minGrade: 'C-', note: 'Benchmark 1, by 30 credits (two semesters).' },
    { by: 60, option: 'food', items: ['CHEM271+CHEM272', 'BSCI223'], minGrade: 'C-', note: 'Benchmark 2, by 60 credits (four semesters).' },
    { by: 90, option: 'food', items: ['BCHM463'], minGrade: 'C-', note: 'Benchmark 3, by the end of six semesters (90 credits). Also due: at least two of NFSC430, NFSC431 and NFSC434.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course for the major: all required NFSC courses and the required courses in other departments.' },
  ],

  sample: FOOD,
};
