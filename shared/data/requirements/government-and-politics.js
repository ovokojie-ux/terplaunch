// Government and Politics, B.A. or B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the BSOS advising
// center's sample four-year plans, read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog sends students to the department's website for its approved lists (foreign languages, Quantitative
// Skills courses, B.S. methods courses). That site isn't reachable from our build, so those slots stay open.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/behavioral-social-sciences/government-politics/government-politics-major/';
const GVPT_SITE = 'gvpt.umd.edu/undergraduate/major-requirements';
const MATH = 'STAT100|MATH107|MATH113|MATH115|MATH120|MATH135|MATH136|MATH140';

export default {
  id: 'government-and-politics',
  name: 'Government and Politics',
  degree: 'B.A. or B.S.',
  college: 'BSOS',
  subjects: ['GVPT'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Government and Politics Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'GVPT B.A. Major Checklist and Sample Four Year Plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1ru7j6Xa7uMhbM9VDCn6eLY0cKs_t7E_dWL9BC2l6Dn4/view' },
    { title: 'GVPT B.S. Major Checklist and Sample Four Year Plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/114JVHCjsIh_t-SOQk2AHVN4lqfiglPbe6YIUzU6Amh8/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  options: [
    { id: 'ba', name: 'Bachelor of Arts (B.A.)', default: true },
    {
      id: 'bs', name: 'Bachelor of Science (B.S.)',
      note: 'More research methods: GVPT320, an upper-level methods course and two upper-level quantitative methods courses.',
      // BSOS advising's B.S. sample plan (16 + 15 + 15 + 16 + 16 + 15 + 15 + 12 = 120 credits).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', `${MATH}:3`, 'GVPT170', '@DSHU+SCIS', '~3', 'UNIV100:1'] },
        { label: 'Year 1 Spring', items: ['GVPT201', '#gvpt-bs-choice', '@FSAR', '~3', '~3'] },
        { label: 'Year 2 Fall', items: ['ECON200', 'GVPT320', '@FSOC', '@DSNS+SCIS', '~3'] },
        { label: 'Year 2 Spring', items: ['#gvpt-bs-foundational', '@DSNL:4', '@DSHU', '@DVUP|DVCC', '~3'] },
        { label: 'Year 3 Fall', items: ['#gvpt-bs-methods', '#gvpt-bs-choice', '#gvpt-bs-quant', '#gvpt-language:4', '~3'] },
        { label: 'Year 3 Spring', items: ['#gvpt-bs-upper', '#gvpt-bs-quant', '@DSSP', '@DVUP', '~3'] },
        { label: 'Year 4 Fall', items: ['#gvpt-bs-upper', '#gvpt-bs-qmethods', '@FSPW', '~3', '~3'] },
        { label: 'Year 4 Spring', items: ['#gvpt-bs-upper', '#gvpt-bs-qmethods', '~3', '~3'] },
      ],
    },
  ],

  groups: [
    {
      id: 'gvpt-core', title: 'Required courses', kind: 'all', minGrade: 'C-',
      items: ['GVPT170', MATH, 'GVPT201', 'ECON200'],
      note: 'Math: one of STAT100, MATH107, MATH113, MATH115, MATH120, MATH135, MATH136 or MATH140. ECON200 is part of the skills requirement.',
    },
    {
      id: 'gvpt-language', title: 'A foreign language through the elementary level', kind: 'pick', count: 1,
      chooseFrom: `the department’s approved foreign language list (${GVPT_SITE}); you may be exempt if you show proficiency`,
      note: '4 to 12 credits, depending on the language and where you start.',
    },
    // B.A.
    { id: 'gvpt-ba-theory', title: 'Theory requirement', kind: 'all', minGrade: 'C-', option: 'ba', items: ['GVPT241'] },
    { id: 'gvpt-ba-choice', title: 'GVPT courses of choice (any level), 9 credits', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: 'ba', from: ['GVPT1xx', 'GVPT2xx', 'GVPT3xx', 'GVPT4xx'] },
    { id: 'gvpt-ba-upper', title: 'Upper-level GVPT courses of choice, 18 credits', kind: 'pick', count: 6, credits: 18, minGrade: 'C-', option: 'ba', from: ['GVPT3xx', 'GVPT4xx'] },
    {
      id: 'gvpt-ba-quant', title: 'One Quantitative Skills course', kind: 'pick', count: 1, option: 'ba',
      chooseFrom: `the department’s approved Quantitative Skills list (${GVPT_SITE})`,
    },
    {
      id: 'gvpt-ba-skills', title: 'One additional skills course', kind: 'pick', count: 1, option: 'ba',
      chooseFrom: `an intermediate-level foreign language course or another course from the approved Quantitative Skills list (${GVPT_SITE})`,
    },
    // B.S.
    { id: 'gvpt-bs-research', title: 'Advanced empirical research', kind: 'all', minGrade: 'C-', option: 'bs', items: ['GVPT320'] },
    { id: 'gvpt-bs-foundational', title: 'One foundational course', kind: 'pick', count: 1, minGrade: 'C-', option: 'bs', from: ['GVPT200', 'GVPT280', 'GVPT282'] },
    {
      id: 'gvpt-bs-methods', title: 'One upper-level GVPT methods course', kind: 'pick', count: 1, minGrade: 'C-', option: 'bs',
      chooseFrom: `the department’s approved GVPT methods courses (${GVPT_SITE})`,
    },
    {
      id: 'gvpt-bs-qmethods', title: 'Two upper-level GVPT quantitative methods courses', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: 'bs',
      chooseFrom: `the department’s approved GVPT quantitative methods courses (${GVPT_SITE})`,
    },
    { id: 'gvpt-bs-choice', title: 'GVPT courses of choice (any level), 6 credits', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: 'bs', from: ['GVPT1xx', 'GVPT2xx', 'GVPT3xx', 'GVPT4xx'] },
    { id: 'gvpt-bs-upper', title: 'Upper-level GVPT courses of choice, 9 credits', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: 'bs', from: ['GVPT3xx', 'GVPT4xx'] },
    {
      id: 'gvpt-bs-quant', title: 'Two Quantitative Skills courses', kind: 'pick', count: 2, credits: 6, option: 'bs',
      chooseFrom: `the department’s approved Quantitative Skills list (${GVPT_SITE})`,
    },
  ],

  benchmarks: [
    {
      by: 30, items: ['GVPT170', MATH], minGrade: 'C-', option: 'ba',
      note: 'Within two semesters of entering the major, plus one 200-level GVPT course (not experiential learning). At least one of the GVPT courses can’t be AP, IB or CLEP credit.',
    },
    { by: 30, items: ['GVPT170', 'GVPT201', MATH], minGrade: 'C-', option: 'bs', note: 'Benchmark 1: within two semesters of entering the major.' },
    { by: 45, items: ['GVPT320'], minGrade: 'C-', option: 'bs', note: 'Benchmark 2: within one semester of finishing Benchmark 1.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'At least 36 GVPT credits (18 of them upper-level) and no more than 42. With 42 GVPT credits, you need permission to take more.' },
    { type: 'note', text: 'C- or higher in every major requirement. A course can count toward only one GVPT requirement.' },
    { type: 'note', text: '15 of your final 30 credits at the 300-400 level; at least 30 credits at UMD.' },
  ],

  // BSOS advising's B.A. sample plan (16 + 15 + 15 + 16 + 16 + 15 + 15 + 12 = 120 credits). The sheet lists the
  // Year 2 Spring lab science (DSNL) as 60 credits, a typo for 4 (its own 120-credit total needs 4). Starred
  // Distributive Studies courses may also be Big Question (SCIS) courses; the +SCIS tags show one way to place two.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', `${MATH}:3`, 'GVPT170', '@DSHU+SCIS', '~3', 'UNIV100:1'] },
    { label: 'Year 1 Spring', items: ['GVPT201', '#gvpt-ba-choice', '@FSAR', '@DVUP', '~3'] },
    { label: 'Year 2 Fall', items: ['ECON200', '#gvpt-ba-choice', '@FSOC', '@DSNS+SCIS', '~3'] },
    { label: 'Year 2 Spring', items: ['GVPT241', '@DSNL:4', '@DSHU', '@DVUP|DVCC', '~3'] },
    { label: 'Year 3 Fall', items: ['#gvpt-ba-choice', '#gvpt-ba-upper', '#gvpt-ba-quant', '#gvpt-language:4', '~3'] },
    { label: 'Year 3 Spring', items: ['#gvpt-ba-upper', '#gvpt-ba-skills', '@DSSP', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['#gvpt-ba-upper', '#gvpt-ba-upper', '@FSPW', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['#gvpt-ba-upper', '#gvpt-ba-upper', '~3', '~3'] },
  ],
};
