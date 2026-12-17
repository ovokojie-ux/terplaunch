// Technology and Information Design, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the College of
// Information's graduation plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plan counts IDEA258 as 3 credits; the catalog makes it 1 (its Benchmark courses add up to 16 credits that
// way), so a 2-credit elective keeps Year 1 Fall at 15 here. Its Year 4 Fall adds up to 14, not the 15 it prints.
// The plan takes PLCY380 for the INST380-or-PLCY380 requirement.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/information/technology-info-design-major/';

export default {
  id: 'technology-and-information-design',
  name: 'Technology and Information Design',
  degree: 'B.A.',
  college: 'INFO',
  subjects: ['INST'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Technology and Information Design Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Technology and Information Design graduation plan (College of Information, PDF)', url: 'https://info.umd.edu/wp-content/uploads/Bachelor-of-Arts-in-Technology-and-Information-Design-GRADUATION-PLAN-1.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['IDEA258', 'INST404', 'INST460'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    { id: 'tdin-idea', title: 'IDEA258A, Becoming a Design Thinker (1 credit)', kind: 'pick', count: 1, minGrade: 'C-', from: ['IDEA258A', 'IDEA258'] },
    {
      id: 'tdin-core', title: 'Core courses', kind: 'all', minGrade: 'C-',
      items: ['INST104', 'INST126', 'INST201', 'SOCY105', 'STAT100', 'INST204', 'INST380|PLCY380', 'INST367', 'INST406', 'INST454', 'INST466', 'INST491'],
    },
    {
      id: 'tdin-electives', title: 'Major electives (18 credits)', kind: 'pick', count: 6, credits: 18, minGrade: 'C-',
      from: ['INST311', 'INST352', 'INST366', 'INST401', 'INST402', 'INST404', 'INST405', 'INST441', 'INST460', 'INST463'],
      note: 'The program committee can approve other courses for this list.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['INST104', 'INST126'], minGrade: 'C-', note: 'Benchmark I: within your first two semesters in the program, with IDEA258A.' },
    { by: 45, items: ['INST201', 'SOCY105', 'STAT100'], minGrade: 'C-', note: 'Benchmark II: within your first three semesters in the program.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Missing a benchmark can mean dismissal from the program.' },
  ],

  sample: [
    { label: 'Year 1 Fall', items: ['@FSMA', '#tdin-idea:1', 'ENGL101', 'INST104', '@DSHU+DVUP', '~2'] },
    { label: 'Year 1 Spring', items: ['INST126', 'STAT100', 'SOCY105', '@FSOC', '~3'] },
    { label: 'Year 2 Fall', items: ['INST201', 'INST204', '@DSNL:4', '@DSSP', '~3'] },
    { label: 'Year 2 Spring', items: ['PLCY380', '@DSNS', '@DSSP', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['INST406', '@FSPW', '#tdin-electives', '~3', '~3'] },
    { label: 'Year 3 Spring', items: ['INST367', '#tdin-electives', '#tdin-electives', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['INST454', 'INST466', '#tdin-electives', '~3', '~2'] },
    { label: 'Year 4 Spring', items: ['INST491', '#tdin-electives', '#tdin-electives', '~3', '~3'] },
  ],
};
