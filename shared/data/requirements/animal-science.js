// Animal Sciences, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the department's Animal Care and
// Management graduation plan for students who entered Fall 2024 or later (Google Sheet), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plan counts BSCI170 as 4 credits (it's 3; the lab is BSCI180, which the plan also lists), so its 121 is 120.
// It lists ANSC359 twice (the course is 3-6 credits); TerpLaunch counts the second as an elective, which can be more
// ANSC359 credit. The department's Science/Professional plan is on ansc.umd.edu, which TerpLaunch couldn't read, so
// that option uses TerpLaunch's layout (its note says so).
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/agriculture-natural-resources/animal-sciences/animal-sciences-major/';

const ADVANCED = ['ANSC330', 'ANSC340', 'ANSC410', 'ANSC417', 'ANSC435', 'ANSC437', 'ANSC440', 'ANSC443', 'ANSC444', 'ANSC450', 'ANSC452', 'ANSC453', 'ANSC455', 'ANSC460', 'ANSC497'];
const MANAGEMENT = ['ANSC220', 'ANSC232', 'ANSC237', 'ANSC242', 'ANSC245', 'ANSC246', 'ANSC250', 'ANSC255', 'ANSC260', 'ANSC262', 'ANSC282'];
const LISTING = 'The department’s ANSC Course Listing page has every approved course.';

// Science/Professional (TerpLaunch's layout): 14 + 16 + 15 + 14 + 16 + 16 + 16 + 15 = 122 credits.
const SCIENCE = [
  { label: 'Year 1 Fall', items: ['ANSC101+ANSC103', 'CHEM131+CHEM132', 'ENGL101', '@FSMA'] },
  { label: 'Year 1 Spring', items: ['BSCI170', 'CHEM231+CHEM232', 'COMM107', '#ansc-sci-mgmt', '@DSHU+SCIS'] },
  { label: 'Year 2 Fall', items: ['ANSC201', 'CHEM241+CHEM242', 'AREC250', '@DSHS+DVUP', 'BSCI180'] },
  { label: 'Year 2 Spring', items: ['BSCI223', 'BSCI160', 'CHEM271+CHEM272', '@DSHU'] },
  { label: 'Year 3 Fall', items: ['PHYS121', 'ANSC314', 'ANSC327', '@FSPW', '@DSSP'] },
  { label: 'Year 3 Spring', items: ['PHYS122', 'ANSC315', 'BIOM301', '#ansc-sci-adv', '@DVCC'] },
  { label: 'Year 4 Fall', items: ['BSCI331+BSCI332', '#ansc-sci-adv', '@DSSP', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['ANSC401', '#ansc-sci-adv', '~3', '~3', '~3'] },
];

export default {
  id: 'animal-science',
  name: 'Animal Sciences',
  degree: 'B.S.',
  college: 'AGNR',
  subjects: ['ANSC'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Animal Sciences Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'ANSC Animal Care and Management graduation plan, entered Fall 2024 or later (department Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1J_Owcf3jjIO6gu0B2cZ2wGJLSClhXG_ygNaZXHK2KiQ/edit?usp=sharing' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  options: [
    { id: 'care', name: 'Animal Care and Management', default: true, note: 'The department’s plan for students who entered Fall 2024 or later.' },
    {
      id: 'science', name: 'Science/Professional (and Combined Ag and Vet Science)', sample: SCIENCE, sampleCredits: 122,
      note: 'TerpLaunch’s layout: the department’s plan for this option is on its website, which TerpLaunch couldn’t read. It follows the Animal Care plan’s order, with the chemistry and physics for veterinary, medical or graduate school. The Combined Ag and Vet Science program is for students admitted to veterinary school before finishing the bachelor’s degree.',
    },
  ],

  groups: [
    {
      id: 'ansc-core', title: 'Animal Sciences core', kind: 'all', minGrade: 'C-',
      items: ['ANSC101+ANSC103', 'ANSC201', 'ANSC314', 'ANSC315', 'ANSC401', 'BSCI160', 'BSCI170', 'BSCI180|BSCI161+BSCI171', 'BSCI223', 'CHEM131+CHEM132', 'AREC250|AREC240|ECON200', 'BIOM301'],
    },

    // Animal Care and Management
    {
      id: 'ansc-care-req', title: 'Animal Care and Management: required courses', kind: 'all', option: 'care', minGrade: 'C-',
      items: ['ANSC327|ANSC450', 'ANSC446+ANSC447', 'AREC306|ANSC270|INAG204', 'CHEM231|AGST275|PLSC275', 'ANSC359'],
      note: 'For genetics, ANSC327 or ANSC450; if you take both, the second counts as an Advanced ANSC elective. ANSC359 (the internship) is 3-6 credits.',
    },
    { id: 'ansc-care-adv', title: 'Animal Care and Management: Advanced ANSC electives (9 credits)', kind: 'pick', count: 3, credits: 9, option: 'care', minGrade: 'C-', from: ADVANCED, note: LISTING },
    { id: 'ansc-care-mgmt', title: 'Animal Care and Management: management courses (9 credits)', kind: 'pick', count: 3, credits: 9, option: 'care', minGrade: 'C-', from: MANAGEMENT, note: LISTING },

    // Science/Professional and Combined Ag and Vet Science
    {
      id: 'ansc-sci-req', title: 'Science/Professional: required courses', kind: 'all', option: 'science', minGrade: 'C-',
      items: ['ANSC327', 'BSCI331+BSCI332|BCHM463', 'CHEM231+CHEM232', 'CHEM241+CHEM242', 'CHEM271+CHEM272', 'PHYS121|PHYS131', 'PHYS122|PHYS132'],
    },
    {
      id: 'ansc-sci-adv', title: 'Science/Professional: Advanced ANSC electives (9 credits)', kind: 'pick', count: 3, credits: 9, option: 'science', minGrade: 'C-',
      from: [...ADVANCED, 'ANSC359', 'ANSC446', 'ANSC447'], note: LISTING,
    },
    { id: 'ansc-sci-mgmt', title: 'Science/Professional: one management course (3 credits)', kind: 'pick', count: 1, credits: 3, option: 'science', minGrade: 'C-', from: MANAGEMENT, note: LISTING },
  ],

  benchmarks: [
    { by: 30, option: 'care', items: ['ANSC101+ANSC103', 'BSCI170'], minGrade: 'C-', note: 'Benchmark 1, by the end of two semesters as a declared ANSC major (TerpLaunch counts that as 30 credits).' },
    {
      by: 60, option: 'care', items: ['CHEM231|AGST275', 'ANSC201'], minGrade: 'C-',
      note: 'Benchmark 2, by the end of four semesters as a declared ANSC major (60 credits). One management course is also due by then.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course required for the major, including ANSC courses and required courses in other departments. Animal Science lab courses carry a $50 fee each.' },
  ],

  sample: [
    { label: 'Year 1 Fall', items: ['ANSC101+ANSC103', 'CHEM131+CHEM132', 'ENGL101', '@FSMA'] },
    { label: 'Year 1 Spring', items: ['BSCI170', 'CHEM231|AGST275', 'COMM107', '#ansc-care-mgmt', '@DSHU+SCIS'] },
    { label: 'Year 2 Fall', items: ['ANSC201', '@DSHS+DVUP', '~3', '@DSHU', '#ansc-care-mgmt'] },
    { label: 'Year 2 Spring', items: ['BSCI223', '@DVCC', '#ansc-care-mgmt', 'BSCI160', 'BSCI180'] },
    { label: 'Year 3 Fall', items: ['AREC250|ECON200', '@FSPW', '@DSSP', 'ANSC314', 'ANSC359'] },
    { label: 'Year 3 Spring', items: ['BIOM301', '#ansc-care-adv', '@any', 'ANSC315', '~3'] },
    { label: 'Year 4 Fall', items: ['ANSC446+ANSC447', '#ansc-care-adv', '~3', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['AREC306', '#ansc-care-adv', '~3', 'ANSC327', 'ANSC401'] },
  ],
};
