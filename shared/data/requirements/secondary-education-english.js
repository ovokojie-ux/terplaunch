// Secondary Education: English, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the College of
// Education's four-year plan (PDF, January 2024), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The English courses come from the English department's approved lists (https://go.umd.edu/EnglishEducation),
// which the catalog doesn't print, so those slots are left for you to fill. The catalog's TLPL488B is now TLPL477
// (same title), as the plan shows. The plan's Year 1 Fall has UNIV101 (1 credit) or ARHU158 (3 credits); the sample
// takes UNIV101. The plan's starred slots carry the Big Question and diversity requirements, so the sample tags
// them that way.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/teaching-learning-policy-leadership/english-education-major/';
const PLAN = 'https://education.umd.edu/sites/default/files/uploads/2024/04/English%20Ed%204%20Year%20Major%20Bench_%202401_0.pdf';
const LIST = 'the English Education approved list (https://go.umd.edu/EnglishEducation)';

export default {
  id: 'secondary-education-english',
  name: 'Secondary Education: English',
  degree: 'B.A.',
  college: 'EDUC',
  subjects: ['TLPL', 'ENGL'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Secondary Education: English Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'English Education four-year plan (PDF)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    { id: 'ee-301', title: 'Element 1: This is English', kind: 'all', minGrade: 'C-', items: ['ENGL301'] },
    {
      id: 'ee-hist', title: 'Element 2: Historical studies (15 credits)', kind: 'pick', credits: 15, minGrade: 'C-', chooseFrom: LIST,
      note: 'One course in at least five of the six periods: Beginning and Medieval, Early Modern, Eighteenth Century, Nineteenth Century, Twentieth Century, Contemporary.',
    },
    {
      id: 'ee-lwr', title: 'Element 3: Language, writing and rhetoric (9 credits)', kind: 'pick', credits: 9, minGrade: 'C-', chooseFrom: LIST,
      note: 'One course in History, Analysis, and Theory; one in Practice, Performance, and Pedagogy; the third is open.',
    },
    { id: 'ee-elec', title: 'Element 4: ENGL or CMLT electives (12 credits)', kind: 'pick', credits: 12, minGrade: 'C-', chooseFrom: 'any ENGL or CMLT courses' },
    {
      id: 'ee-prepro', title: 'Pre-professional education courses', kind: 'all', minGrade: 'C-',
      items: ['COMM230|COMM330|COMM402', 'EDHD413', 'EDHD426', 'TLPL477|TLPL488B', 'TLPL360|TLPL250'],
    },
    {
      id: 'ee-prof', title: 'Professional education courses', kind: 'all', minGrade: 'C-',
      items: ['TLPL457', 'TLPL456', 'TLPL451', 'TLPL452', 'TLPL479C', 'TLPL300', 'TLPL478C', 'TLPL489C'],
      note: 'TLPL479C and TLPL456 are taken together, and so are TLPL478C and TLPL489C (the internship). Admission to teacher education comes first.',
    },
    {
      id: 'ee-global', title: 'Global Engagement requirement', kind: 'pick', count: 2,
      chooseFrom: 'an approved world-language sequence, study abroad program or Global Engagement plan (College of Arts and Humanities)',
      note: 'The college’s plan schedules it in Year 2.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Element 5: along the way, your English courses must include American literature, Shakespeare, Differences and Diasporas, a methods course and an Advanced Writing course. One course can count for Element 5 and Elements 2-4 at once. Your Gen Ed Professional Writing course can’t be the Advanced Writing course.' },
    { type: 'note', text: 'A 2.75 GPA after admission to teacher education, and satisfactory evaluations on the College of Education Foundational Competencies.' },
  ],

  // The college's plan: 120 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'UNIV101:1', '@DSHS+DVUP', '#ee-hist'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '#ee-lwr', '#ee-elec', 'COMM107'] },
    { label: 'Year 2 Fall', items: ['COMM230|COMM330|COMM402', 'TLPL250|TLPL360', '@DSNL+SCIS:4', 'ENGL301', '#ee-global'] },
    { label: 'Year 2 Spring', items: ['#ee-elec', '@DSSP+DVCC', '#ee-hist', '#ee-lwr', '#ee-global'] },
    { label: 'Year 3 Fall', items: ['TLPL451', 'TLPL457', '#ee-hist', '#ee-hist', '#ee-lwr'] },
    { label: 'Year 3 Spring', items: ['TLPL452', 'EDHD413', 'EDHD426', 'ENGL391|ENGL393', '#ee-hist'] },
    { label: 'Year 4 Fall', items: ['TLPL456', 'TLPL479C', 'TLPL477', '#ee-elec', '#ee-elec', '@DSHU+SCIS'] },
    { label: 'Year 4 Spring', items: ['TLPL478C', 'TLPL489C', 'TLPL300'] },
  ],
};
