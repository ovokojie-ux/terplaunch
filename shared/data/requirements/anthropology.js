// Anthropology, B.A. or B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the BSOS advising center's
// B.A. and B.S. checklists and sample plans, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The B.A.'s 18 supporting credits are "approved by a faculty member", so those slots stay open. The catalog prints
// ANTH271 in the field methods list, but no such course is in Testudo or PlanetTerp.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/behavioral-social-sciences/anthropology/anthropology-major/';
const FIELD = ['ANTH271', 'ANTH341', 'ANTH447', 'ANTH451', 'ANTH464', 'ANTH467', 'ANTH468P', 'ANTH472', 'ANTH491', 'ANTH492', 'ANTH498C', 'ANTH496'];
const BS_SUPPORT = [
  'AGNR301', 'AREC241', 'AREC326', 'AREC345', 'AREC365', 'AREC433', 'AREC453', 'AOSC123', 'BSCI103',
  'BSCI160+BSCI180|BSCI160+BSCI161', 'BSCI170+BSCI180|BSCI170+BSCI171', 'BSCI135', 'BSCI189*', 'BSCI201', 'BSCI202', 'BSCI222', 'BSCI223',
  'BSCI360', 'BSCI361', 'BSCI363', 'BSCI370', 'BSCI462', 'BSCI471', 'CMSC131', 'CMSC132', 'ENST233', 'ENST440',
  'GEOL100+GEOL110', 'GEOL340', 'GEOL342', 'GEOL446', 'GEOG330', 'GEOG332', 'GEOG372', 'GEOG373', 'GEOG416', 'GEOG431',
  'GEOG472', 'GEOG473', 'MIEH300', 'MIEH321', 'HLTH130', 'HLTH200', 'HLTH300', 'HIST204',
];

export default {
  id: 'anthropology',
  name: 'Anthropology',
  degree: 'B.A. or B.S.',
  college: 'BSOS',
  subjects: ['ANTH'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Anthropology Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Anthropology B.A. checklist and sample plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1qsr8FeZJ00fB_KuYOYlZbFZcnFf4r7uZg81x17hAquU/view' },
    { title: 'Anthropology B.S. checklist and sample plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1sxy3mYl91U7hCquRgKuplNp-imutUEvbygygmS26lQo/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  unverified: { ANTH271: 'In the catalog’s field methods list; no such course in Testudo or PlanetTerp.' },
  options: [
    { id: 'ba', name: 'Bachelor of Arts (B.A.)', default: true },
    {
      id: 'bs', name: 'Bachelor of Science (B.S.)',
      note: 'Two math or statistics courses and three science courses in place of the B.A.’s one quantitative course and 18 supporting credits.',
      // The B.S. checklist's own plan (16 + 15 + 15 + 15 + 15 + 15 + 15 + 14 = 120 credits).
      sample: [
        { label: 'Year 1 Fall', items: ['#anth-foundation@DSHS+DVUP', 'ENGL101', '@FSMA', '@DSHU+SCIS', '~3', 'UNIV100|BSOS361:1'] },
        { label: 'Year 1 Spring', items: ['#anth-foundation@DSHS', '@FSOC', '@DSHU', '@DSNL:4', '~3'] },
        { label: 'Year 2 Fall', items: ['#anth-foundation', '#anth-quant-bs', '@DSNS+SCIS', '~3', '~3'] },
        { label: 'Year 2 Spring', items: ['#anth-theory', '#anth-quant-bs@FSAR', '#anth-support-bs', '~3', '~3'] },
        { label: 'Year 3 Fall', items: ['#anth-electives', '#anth-theory', '@DSSP', '~3', '~3'] },
        { label: 'Year 3 Spring', items: ['#anth-electives', '#anth-support-bs', '@FSPW', '~3', '~3'] },
        { label: 'Year 4 Fall', items: ['#anth-electives', '#anth-support-bs', '@DSSP', '~3', '~3'] },
        { label: 'Year 4 Spring', items: ['#anth-field', '#anth-electives', '~3:upper', '~3:upper', '~2'] },
      ],
    },
  ],

  groups: [
    {
      id: 'anth-foundation', title: 'Three foundational courses', kind: 'pick', count: 3, minGrade: 'C-',
      from: ['ANTH210', 'ANTH222', 'ANTH240', 'ANTH260'],
      note: 'ANTH222 is 4 credits with a lab. Students with an archaeology focus take ANTH240.',
    },
    { id: 'anth-theory', title: 'Two method and theory courses', kind: 'pick', count: 2, minGrade: 'C-', from: ['ANTH310', 'ANTH322', 'ANTH340', 'ANTH360'] },
    { id: 'anth-field', title: 'Applied field methods, 3 credits', kind: 'pick', count: 1, credits: 3, minGrade: 'C-', from: FIELD },
    {
      id: 'anth-electives', title: 'ANTH electives, 12 credits', kind: 'pick', count: 4, credits: 12, minGrade: 'C-',
      from: ['ANTH1xx', 'ANTH2xx', 'ANTH3xx', 'ANTH4xx'],
      note: 'Not counted for any other Anthropology requirement. The sample plans make two of them upper-level.',
    },
    {
      id: 'anth-quant-ba', title: 'B.A.: one quantitative skills course', kind: 'pick', count: 1, minGrade: 'C-', option: 'ba',
      from: ['BIOM301', 'ECON201', 'ECON321', 'GEOG306', 'PSYC200', 'QMMS251', 'SOCY200', 'STAT100', 'MATH107'],
      note: 'MATH107 or a higher-level MATH course.',
    },
    {
      id: 'anth-support-ba', title: 'B.A.: supporting courses, 18 credits', kind: 'pick', count: 6, credits: 18, minGrade: 'C-', option: 'ba',
      chooseFrom: 'courses a faculty member approves (ask the Anthropology advising office)',
    },
    {
      id: 'anth-quant-bs', title: 'B.S.: two math or statistics courses', kind: 'pick', count: 2, minGrade: 'C-', option: 'bs',
      from: ['STAT100', 'MATH140', 'MATH141', 'MATH120', 'MATH121'],
    },
    {
      id: 'anth-support-bs', title: 'B.S.: three supporting science courses', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: 'bs',
      from: BS_SUPPORT,
      note: 'Some have prerequisites. Taking both BSCI160 and BSCI170 needs BSCI180 only once.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or higher in every course used for the major, and a 2.0 GPA across them.' },
  ],

  // The B.A. checklist's plan (16 + 15 + 15 + 15 + 15 + 15 + 15 + 14 = 120 credits). Starred Gen Eds may double up;
  // the SCIS tags show one way to fit the two Big Question courses.
  sample: [
    { label: 'Year 1 Fall', items: ['#anth-foundation@DSHS+DVUP', 'ENGL101', '@FSMA', '@DSHU+SCIS', '~3', 'UNIV100|BSOS361:1'] },
    { label: 'Year 1 Spring', items: ['#anth-foundation@DSHS', '@FSOC', '@DSHU', '@DSNL:4', '~3'] },
    { label: 'Year 2 Fall', items: ['#anth-foundation', '#anth-quant-ba', '@DSNS+SCIS', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['#anth-theory', '#anth-support-ba', '#anth-support-ba', '@FSAR', '~3'] },
    { label: 'Year 3 Fall', items: ['#anth-theory', '#anth-electives', '#anth-support-ba', '@DSSP', '~3'] },
    { label: 'Year 3 Spring', items: ['#anth-electives', '#anth-support-ba', '#anth-support-ba', '@FSPW', '~3'] },
    { label: 'Year 4 Fall', items: ['#anth-electives', '#anth-support-ba', '@DSSP', '~3:upper', '~3'] },
    { label: 'Year 4 Spring', items: ['#anth-field', '#anth-electives', '~3:upper', '~3', '~2'] },
  ],
};
