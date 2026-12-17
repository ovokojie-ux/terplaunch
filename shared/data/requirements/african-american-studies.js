// African American and Africana Studies, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the BSOS
// advising center's two checklists and sample plans (the major, and its Public Policy concentration), read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The two clusters of upper-level courses are listed on the department's website each semester, not in the catalog,
// so the plan builder fills those slots with 300-400 level AAAS courses and leaves the cluster check to the student.
// Several codes the catalog prints (AAAS301, AAAS390, AAAS395, AAAS441, AAAS443) aren't in Testudo or PlanetTerp; the
// department may have renumbered them, so they're kept as written and marked.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/behavioral-social-sciences/african-american-africana-studies/african-american-africana-studies-major/';
const NOT_FOUND = 'In the 2026-2027 catalog; no such course in Testudo (Fall 2026, Spring 2027) or PlanetTerp.';
const POLICY_ELECTIVES = ['AAAS398*', 'AAAS411', 'AAAS441', 'AAAS443', 'AAAS498*', 'AAAS499*'];
const METHODS = ['AAAS210', 'AAAS399', 'AAAS395', 'AAAS390'];

export default {
  id: 'african-american-studies',
  name: 'African American and Africana Studies',
  degree: 'B.A.',
  college: 'BSOS',
  subjects: ['AAAS'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'African American and Africana Studies Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'AAAS checklist and sample plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1ryvE_4U1OFbqW6dIqFeEv-nrfyEu0FCRC3N7SkfZvQM/view' },
    { title: 'AAAS Public Policy concentration checklist and sample plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1tWdxfI0LO5vp0eAryOTQqSkERurbc4fTPS6ZdDsftm0/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['AAAS301', 'AAAS390', 'AAAS395', 'AAAS441', 'AAAS443'].map(c => [c, NOT_FOUND])),
  options: [
    { id: 'major', name: 'African American and Africana Studies (35 credits)', default: true },
    {
      id: 'policy', name: 'Public Policy concentration (38 credits)',
      note: 'AAAS101 in the foundation, then policy analysis, ECON200, a PLCY course and three AAAS policy electives in place of the five cluster courses.',
      // The concentration's own plan (16 + 16 + 16 + 15 + 15 + 15 + 15 + 12 = 120 credits).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'AAAS100', '@DSHU+SCIS', '~3', 'UNIV100|BSOS361:1'] },
        { label: 'Year 1 Spring', items: ['AAAS200', 'AAAS101', '@FSOC', '@DSNL:4', '~3'] },
        { label: 'Year 2 Fall', items: ['AAAS210', 'AAAS399:1', '@DSSP', '@DSNS+SCIS', '@FSAR', '~3'] },
        { label: 'Year 2 Spring', items: ['#aaas-methods-2', '~1', '@DSSP', '@DVUP|DVCC', '~3', '~2'] },
        { label: 'Year 3 Fall', items: ['ECON200', '#aaas-policy-electives', '~3', '~3', '~3'] },
        { label: 'Year 3 Spring', items: ['#aaas-policy-analysis', '#aaas-policy-electives', '@FSPW', '~3', '~3'] },
        { label: 'Year 4 Fall', items: ['#aaas-policy-plcy', '#aaas-policy-electives', '~3:upper', '~3', '~3'] },
        { label: 'Year 4 Spring', items: ['#aaas-capstone', '~3:upper', '~3:upper', '~3'] },
      ],
    },
  ],

  groups: [
    { id: 'aaas-foundation', title: 'Foundation courses', kind: 'all', minGrade: 'C-', items: ['AAAS100', 'AAAS200'] },
    { id: 'aaas-foundation-3', title: 'AAAS101 or AAAS202', kind: 'all', minGrade: 'C-', items: ['AAAS101|AAAS202'], option: 'major' },
    { id: 'aaas-foundation-policy', title: 'AAAS101, Public Policy and the Black Community', kind: 'all', minGrade: 'C-', items: ['AAAS101'], option: 'policy' },
    {
      id: 'aaas-methods', title: 'Methods: AAAS210 and AAAS399 (2 credits)', kind: 'all', minGrade: 'C-', items: ['AAAS210', 'AAAS399'],
      note: 'AAAS399, the research practicum, is 1 credit a semester for two semesters.',
    },
    {
      id: 'aaas-methods-2', title: 'Methods: AAAS395 (quantitative) or AAAS390 (advanced qualitative)', kind: 'pick', count: 1, minGrade: 'C-', from: ['AAAS395', 'AAAS390'],
      note: 'Neither code is in Testudo or PlanetTerp right now; ask the department which course to take.',
    },
    {
      id: 'aaas-capstone', title: 'Capstone: AAAS397 Senior Thesis, or a 400-level study abroad or capstone seminar', kind: 'pick', count: 1, minGrade: 'C-', from: ['AAAS397'],
      note: 'The study abroad (Africa or the African Diaspora) and the capstone seminar with a community practicum are 400-level AAAS courses; ask an advisor which ones count.',
    },
    {
      id: 'aaas-clusters', title: 'Five 300-400 level AAAS courses, at least one in Cluster 1 and one in Cluster 2', kind: 'pick', count: 5, credits: 15, minGrade: 'C-', option: 'major',
      from: ['AAAS3xx', 'AAAS4xx'], exclude: [...METHODS, 'AAAS397'],
      note: 'The department posts which courses are in each cluster every semester.',
    },
    { id: 'aaas-policy-core', title: 'ECON200, Principles of Microeconomics', kind: 'all', minGrade: 'C-', option: 'policy', items: ['ECON200'] },
    { id: 'aaas-policy-analysis', title: 'AAAS301, Applied Policy Analysis and the Black Community', kind: 'pick', count: 1, minGrade: 'C-', option: 'policy', from: ['AAAS301'], note: 'Not in Testudo or PlanetTerp right now; ask the department which course to take.' },
    { id: 'aaas-policy-plcy', title: 'PLCY388 (a special topics course) or PLCY401', kind: 'pick', count: 1, minGrade: 'C-', option: 'policy', from: ['PLCY388*', 'PLCY401'] },
    { id: 'aaas-policy-electives', title: 'Three AAAS policy electives', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: 'policy', from: POLICY_ELECTIVES },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or higher in every course used for the major, and a 2.0 GPA across them.' },
  ],

  // The major's plan (16 + 16 + 16 + 15 + 15 + 15 + 15 + 12 = 120 credits). It lists "AAAS297 or AAAS395" for the
  // methods course; the catalog says AAAS395 or AAAS390, which is what's checked. AAAS399's second
  // semester (the plan's "Lab 2") is the 1-credit slot in Year 2 Spring: the same course twice counts once here.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'AAAS100', '@DSHU+SCIS', '~3', 'UNIV100|BSOS361:1'] },
    { label: 'Year 1 Spring', items: ['AAAS200', 'AAAS101|AAAS202', '@FSOC', '@DSNL:4', '~3'] },
    { label: 'Year 2 Fall', items: ['AAAS210', 'AAAS399:1', '@DSSP', '@DSNS+SCIS', '@FSAR', '~3'] },
    { label: 'Year 2 Spring', items: ['#aaas-methods-2', '~1', '@DSHU', '@DSSP', '~3', '~2'] },
    { label: 'Year 3 Fall', items: ['#aaas-clusters', '@DVUP|DVCC', '~3', '~3', '~3'] },
    { label: 'Year 3 Spring', items: ['#aaas-clusters', '@FSPW', '~3', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['#aaas-clusters', '#aaas-clusters', '~3:upper', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['#aaas-capstone', '#aaas-clusters', '~3', '~3'] },
  ],
};
