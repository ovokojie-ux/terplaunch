// Biological Sciences, B.S. (General Biology specialization). Copied by hand from the department's own documents, read Dec 4, 2026.
// Format: see shared/data/requirements/index.js.
const CAT_1 = ['BCHM465', 'BSCI370', 'BSCI381', 'BSCI382', 'BSCI405', 'BSCI410', 'BSCI411', 'BSCI412', 'BSCI414', 'BSCI415', 'BSCI416', 'BSCI471'];
const CAT_2 = ['BCHM462', 'BCHM464', 'BSCI331', 'BSCI332', 'BSCI342', 'BSCI343', 'BSCI353', 'BSCI355', 'BSCI357', 'BSCI404', 'BSCI406', 'BSCI417', 'BSCI420', 'BSCI422', 'BSCI423', 'BSCI424', 'BSCI425', 'BSCI430', 'BSCI431', 'BSCI432', 'BSCI433', 'BSCI436', 'BSCI437', 'BSCI442', 'BSCI443', 'BSCI446', 'BSCI447', 'BSCI450', 'BSCI451', 'BSCI452', 'BSCI453', 'BSCI455', 'BSCI456'];
const CAT_3 = ['BSCI333', 'BSCI334', 'BSCI335', 'BSCI337', 'BSCI360', 'BSCI361', 'BSCI363', 'BSCI366', 'BSCI392', 'BSCI393', 'BSCI400', 'BSCI401', 'BSCI403', 'BSCI426', 'BSCI462', 'BSCI464', 'BSCI467', 'BSCI473', 'BSCI476', 'BSCI477', 'BSCI481', 'BSCI483', 'BSCI484', 'BSCI487', 'BSCI494', 'BSCI497'];
// "Additional courses (optional)": count toward the area credits but not toward any one category.
const EXTRA = ['BSCI223', 'BSCI283', 'BSCI349', 'BSCI378H', 'BSCI398H', 'BSCI379', 'BSCI389', 'BSCI399'];
// Courses the curriculum marks as labs ("w/Lab" or "Lab"). BSCI223/283 count as area credit but not as an upper-level lab.
const ADVANCED_LABS = ['BSCI405', 'BSCI411', 'BSCI412', 'BSCI414', 'BSCI415', 'BCHM464', 'BSCI332', 'BSCI423', 'BSCI424', 'BSCI425', 'BSCI442', 'BSCI451', 'BSCI455', 'BSCI333', 'BSCI335', 'BSCI337', 'BSCI393', 'BSCI467', 'BSCI481', 'BSCI484', 'BSCI487', 'BSCI497', 'BSCI374', 'BSCI435'];
// Every lab course in the plan, for the two-labs-per-semester limit.
const ALL_LABS = [...ADVANCED_LABS, 'BSCI180', 'BSCI161', 'BSCI171', 'CHEM132', 'CHEM232', 'CHEM242', 'CHEM272', 'PHYS131', 'PHYS132'];

export default {
  id: 'biological-sciences',
  name: 'Biological Sciences',
  degree: 'B.S.',
  college: 'CMNS',
  subjects: ['BSCI'],
  track: 'General Biology (GENB)',
  effective: 'August 2026',
  sources: [
    { title: 'General Biology specialization, Department of Biology', url: 'https://bsci.umd.edu/future-students/major-specializations/general-biology' },
    { title: 'GENB Curriculum, effective August 2026 (department PDF)', url: 'https://bsci.umd.edu/sites/default/files/2026-09/genb-curriculum-2026.pdf' },
    { title: 'GENB Model Grad Plan, updated Summer 2026 (department PDF)', url: 'https://bsci.umd.edu/sites/default/files/2026-09/bsci_genb-fall-2026-gradplan-ada-2.pdf' },
    { title: 'Curricula and graduation plans (workload rules)', url: 'https://bsci.umd.edu/current-students/academic-advising/curricula-graduation-plans' },
  ],
  totalCredits: 120,
  labs: ALL_LABS,

  groups: [
    {
      id: 'bsci-basic', title: 'Basic program', kind: 'all', minGrade: 'C-',
      items: ['BSCI160', 'BSCI170', 'BSCI180|BSCI161+BSCI171', 'BSCI207', 'BSCI222|HLSC322', 'CMNS100|UNIV100|HLSC100|HACS100|HDCC105|HHUM105'],
      note: 'Take CMNS100 (or another approved first-year seminar) in your first semester. HLSC322 replaces BSCI222 only for ILS Honors students.',
    },
    {
      id: 'bsci-math', title: 'Math: two semesters', kind: 'all', minGrade: 'C-',
      items: ['MATH135+MATH136|MATH135+MATH140|MATH140+MATH141'],
      note: 'MATH120, 121, 220 and 221 do not count.',
    },
    {
      id: 'bsci-supporting', title: 'Supporting chemistry and physics', kind: 'all', minGrade: 'C-',
      items: ['CHEM131', 'CHEM132', 'CHEM231', 'CHEM232', 'CHEM241', 'CHEM242', 'CHEM271', 'CHEM272', 'PHYS131', 'PHYS132'],
      note: 'PHYS121 and 122 do not count.',
    },
    { id: 'bsci-biochem', title: 'Biochemistry', kind: 'all', minGrade: 'C-', items: ['BCHM461|BCHM463'] },
    {
      id: 'bsci-quant', title: 'One quantitative course', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['BIOM301', 'BSCI374', 'BSCI435', 'STAT400', 'STAT464'],
      note: 'MATH240 or higher can count with advisor approval.',
    },
    {
      id: 'bsci-area', title: 'GENB area courses: 20 credits, with at least one course from each of categories 1, 2 and 3', kind: 'pick', credits: 20, minGrade: 'C-',
      areas: { 1: CAT_1, 2: CAT_2, 3: CAT_3, extra: EXTRA },
      areaTitles: { 1: 'Category 1: Genetics and Evolution', 2: 'Category 2: Cell Biology, Development, and Physiology', 3: 'Category 3: Ecology, Behavior, and Organismal Biology', extra: 'Additional courses' },
      areaRule: { minPerArea: 1, only: ['1', '2', '3'] },
      note: 'A 1-credit lab needs a C- or better in its lecture to count. Research (BSCI379, 389, 399) counts for at most 8 credits across degrees.',
    },
  ],

  benchmarks: [
    { by: 45, items: ['BSCI160', 'BSCI170', 'BSCI180|BSCI161+BSCI171', 'CHEM131', 'CHEM132', 'CHEM231', 'CHEM232'], note: 'Benchmark One courses as marked on the curriculum (also MATH135 or MATH140). The exact credit deadline is on bsci.umd.edu/benchmarks.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'combined', title: 'Advanced program: at least 27 credits and at least two labs', groups: ['bsci-biochem', 'bsci-quant', 'bsci-area'], minCredits: 27, minLabs: 2, labs: ADVANCED_LABS },
    { type: 'maxPerTerm', title: 'Two labs or fewer per semester', labs: true, max: 2 },
    { type: 'maxCreditsPerTerm', title: 'CMNS limit: 17 credits per semester', max: 17 },
    { type: 'note', text: 'C- or better in each major course, and a 2.0 average across them.' },
  ],

  // The department's Model Grad Plan (15 + 15 + 16 + 14 + 14 + 16 + 16 + 15 = 121 credits).
  sample: [
    { label: 'Year 1 Fall', items: ['BSCI160', 'CHEM131', 'CHEM132', 'MATH135|MATH140', 'ENGL101', 'CMNS100'] },
    { label: 'Year 1 Spring', items: ['BSCI170', 'BSCI180', 'CHEM231', 'CHEM232', 'MATH136|MATH141', '@any'] },
    { label: 'Year 2 Fall', items: ['BSCI207', 'CHEM241', 'CHEM242', '@any', '@any', '@any'] },
    { label: 'Year 2 Spring', items: ['BSCI222', 'CHEM271', 'CHEM272', '@any', '@any'] },
    { label: 'Year 3 Fall', items: ['PHYS131', 'BCHM463|BCHM461', '#bsci-area/lab:4', '@any'] },
    { label: 'Year 3 Spring', items: ['PHYS132', '#bsci-area', '#bsci-area', '@FSPW', '@any'] },
    { label: 'Year 4 Fall', items: ['#bsci-quant', '#bsci-area/lab:4', '#bsci-area', '@any', '~3'] },
    { label: 'Year 4 Spring', items: ['#bsci-area', '#bsci-area', '@any', '@any', '~3'] },
  ],
};
