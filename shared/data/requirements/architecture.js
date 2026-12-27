// Architecture, B.S. or B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the school's four-year
// academic plans (PDFs, July 2026), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plans list courses without credits; the credits here are Testudo's. The B.S. plan leaves out ARCH474
// (1 credit), which the catalog requires; it's added to Year 4 Fall, so the plan's 120 is 121. The plans count
// UNIV100 (1 credit) in Year 1 Fall; it isn't a major requirement.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/architecture-planning-preservation/architecture-major/';
const PLAN = d => `https://arch.umd.edu/sites/default/files/2026-07/${d}_Arch_Plan_of_Study_rem.pdf`;
const UPPER = ['ARCH3xx', 'ARCH4xx'];
const NOT_ELECTIVE = ['ARCH300', 'ARCH400', 'ARCH401', 'ARCH402', 'ARCH403', 'ARCH404', 'ARCH405', 'ARCH406', 'ARCH407', 'ARCH462', 'ARCH463', 'ARCH464', 'ARCH465', 'ARCH466', 'ARCH474'];
const DIRECTED = 'Up to 6 of these credits can be directed electives, inside or outside the major, that your advisor approves.';

const YEARS_1_2 = [
  { label: 'Year 1 Fall', items: ['ARCH171', 'MATH120|MATH140', 'ENGL101', '~3', 'UNIV100'] },
  { label: 'Year 1 Spring', items: ['ARCH225', 'ARCH200', 'PHYS121', '@DSHS+SCIS', '@DSSP'] },
  { label: 'Year 2 Fall', items: ['ARCH201', 'ARCH226', 'ARCH300', 'ARCH462', '@DSNS+SCIS', '@DVUP'] },
  { label: 'Year 2 Spring', items: ['ARCH400', 'ARCH463', '~3', '@DSHS+DVUP|DVCC'] },
];

// B.A. plan: 13 + 16 + 16 + 15 + 15 + 15 + 15 + 15 = 120 credits.
const BA = [
  ...YEARS_1_2,
  { label: 'Year 3 Fall', items: ['@FSPW', '#arch-ba-electives', '#arch-ba-electives', '#arch-ba-electives', '~3'] },
  { label: 'Year 3 Spring', items: ['#arch-ba-electives', '#arch-ba-electives', '#arch-ba-electives', '~3', '~3'] },
  { label: 'Year 4 Fall', items: ['#arch-ba-electives', '#arch-ba-electives', '@FSOC', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['#arch-ba-electives', '#arch-ba-electives', '~3', '~3', '~3'] },
];

export default {
  id: 'architecture',
  name: 'Architecture',
  degree: 'B.A. or B.S.',
  college: 'ARCH',
  subjects: ['ARCH'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Architecture Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'B.S. in Architecture Four Year Academic Plan (PDF)', url: PLAN('BS') },
    { title: 'B.A. in Architecture Four Year Academic Plan (PDF)', url: PLAN('BA') },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  unverified: Object.fromEntries(['ARCH474'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'bs', name: 'B.S.', default: true, note: 'The school’s B.S. plan, with ARCH474 (1 credit) added in Year 4 Fall, since the catalog requires it.' },
    { id: 'ba', name: 'B.A.', sample: BA, sampleCredits: 120, note: 'The school’s B.A. plan.' },
  ],

  groups: [
    {
      id: 'arch-core', title: 'Required for both degrees', kind: 'all', minGrade: 'C-',
      items: ['MATH120|MATH140', 'PHYS121', 'ARCH171', 'ARCH225', 'ARCH200', 'ARCH226', 'ARCH300', 'ARCH201', 'ARCH462', 'ARCH400', 'ARCH463'],
      note: 'A 2.0 average across the major’s requirements.',
    },
    { id: 'arch-bs-req', title: 'B.S.: three more design studios and the technical courses', kind: 'all', option: 'bs', minGrade: 'C-', items: ['ARCH401', 'ARCH402', 'ARCH403', 'ARCH464', 'ARCH465', 'ARCH466'] },
    { id: 'arch-bs-474', title: 'ARCH474 (1 credit; required for the B.S.)', kind: 'all', option: 'bs', minGrade: 'C-', items: ['ARCH474'] },
    {
      id: 'arch-bs-electives', title: 'B.S.: upper-level ARCH electives (12 credits)', kind: 'pick', credits: 12, option: 'bs', minGrade: 'C-',
      from: UPPER, exclude: NOT_ELECTIVE, note: `An ARCH408 special-topics studio (6 credits) counts. ${DIRECTED}`,
    },
    {
      id: 'arch-ba-electives', title: 'B.A.: upper-level ARCH electives (30 credits)', kind: 'pick', credits: 30, option: 'ba', minGrade: 'C-',
      from: UPPER, exclude: NOT_ELECTIVE, note: 'The catalog allows up to 9 of these credits as directed electives inside or outside the major; the school’s plan says up to 6. Ask your advisor.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['ARCH171', 'ARCH200', 'MATH120|MATH140'], minGrade: 'C-', note: 'Benchmark 1, by the end of two semesters (TerpLaunch counts that as 30 credits).' },
    { by: 60, items: ['ARCH300', 'ARCH462'], minGrade: 'C-', note: 'Benchmark 2, by the end of four semesters (60 credits).' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'upperLevelCredits', min: 45 },
    { type: 'note', text: 'C- or better in every major course, and in MATH120 (or MATH140) and PHYS121.' },
  ],

  // B.S. plan: 13 + 16 + 16 + 15 + 15 + 15 + 16 + 15 = 121 credits.
  sample: [
    ...YEARS_1_2,
    { label: 'Year 3 Fall', items: ['@FSPW', 'ARCH401', 'ARCH464', '~3'] },
    { label: 'Year 3 Spring', items: ['ARCH402', 'ARCH465', '#arch-bs-electives', '~3'] },
    { label: 'Year 4 Fall', items: ['ARCH403', 'ARCH466', '#arch-bs-474:1', '#arch-bs-electives', '~3'] },
    { label: 'Year 4 Spring', items: ['#arch-bs-electives', '#arch-bs-electives', '#arch-bs-electives', '~3', '~3'] },
  ],
};
