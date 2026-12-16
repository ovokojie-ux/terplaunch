// Economics, B.A. or B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the BSOS advising center's
// sample four-year plans, read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog asks for ECON courses "designated for the B.A." or "designated for the B.S." but doesn't print those
// lists (the department keeps them), so those slots are left for the student to pick with an advisor.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/behavioral-social-sciences/economics/economics-major/';
const BA_LIST = 'the Economics department’s list of courses designated for the B.A. (ask an ECON advisor)';
const BS_LIST = 'the Economics department’s list of courses designated for the B.S. (ask an ECON advisor)';

export default {
  id: 'economics',
  name: 'Economics',
  degree: 'B.A. or B.S.',
  college: 'BSOS',
  subjects: ['ECON'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Economics Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Economics B.A. Major Checklist and Sample Four Year Plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1nnIlBbWOqGl-i13K57-TOzbm_w3mEYkz1MFRA87tT_o/view' },
    { title: 'Economics B.S. Major Checklist and Sample Four Year Plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1pspQZBFLPHloLPz8R9xNdqyfSvCIPn_jbGkDIb5W20k/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  options: [
    { id: 'ba', name: 'Bachelor of Arts (B.A.)', default: true },
    {
      id: 'bs', name: 'Bachelor of Science (B.S.)',
      note: 'More math and theory: MATH140, ECON300, ECON321, ECON325, ECON326 and ECON422 (42 credits in the major).',
      // BSOS advising's B.S. sample plan (15 + 16 + 16 + 15 + 15 + 15 + 15 + 13 = 120 credits).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', 'MATH140', 'ECON200', '~3', '~1', 'UNIV100|BSOS361:1'] },
        { label: 'Year 1 Spring', items: ['ECON201', 'ECON300', '@FSOC', '~3', '~3', '~1'] },
        { label: 'Year 2 Fall', items: ['ECON326', 'ECON321', '@DSHU+SCIS', '@DVUP', '~3'] },
        { label: 'Year 2 Spring', items: ['ECON325', '@DSNL:4', '@DSHU+SCIS', '~3', '~1'] },
        { label: 'Year 3 Fall', items: ['#econ-bs-either', '@FSPW', '@DSSP', '~3', '~3'] },
        { label: 'Year 3 Spring', items: ['ECON422', '@DSSP', '@DVUP|DVCC', '~3', '~3'] },
        { label: 'Year 4 Fall', items: ['#econ-bs-400', '#econ-bs-400-either', '~3', '~3', '~3'] },
        { label: 'Year 4 Spring', items: ['#econ-bs-400', '#econ-bs-400', '@DSNS', '~3:upper', '~1'] },
      ],
    },
  ],

  groups: [
    { id: 'econ-principles', title: 'Principles of economics', kind: 'all', minGrade: 'C-', items: ['ECON200', 'ECON201'] },
    // B.A. (41-42 credits)
    {
      id: 'econ-ba-foundation', title: 'B.A. foundation courses', kind: 'all', minGrade: 'C-', option: 'ba',
      items: ['MATH120|MATH140', 'ECON230|BMGT230', 'ECON305', 'ECON306'],
    },
    {
      id: 'econ-ba-quant', title: 'One quantitative methods course', kind: 'pick', count: 1, minGrade: 'C-', option: 'ba',
      from: ['ECON402', 'ECON414', 'ECON424', 'ECON425', 'ECON426'],
    },
    {
      id: 'econ-ba-300', title: 'Two 300- or 400-level ECON courses designated for the B.A.', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: 'ba',
      chooseFrom: BA_LIST,
    },
    {
      id: 'econ-ba-400', title: 'Three 400-level ECON courses designated for the B.A.', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: 'ba',
      chooseFrom: BA_LIST,
    },
    {
      id: 'econ-ba-experiential', title: 'Experiential learning, or one more B.A. ECON course', kind: 'pick', count: 1, minGrade: 'C-', option: 'ba',
      chooseFrom: 'ECON386 (Experiential Learning), another experiential learning course, or one more 300- or 400-level ECON course designated for the B.A.',
    },
    // B.S. (42 credits)
    {
      id: 'econ-bs-foundation', title: 'B.S. foundation courses', kind: 'all', minGrade: 'C-', option: 'bs',
      items: ['MATH140', 'ECON300|MATH241', 'ECON321|STAT401', 'ECON325', 'ECON326', 'ECON422'],
      note: 'Students who take MATH241 instead of ECON300 must also take another statistics course.',
    },
    {
      id: 'econ-bs-400', title: 'Three 400-level ECON courses designated for the B.S.', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: 'bs',
      chooseFrom: BS_LIST,
    },
    {
      id: 'econ-bs-400-either', title: 'One 400-level ECON course designated for the B.S. or B.A.', kind: 'pick', count: 1, minGrade: 'C-', option: 'bs',
      chooseFrom: 'the Economics department’s lists of 400-level courses designated for the B.S. or the B.A.',
    },
    {
      id: 'econ-bs-either', title: 'One 300- or 400-level ECON course designated for the B.S. or B.A.', kind: 'pick', count: 1, minGrade: 'C-', option: 'bs',
      chooseFrom: 'the Economics department’s lists of 300- and 400-level courses designated for the B.S. or the B.A.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['ECON200', 'ECON201', 'MATH120|MATH140'], minGrade: 'C-', option: 'ba', note: 'Within two semesters of entering the major. You set your own benchmark contract with an ECON advisor.' },
    { by: 30, items: ['ECON200', 'ECON201', 'MATH140', 'ECON300'], minGrade: 'C-', option: 'bs', note: 'Within two semesters of entering the major. You set your own benchmark contract with an ECON advisor.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or higher in every course for the major. A course can count toward only one major requirement.' },
    { type: 'note', text: 'Planning on graduate school in economics? The catalog suggests ECON423 and MATH141, MATH240, MATH241, MATH246, MATH410 and MATH411.' },
    { type: 'note', text: '15 of your final 30 credits at the 300-400 level; at least 30 credits at UMD.' },
  ],

  // BSOS advising's B.A. sample plan (16 + 15 + 16 + 15 + 15 + 15 + 15 + 13 = 120 credits). Starred Distributive
  // Studies courses there may also be Big Question (SCIS) courses; the +SCIS tags show one way to place the two needed.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120|MATH140:3', 'ECON200', '~3', '~3', 'UNIV100|BSOS361:1'] },
    { label: 'Year 1 Spring', items: ['ECON201', '@FSOC', '@DSSP+SCIS', '~3', '~3'] },
    { label: 'Year 2 Fall', items: ['ECON230|BMGT230', 'ECON306', '@DSHU+SCIS', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['ECON305', '@DSNL:4', '@DSHU', '~3', '~1'] },
    { label: 'Year 3 Fall', items: ['#econ-ba-quant', '#econ-ba-300', '@FSPW', '@DSSP', '~3'] },
    { label: 'Year 3 Spring', items: ['@DSNS', '#econ-ba-300', '@DVUP|DVCC', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['#econ-ba-400', '#econ-ba-experiential', '@DVUP', '~3:upper', '~3'] },
    { label: 'Year 4 Spring', items: ['#econ-ba-400', '#econ-ba-400', '~3', '~3', '~1'] },
  ],
};
