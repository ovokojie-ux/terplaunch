// Secondary Education: Social Studies, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the College of
// Education's three four-year plans (PDFs, January 2025: History, Geography, Government and Politics), read
// Dec 27, 2026. An older History plan (2018) is left out.
// Format: see shared/data/requirements/index.js.
//
// The catalog lists the history regions, history electives, geography gateway courses and the government skills
// requirement without naming courses, so those slots are left for you to fill. Testudo lists HIST208 and HIST408 only
// as lettered topics, so they're patterns here. The catalog's TLPL488B is now TLPL477 (same title), as the plans show.
// The History plan's ARHU158 seminar stands for the history major's first-year seminar. The Geography plan also has
// a five-course "supporting sequence" (from the Geographical Sciences major) that the catalog doesn't list here; the
// sample keeps its first course (math) and shows the other four as electives, the second one as Scholarship in
// Practice, as the plan marks it. In the Government plan the lab science is moved to Year 1 Spring (4 credits) and
// the other natural science to Year 2 Spring (3), the way round the plan's credits add up.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/teaching-learning-policy-leadership/social-studies-education-major/';
const PDF = 'https://education.umd.edu/sites/default/files/uploads/inline-files/';
const PLANS = {
  hist: PDF + 'History%204%20Year%20Major%20Bench%20_%202501.pdf',
  geog: PDF + 'Geography%204%20Year%20Major%20Bench%20_%202501.pdf',
  gvpt: PDF + 'Government%204%20Year%20Major%20Bench%20_%202501.pdf',
};
const ECON = ['ECON111', 'ECON175', 'ECON181', 'ECON200', 'ECON201'];
const END = { label: 'Year 4 Spring', items: ['TLPL478B:2', 'TLPL489B', 'TLPL300'] };

// Geography plan: 121 credits.
const GEOG = [
  { label: 'Year 1 Fall', items: ['UNIV100', 'ENGL101', 'MATH120|MATH140', 'HIST201|HIST200', 'GEOG201+GEOG211'] },
  { label: 'Year 1 Spring', items: ['@FSOC', 'TLPL250', '#ss-region', '@DSNS+SCIS', 'GEOG202', 'GEOG212'] },
  { label: 'Year 2 Fall', items: ['#ss-region', 'SOCY100|SOCY105', '#ss-econ@SCIS', '#ss-geog-gate', '#ss-geog-gate'] },
  { label: 'Year 2 Spring', items: ['#ss-208', 'GVPT170', 'GEOG306', '#ss-geog-elec', '@DSSP'] },
  { label: 'Year 3 Fall', items: ['TLPL470', 'TLPL481', '@FSPW', '~3', '#ss-geog-gate'] },
  { label: 'Year 3 Spring', items: ['EDHD426', 'EDHD413', '~3', '#ss-geog-elec', '#ss-geog-elec'] },
  { label: 'Year 4 Fall', items: ['TLPL471', 'TLPL479B', 'TLPL477', '~3', '#ss-geog-elec', '#ss-geog-elec'] },
  END,
];

// Government and Politics plan: 123 credits.
const GVPT = [
  { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA+FSAR', 'HIST201|HIST200', 'UNIV100', 'GVPT170', '#ss-region'] },
  { label: 'Year 1 Spring', items: ['SOCY100|SOCY105', '@DSNL+SCIS:4', 'TLPL250', 'ECON200', 'GVPT241'] },
  { label: 'Year 2 Fall', items: ['#ss-region', 'GEOG202', '@FSOC', 'GVPT201', '#ss-gvpt-elec'] },
  { label: 'Year 2 Spring', items: ['#ss-208', 'EDHD413', '@DSNS+SCIS', '#ss-gvpt-elec', '#ss-gvpt-skills'] },
  { label: 'Year 3 Fall', items: ['TLPL470', 'TLPL481', '@FSPW', '#ss-gvpt-skills', '#ss-gvpt-elec'] },
  { label: 'Year 3 Spring', items: ['EDHD426', '#ss-gvpt-skills', '#ss-gvpt-upper', '#ss-gvpt-upper', '#ss-gvpt-upper'] },
  { label: 'Year 4 Fall', items: ['TLPL471', 'TLPL479B', 'TLPL477', '#ss-gvpt-upper', '#ss-gvpt-upper', '#ss-gvpt-upper'] },
  END,
];

export default {
  id: 'secondary-education-social-studies',
  name: 'Secondary Education: Social Studies',
  degree: 'B.A.',
  college: 'EDUC',
  subjects: ['TLPL'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Secondary Education: Social Studies Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Social Studies Education four-year plan: History (PDF)', url: PLANS.hist },
    { title: 'Social Studies Education four-year plan: Geography (PDF)', url: PLANS.geog },
    { title: 'Social Studies Education four-year plan: Government and Politics (PDF)', url: PLANS.gvpt },
  ],
  totalCredits: 120,
  sampleCredits: 122,
  options: [
    { id: 'hist', name: 'Option I: History', default: true, note: '39 credits of history plus 29 in geography and the social sciences. Includes the history major’s foreign language requirement and UNIV101.' },
    { id: 'geog', name: 'Option II: Geography', sample: GEOG, sampleCredits: 121, note: '35 credits of geography plus 29 in history and the social sciences.' },
    { id: 'gvpt', name: 'Option III: Government and Politics', sample: GVPT, sampleCredits: 123, note: '36 credits of GVPT plus 29 in history and the social sciences. The catalog says this option is under review, and GVPT is a limited enrollment program; check with the GVPT advising office.' },
  ],

  groups: [
    // History and the social sciences (every option)
    { id: 'ss-us', title: 'HIST200 or HIST201', kind: 'all', minGrade: 'C-', items: ['HIST200|HIST201'] },
    { id: 'ss-208', title: 'HIST208, Historical Research and Methods Seminar', kind: 'pick', count: 1, minGrade: 'C-', from: ['HIST208*'] },
    {
      id: 'ss-region', title: 'Two HIST courses by region', kind: 'pick', count: 2, minGrade: 'C-',
      chooseFrom: 'HIST courses: one on Latin America, the Middle East, East Asia or Africa, and one on Britain and Western Europe or Eastern Europe and Russia',
    },
    { id: 'ss-socy', title: 'SOCY100 or SOCY105', kind: 'all', minGrade: 'C-', items: ['SOCY100|SOCY105'] },
    { id: 'ss-econ', title: 'One economics course', kind: 'pick', count: 1, minGrade: 'C-', from: ECON, note: 'Or a lower-level ECON I-series course.' },
    { id: 'ss-gvpt170', title: 'GVPT170, American Government', kind: 'all', option: ['hist', 'geog'], minGrade: 'C-', items: ['GVPT170'] },
    { id: 'ss-geog202', title: 'GEOG202, Introduction to Human Geography', kind: 'all', option: ['hist', 'gvpt'], minGrade: 'C-', items: ['GEOG202'] },

    // Option I: History
    { id: 'ss-408', title: 'HIST408, Senior Seminar', kind: 'pick', count: 1, option: 'hist', minGrade: 'C-', from: ['HIST408*'] },
    {
      id: 'ss-hist-elec', title: 'History electives (24 credits)', kind: 'pick', credits: 24, option: 'hist', minGrade: 'C-',
      from: ['HISTxxx'], exclude: ['HIST208*', 'HIST408*'],
      note: '18 credits at the 300-400 level, 15 in one concentration, and one non-Western course. At least 39 history credits in all.',
    },
    { id: 'ss-hist-fys', title: 'First-year seminar (history major)', kind: 'pick', count: 1, option: 'hist', chooseFrom: 'UNIV101 or an ARHU158 seminar' },
    {
      id: 'ss-global', title: 'Foreign language through the intermediate level (history major)', kind: 'pick', count: 2, option: 'hist',
      chooseFrom: 'world-language courses; see ARHU advising', note: 'The college’s plan schedules two semesters in Year 2.',
    },

    // Option II: Geography
    { id: 'ss-geog', title: 'Geography: primary courses and quantitative methods', kind: 'all', option: 'geog', minGrade: 'C-', items: ['GEOG201', 'GEOG211', 'GEOG202', 'GEOG212', 'GEOG306'] },
    { id: 'ss-geog-gate', title: 'Geography gateway courses', kind: 'pick', count: 3, option: 'geog', minGrade: 'C-', chooseFrom: 'one 300-level physical, one human and one technique GEOG course' },
    { id: 'ss-geog-elec', title: 'Upper-level geography electives (15 credits)', kind: 'pick', credits: 15, option: 'geog', minGrade: 'C-', from: ['GEOG3xx', 'GEOG4xx'] },

    // Option III: Government and Politics
    { id: 'ss-gvpt', title: 'GVPT introductory courses', kind: 'all', option: 'gvpt', minGrade: 'C-', items: ['GVPT170', 'GVPT201', 'GVPT241'] },
    { id: 'ss-gvpt-elec', title: 'GVPT electives (9 credits)', kind: 'pick', credits: 9, option: 'gvpt', minGrade: 'C-', from: ['GVPTxxx'] },
    { id: 'ss-gvpt-upper', title: 'Upper-level GVPT courses (18 credits)', kind: 'pick', credits: 18, option: 'gvpt', minGrade: 'C-', from: ['GVPT3xx', 'GVPT4xx'] },
    {
      id: 'ss-gvpt-skills', title: 'GVPT skills requirement', kind: 'pick', count: 3, option: 'gvpt',
      chooseFrom: 'a foreign language or three quantitative courses from the GVPT list (see GVPT advising)',
    },

    // Education
    {
      id: 'ss-prepro', title: 'Pre-professional education courses', kind: 'all', minGrade: 'C-',
      items: ['TLPL250|TLPL360', 'TLPL300', 'TLPL481', 'TLPL477|TLPL488B', 'EDHD413', 'EDHD426'],
    },
    {
      id: 'ss-prof', title: 'Professional education courses', kind: 'all', minGrade: 'C-',
      items: ['TLPL470', 'TLPL471', 'TLPL479B', 'TLPL478B', 'TLPL489B'],
      note: 'TLPL470 is fall of junior year; TLPL471 and TLPL479B are taken together in fall of senior year; the internship (TLPL489B) and TLPL478B follow in the spring. Admission to teacher education comes first.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'A 2.75 GPA after admission to teacher education, and satisfactory evaluations on the College of Education Foundational Competencies.' },
    { type: 'note', text: 'The college’s Geography plan also has a five-course supporting sequence from the Geographical Sciences major (the first is MATH120 or MATH140); ask your advisor.' },
  ],

  // History plan: 122 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH107', '#ss-hist-fys', 'HIST201|HIST200', 'SOCY100|SOCY105'] },
    { label: 'Year 1 Spring', items: ['@DSNL+SCIS:4', 'TLPL250', '@FSAR', '#ss-region', '@SCIS'] },
    { label: 'Year 2 Fall', items: ['#ss-global', 'GEOG202', '#ss-econ', 'GVPT170', '#ss-region'] },
    { label: 'Year 2 Spring', items: ['#ss-global', '@DSNS', '@FSOC', '#ss-208', '#ss-hist-elec'] },
    { label: 'Year 3 Fall', items: ['TLPL470', 'TLPL481', '#ss-hist-elec', '#ss-hist-elec', '#ss-hist-elec'] },
    { label: 'Year 3 Spring', items: ['EDHD426', 'EDHD413', '@FSPW', '#ss-hist-elec', '#ss-hist-elec'] },
    { label: 'Year 4 Fall', items: ['TLPL471', 'TLPL479B', 'TLPL477', '#ss-hist-elec', '#ss-hist-elec', '#ss-408@DSSP'] },
    END,
  ],
};
