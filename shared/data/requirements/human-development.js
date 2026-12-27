// Human Development, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the College of Education's
// four-year plan (PDF, January 2027), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plan's Area A is the core courses, Area B the electives and Area C the internship. Its Year 4 Spring slot is
// EDHD398 or a 400-level elective; EDHD398 is listed once in the sample (a code listed twice counts once), so the
// spring slot stands for the second half of the internship requirement. The plan's starred Gen Ed slots carry the Big
// Question and diversity requirements.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/human-development-quantitative-methodology/human-development-major/';
const PLAN = 'https://education.umd.edu/sites/default/files/uploads/inline-files/Human%20Development%204%20Year%20Major%20Bench_2701.pdf';
const CORE = ['EDHD411', 'EDHD412', 'EDHD413', 'EDHD440', 'EDHD460'];
const ELECTIVES = [
  'EDHD221', 'EDHD230', 'EDHD231', 'EDHD241', 'EDHD251', 'EDHD310', 'EDHD400', 'EDHD405', 'EDHD402', 'EDHD414', 'EDHD420', 'EDHD421', 'EDHD425', 'EDHD488*',
  'PSYC200', 'PSYC221', 'PSYC300', 'PSYC330', 'PSYC332', 'PSYC334', 'PSYC336', 'PSYC341', 'PSYC346', 'PSYC353', 'PSYC381', 'PSYC391', 'PSYC436',
  'SOCY227', 'SOCY230', 'SOCY241', 'SOCY325', 'SOCY412', 'SOCY424', 'SOCY442', 'SOCY467',
  'FMSC290', 'FMSC330', 'FMSC332', 'FMSC430', 'FMSC431', 'FMSC460',
];

export default {
  id: 'human-development',
  name: 'Human Development',
  degree: 'B.S.',
  college: 'EDUC',
  subjects: ['EDHD'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Human Development Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Human Development four-year plan (PDF)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    { id: 'hd-gateway', title: 'Gateway courses', kind: 'all', minGrade: 'C-', items: ['EDHD200', 'EDHD201', 'EDHD320'] },
    { id: 'hd-methods', title: 'Statistics and methods', kind: 'all', minGrade: 'C-', items: ['EDHD306', 'QMMS251'] },
    { id: 'hd-core', title: 'Three core courses', kind: 'pick', count: 3, minGrade: 'C-', from: CORE },
    {
      id: 'hd-elec', title: 'Four electives (12 credits)', kind: 'pick', count: 4, minGrade: 'C-', from: [...CORE, ...ELECTIVES],
      note: 'A core course not counted as core can be an elective. Electives from other departments (AAAS, AAST, AMST, ANTH, BMGT, CCJS, ECON, GVPT, HESP, HLTH, LING, RELS, SLLC, SPHL, STAT, WGSS) need the program advisor’s approval. At a faculty member’s invitation, EDHD489 or EDHD498 can replace one elective.',
    },
    { id: 'hd-390', title: 'Pro-seminar', kind: 'all', minGrade: 'C-', items: ['EDHD390'] },
    {
      id: 'hd-intern', title: 'Internship or field experience (6 credits, final year)', kind: 'pick', credits: 6, minGrade: 'C-', from: ['EDHD398', 'EDHD4xx'],
      note: 'EDHD398 for 6 credits (in one or two semesters), or 3 credits plus a 400-level elective. Six credits of 400-level electives can replace the internship, though the internship is strongly recommended.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
  ],

  // The college's plan: 120 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH107', '@DSNL+SCIS:4', 'PSYC100', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['EDHD200', '@DSHU+SCIS', '#hd-elec', '#hd-core', '@FSOC'] },
    { label: 'Year 2 Fall', items: ['EDHD201', 'EDHD320', '@DSHU+DVUP|DVCC', '@DVUP', '~3'] },
    { label: 'Year 2 Spring', items: ['EDHD306', '#hd-elec', '@DSSP', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['QMMS251', 'EDHD390', '#hd-core', '@DSSP', '~3', '~3'] },
    { label: 'Year 3 Spring', items: ['#hd-core', '~3', '~3', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['EDHD398:3', '#hd-elec', '@FSPW', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['#hd-intern', '#hd-elec', '~3', '~3', '~3'] },
  ],
};
