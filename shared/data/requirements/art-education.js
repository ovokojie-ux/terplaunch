// Art Education, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the College of Education's
// four-year plan (PDF, January 2024), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog says the course sequence is under review. The plan also schedules ARTT255, which the catalog doesn't
// list (TerpLaunch keeps it in the sample but doesn't check it), and an upper-level ARTT course in Year 3 Fall.
// TLPL478A is taken twice, 1 credit in the fall of senior year and 3 in the spring; TerpLaunch counts a course once
// per plan, so the sample lists it in the spring, and the fall credit is in the internship note.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/teaching-learning-policy-leadership/art-education-major/';
const PLAN = 'https://education.umd.edu/sites/default/files/uploads/2024/04/ART%204%20Year%20Major%20Bench_2401_0.pdf';

export default {
  id: 'art-education',
  name: 'Art Education',
  degree: 'B.A.',
  college: 'EDUC',
  subjects: ['TLPL'], // the plan counts ARTT100 and ARTT110 as the two Scholarship in Practice courses
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Art Education Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Art Education four-year plan (PDF)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 122,

  groups: [
    {
      id: 'arted-studio', title: 'Art history and studio courses', kind: 'all', minGrade: 'C-',
      items: ['ARTH200', 'ARTH201', 'ARTT100', 'ARTT110', 'ARTT150', 'ARTT200', 'ARTT210', 'ARTT320', 'ARTT418', 'ARTT428', 'TLPL437'],
      note: 'TLPL437 is spring only.',
    },
    { id: 'arted-arth', title: 'Upper-level art history (6 credits)', kind: 'pick', credits: 6, minGrade: 'C-', from: ['ARTH3xx', 'ARTH4xx'] },
    { id: 'arted-print', title: 'One printmaking course', kind: 'pick', count: 1, minGrade: 'C-', from: ['ARTT340', 'ARTT341', 'ARTT343', 'ARTT344'] },
    { id: 'arted-prepro', title: 'Pre-professional education courses', kind: 'all', minGrade: 'C-', items: ['EDHD413', 'EDHD426', 'TLPL360|TLPL250'] },
    {
      id: 'arted-prof', title: 'Professional education courses', kind: 'all', minGrade: 'C-',
      items: ['TLPL433', 'TLPL435', 'TLPL436', 'TLPL447', 'EDSP470', 'TLPL479A', 'TLPL489A', 'TLPL478A'],
      note: 'TLPL435 is spring only; TLPL433 and TLPL447 are fall only. TLPL478A is taken twice: 1 credit in the fall of senior year and 3 in the spring. TerpLaunch shows it once, in the spring, so add the fall credit with the senior-year field experience. Admission to teacher education comes first.',
    },
    {
      id: 'arted-global', title: 'Global Engagement requirement', kind: 'pick', count: 2,
      chooseFrom: 'an approved world-language sequence, study abroad program or Global Engagement plan; the plan says to see an Arts and Humanities advisor for details',
      note: 'The college’s plan schedules it in two semesters of Year 2.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['ENGL101'], minGrade: 'C-', note: 'Year 1 benchmark: ENGL101 and a math (FSMA) course with C- or better, and 9 credits of art content courses with C- or better. The college also reviews your GPA (2.75) at 45, 75, 90 and 105 credits.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'A 2.75 GPA after admission to teacher education. Satisfactory evaluations on the College of Education Foundational Competencies and Model Code of Ethics for Educators standards, and Maryland qualifying scores on a basic skills test (for admission) and Praxis II (for the internship and graduation).' },
  ],

  // The college's plan, without the fall TLPL478A credit: 122 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@DSNL+SCIS:4', 'ARTT100', 'ARTH200', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['@FSOC', '@FSMA+FSAR', '@DSHS+SCIS', 'ARTT110', 'ARTT150'] },
    { label: 'Year 2 Fall', items: ['ARTT200', 'ARTH201', '@DSNS', '#arted-global', 'ARTT210'] },
    { label: 'Year 2 Spring', items: ['#arted-arth', '~3', 'ARTT255', '#arted-global', 'TLPL250|TLPL360'] },
    { label: 'Year 3 Fall', items: ['TLPL433', 'EDHD413', '@FSPW', 'ARTT320', '#arted-arth', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['TLPL435', 'EDHD426', 'TLPL437', 'ARTT418', 'ARTT428'] },
    { label: 'Year 4 Fall', items: ['TLPL479A', 'TLPL447', 'TLPL436', 'EDSP470', 'ARTT341'] },
    { label: 'Year 4 Spring', items: ['TLPL489A', 'TLPL478A:3'] },
  ],
};
