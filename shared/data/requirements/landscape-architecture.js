// Landscape Architecture, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the department's graduation
// plan for students who started in LARC in Spring 2024 or later (Google Sheet), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog and the plan count LARC411 and LARC413 as 4 credits each; Testudo (Spring 2027) lists them at 3. TerpLaunch
// goes by Testudo, so the plan's 120 comes to 118 and a 2-credit elective brings it back to 120. LARC412 isn't in
// Testudo or PlanetTerp, so it's a one-course group.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/agriculture-natural-resources/plant-sciences-landscape-architecture/landscape-architecture-major/';

export default {
  id: 'landscape-architecture',
  name: 'Landscape Architecture',
  degree: 'B.S.',
  college: 'AGNR',
  subjects: ['LARC'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Landscape Architecture Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'LARC graduation plan, started in LARC Spring 2024 or later (department Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1lKwhUEyZikRxczaADFVXwbC9hcL6hAUjn_wHY2W5Rzw/edit?usp=sharing' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['LARC412', 'LARC451'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    {
      id: 'larc-req', title: 'Required courses', kind: 'all', minGrade: 'C-',
      items: [
        'MATH113', 'PLSC110+PLSC111', 'PLSC253', 'PLSC254', 'LARC160', 'LARC263', 'LARC265+LARC266',
        'LARC131', 'LARC230', 'LARC231', 'LARC330', 'LARC331', 'LARC430', 'LARC471',
        'LARC411', 'LARC413', 'LARC220', 'LARC221', 'LARC389', 'LARC420',
      ],
      note: 'A higher-level math course can stand in for MATH113. An approved study abroad program can stand in for the LARC389 internship. The catalog counts LARC411 and LARC413 as 4 credits each; Testudo lists them at 3.',
    },
    {
      id: 'larc-electives', title: 'Two upper-level LARC restricted electives (6 credits)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-',
      from: ['LARC451', 'LARC452', 'LARC453', 'LARC454', 'LARC461', 'LARC470'],
    },
    { id: 'larc-412', title: 'LARC412 (Construction Technology II: Materials and Structures, 4 credits; required)', kind: 'all', minGrade: 'C-', items: ['LARC412'] },
  ],

  benchmarks: [
    {
      by: 45, items: ['LARC131', 'LARC160', 'MATH113', 'PLSC110+PLSC111'], minGrade: 'C-',
      note: 'Gateway requirements, by 45 credits. You also need to pass the Studio Placement Benchmark Review (submitted in April of your first year) to enter the studio sequence (LARC230 on).',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course required for the major, including LARC courses and required courses in other departments, with a 2.0 cumulative GPA.' },
  ],

  // The department's plan: 15 + 16 + 16 + 14 + 15 + 14 + 14 + 16 = 120 credits (with Testudo's credits and the added elective).
  sample: [
    { label: 'Year 1 Fall', items: ['LARC160', 'ENGL101', 'MATH113', '@FSAR', '@DSHS+DVUP'] },
    { label: 'Year 1 Spring', items: ['LARC131', 'PLSC110+PLSC111', '@DSHS', '@DSSP', '@DVCC'] },
    { label: 'Year 2 Fall', items: ['LARC230', 'LARC220', 'LARC265', 'LARC266:1', '@DSNS+SCIS'] },
    { label: 'Year 2 Spring', items: ['LARC231', 'LARC221', 'LARC263', 'LARC411'] },
    { label: 'Year 3 Fall', items: ['LARC330', '#larc-412:4', 'PLSC253', '@FSPW'] },
    { label: 'Year 3 Spring', items: ['LARC331', 'LARC413', 'PLSC254', '@DSSP+SCIS'] },
    { label: 'Year 4 Fall', items: ['LARC430', 'LARC420', 'LARC389', '#larc-electives'] },
    { label: 'Year 4 Spring', items: ['LARC471', '#larc-electives', '~3', '~3', '~2'] },
  ],
};
