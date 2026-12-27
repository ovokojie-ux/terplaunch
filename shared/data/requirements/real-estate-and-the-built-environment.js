// Real Estate and the Built Environment, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the
// school's four-year academic plan (PDF, March 2026), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plan lists courses without credits; the credits here are Testudo's (UNIV100 is 1 credit, the plan's lab
// science 4). The catalog's finance cognate is RDEV270 or BMGT210; the plan writes BMIN210, the current code.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/architecture-planning-preservation/real-estate-built-environment-major/';
const COGNATES = ['RDEV270', 'BMGT210', 'BMIN210', 'RDEV440', 'RDEV445', 'ARCH270', 'HISP200', 'HISP205', 'URSP250', 'URSP372'];

export default {
  id: 'real-estate-and-the-built-environment',
  name: 'Real Estate and the Built Environment',
  degree: 'B.A.',
  college: 'ARCH',
  subjects: ['RDEV'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Real Estate and the Built Environment Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'B.A. in Real Estate and the Built Environment Four Year Academic Plan (PDF)', url: 'https://arch.umd.edu/sites/default/files/2026-03/REBE_Plan_of_Study_032326.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 122,
  unverified: Object.fromEntries(['PLCY312', 'RDEV478'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    { id: 'rebe-core', title: 'Core required courses', kind: 'all', minGrade: 'C-', items: ['RDEV250|ARCH271', 'RDEV350', 'RDEV410', 'RDEV415', 'RDEV450'], note: 'A 2.0 average across the major’s requirements.' },
    { id: 'rebe-finance', title: 'Cognate: one finance course', kind: 'pick', count: 1, minGrade: 'C-', from: ['RDEV270', 'BMGT210|BMIN210'] },
    { id: 'rebe-design', title: 'Cognate: one architecture or design course', kind: 'pick', count: 1, credits: 3, minGrade: 'C-', from: ['RDEV440', 'RDEV445', 'ARCH270'], note: 'ARCH270 and RDEV440 are fall-only; RDEV445 is spring-only.' },
    { id: 'rebe-preservation', title: 'Cognate: one historic preservation course', kind: 'pick', count: 1, credits: 3, minGrade: 'C-', from: ['HISP200', 'HISP205'] },
    { id: 'rebe-planning', title: 'Cognate: one urban planning course', kind: 'pick', count: 1, credits: 3, minGrade: 'C-', from: ['URSP250', 'URSP372'], note: 'URSP250 is fall-only; URSP372 is spring-only.' },
    {
      id: 'rebe-culmination', title: 'Culmination: 3-4 credits of RDEV47X', kind: 'pick', credits: 3, minGrade: 'C-',
      from: ['RDEV470', 'RDEV471', 'RDEV472', 'RDEV473', 'RDEV478'], note: 'Four credits if you took the 2-credit BMGT210 for the finance cognate, three if RDEV270.',
    },
    {
      id: 'rebe-electives', title: 'Three REBE electives (9 credits)', kind: 'pick', count: 3, credits: 9, minGrade: 'C-',
      from: [
        ...COGNATES, 'AASP101', 'AGNR301|PLCY301', 'AMST205', 'AMST207', 'AMST262', 'ARCH170', 'ARCH201', 'ARCH225', 'ARCH226', 'ARCH420', 'ARCH435',
        'BMGT313', 'BMGT345', 'BMGT350', 'BMGT382', 'BMGT445', 'BMGT461', 'COMM330', 'COMM385', 'COMM425', 'ECON200', 'ECON490',
        'ENCE325', 'ENCE420', 'ENCE421', 'ENCE422', 'ENSP330', 'ENSP340', 'GVPT260', 'GVPT273', 'HIST135', 'LARC452', 'LARC461',
        'MIEH330', 'MIEH331', 'PHSC430', 'PLCY215', 'PLCY312', 'PLCY313',
      ],
      note: 'A cognate course you didn’t use for a cognate requirement counts here. So can approved summer study abroad courses and other courses the program director approves. Some have prerequisites, and seats aren’t held for REBE students.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['RDEV250|ARCH271', 'HISP200'], minGrade: 'C-', note: 'Benchmark 1, by the end of two semesters (TerpLaunch counts that as 30 credits).' },
    { by: 60, items: ['RDEV270|BMGT210|BMIN210', 'RDEV350'], minGrade: 'C-', note: 'Benchmark 2, by the end of four semesters (60 credits).' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'upperLevelCredits', min: 30 },
    { type: 'note', text: 'C- or better in every major course.' },
  ],

  // The school's plan: 16 + 15 + 15 + 16 + 15 + 15 + 15 + 15 = 122 credits with Testudo's credits.
  sample: [
    { label: 'Year 1 Fall', items: ['RDEV250', 'ENGL101', '@FSMA', '@DSHS', '~3', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['HISP200', '@FSAR', '@DSHU', '@DSSP', '~3'] },
    { label: 'Year 2 Fall', items: ['RDEV270', 'URSP250', '@DSNS', '@DVUP|DVCC', '~3'] },
    { label: 'Year 2 Spring', items: ['RDEV350', '@DSNL:4', '@FSOC', '@DSHS', '@any'] },
    { label: 'Year 3 Fall', items: ['RDEV450', '@FSPW', '~3', '~3:upper', '~3'] },
    { label: 'Year 3 Spring', items: ['RDEV410', '#rebe-electives', '#rebe-electives', '~3:upper', '~3'] },
    { label: 'Year 4 Fall', items: ['RDEV440', '#rebe-culmination', '~3:upper', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['RDEV415', '#rebe-electives', '~3:upper', '~3', '~3'] },
  ],
};
