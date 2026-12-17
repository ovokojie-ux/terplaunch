// Geographical Sciences, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the BSOS advising center's
// three checklists and sample plans (the major, Geospatial Data Science, Computational Earth Observation Science),
// read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog prints the upper-level physical and human geography lists only under the Computational Earth Observation
// Science specialization; the same requirement in the major and Geospatial Data Science uses them here too. The
// techniques course and the 12 supporting credits come from department lists the catalog doesn't print, so those
// slots stay open.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/behavioral-social-sciences/geographical-sciences/geographical-sciences-major/';
const PHYSICAL = ['GEOG301', 'GEOG340', 'GEOG415', 'GEOG418', 'GEOG441', 'GEOG442'];
const HUMAN = ['GEOG330', 'GEOG332', 'GEOG333', 'GEOG335', 'GEOG413', 'GEOG431', 'GEOG432'];
const GDS_LIST = ['GEOG416', 'GEOG470', 'GEOG472', 'GEOG473', 'GEOG475', 'GEOG476', 'GEOG477'];
const CEOS_LIST = ['GEOG371', 'GEOG417', 'GEOG461', 'GEOG471', 'GEOG472'];
const UPPER = ['GEOG3xx', 'GEOG4xx'];
const SPECS = ['gds', 'ceos'];

export default {
  id: 'geographical-sciences',
  name: 'Geographical Sciences',
  degree: 'B.S.',
  college: 'BSOS',
  subjects: ['GEOG'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Geographical Sciences Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Geographical Sciences checklist and sample plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1tXJ3Zmez1Am2IXQpdCYW8P_d83-zJMLD3RthMlyaOdA/view' },
    { title: 'Computational Earth Observation Science checklist and sample plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1mmYHqVfD24-v2oKrFY4-sVGX1inXRirohmMcbgYhwfg/view' },
    { title: 'Geospatial Data Science checklist and sample plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1tEnedm8sE7vlezmdHGL8hQReB-surTnfxmbZZjta2QY/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  options: [
    { id: 'general', name: 'Geographical Sciences', default: true },
    {
      id: 'gds', name: 'Geospatial Data Science specialization',
      note: 'GEOG272, GEOG276 and GEOG373 plus two courses from the geospatial list, in place of the techniques course and most of the electives.',
      // Its own plan (14 + 16 + 15 + 14 + 16 + 15 + 15 + 15 = 120 credits).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120|MATH140:3', 'GEOG202', '@DSHU+SCIS', 'UNIV100|BSOS361:1', '~1'] },
        { label: 'Year 1 Spring', items: ['GEOG201+GEOG211', '@FSOC', '@DSHU', '~3', '~3'] },
        { label: 'Year 2 Fall', items: ['GEOG272', '#geog-human', '@DSNS+SCIS', '@DSHS', '~3'] },
        { label: 'Year 2 Spring', items: ['GEOG306', 'GEOG212', '#geog-support', '@DSSP', '~3', '~1'] },
        { label: 'Year 3 Fall', items: ['GEOG276', 'GEOG373', '#geog-support', '@FSPW', '~3', '~1'] },
        { label: 'Year 3 Spring', items: ['#geog-spec-elective', '#geog-physical', '@DVUP', '@DSSP', '~3'] },
        { label: 'Year 4 Fall', items: ['#geog-gds', '#geog-support', '~3', '~3', '~3'] },
        { label: 'Year 4 Spring', items: ['#geog-gds', '#geog-support', '~3', '~3', '~3'] },
      ],
    },
    {
      id: 'ceos', name: 'Computational Earth Observation Science specialization',
      note: 'GEOG272 and GEOG276 plus three courses from the earth observation list, in place of the techniques course and most of the electives.',
      // Its own plan (15 + 16 + 15 + 16 + 15 + 15 + 15 + 12) adds up to 119 as printed; a 1-credit elective in
      // Year 4 Spring makes the 120.
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120|MATH140:3', 'GEOG202', '@DSHU+SCIS', 'UNIV100|BSOS361:1', '~2'] },
        { label: 'Year 1 Spring', items: ['GEOG201+GEOG211', '@FSOC', '@DSHU', '~3', '~3'] },
        { label: 'Year 2 Fall', items: ['GEOG272', '#geog-human', '@DSNS+SCIS', '@DSHS', '~3'] },
        { label: 'Year 2 Spring', items: ['GEOG306', 'GEOG276', 'GEOG212', '#geog-support', '@DSSP', '~3'] },
        { label: 'Year 3 Fall', items: ['#geog-ceos', '#geog-support', '@FSPW', '@DVUP', '~3'] },
        { label: 'Year 3 Spring', items: ['#geog-spec-elective', '#geog-physical', '@DSSP', '~3', '~3'] },
        { label: 'Year 4 Fall', items: ['#geog-ceos', '#geog-support', '~3:upper', '~3:upper', '~3'] },
        { label: 'Year 4 Spring', items: ['#geog-ceos', '#geog-support', '~3:upper', '~3', '~1'] },
      ],
    },
  ],

  groups: [
    { id: 'geog-core', title: 'Required courses', kind: 'all', minGrade: 'C-', items: ['GEOG201+GEOG211', 'GEOG202', 'GEOG212', 'GEOG306'] },
    { id: 'geog-spec-core', title: 'GEOG272 and GEOG276', kind: 'all', minGrade: 'C-', option: SPECS, items: ['GEOG272', 'GEOG276'] },
    { id: 'geog-gds-core', title: 'GEOG373, Geographic Information Systems', kind: 'all', minGrade: 'C-', option: 'gds', items: ['GEOG373'] },
    { id: 'geog-physical', title: 'One upper-level physical geography course', kind: 'pick', count: 1, minGrade: 'C-', from: PHYSICAL },
    { id: 'geog-human', title: 'One upper-level human geography course', kind: 'pick', count: 1, minGrade: 'C-', from: HUMAN },
    {
      id: 'geog-technique', title: 'One upper-level geographic techniques course', kind: 'pick', count: 1, minGrade: 'C-', option: 'general',
      chooseFrom: 'the department’s list of upper-level techniques courses (ask the GEOG advising office)',
    },
    { id: 'geog-gds', title: 'Two courses from the geospatial data science list', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: 'gds', from: GDS_LIST },
    { id: 'geog-ceos', title: 'Three courses from the earth observation list', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: 'ceos', from: CEOS_LIST },
    { id: 'geog-electives', title: 'Upper-level GEOG electives, 15 credits', kind: 'pick', count: 5, credits: 15, minGrade: 'C-', option: 'general', from: UPPER },
    { id: 'geog-spec-elective', title: 'One upper-level GEOG elective', kind: 'pick', count: 1, minGrade: 'C-', option: SPECS, from: UPPER },
    { id: 'geog-math', title: 'Supporting math: MATH120 (or MATH140)', kind: 'all', minGrade: 'C-', items: ['MATH120|MATH140'] },
    {
      id: 'geog-support', title: 'Supporting courses, 12 credits', kind: 'pick', count: 4, credits: 12, minGrade: 'C-',
      chooseFrom: 'the department’s list of supporting courses, approved by a GEOG advisor; they usually relate to your specialty',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or higher in every major and supporting course, and a 2.0 GPA across them. No pass-fail for major or supporting courses.' },
  ],

  // The major's plan (14 + 16 + 15 + 16 + 16 + 15 + 15 + 13 = 120 credits). It prints Professional Writing as 4
  // credits; those courses are 3, so the fourth credit is a 1-credit elective in the same semester.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120|MATH140:3', 'GEOG202', '@DSHU+SCIS', 'UNIV100|BSOS361:1', '~1'] },
    { label: 'Year 1 Spring', items: ['GEOG201+GEOG211', '@FSOC', '@DSHU', '~3', '~3'] },
    { label: 'Year 2 Fall', items: ['#geog-electives', '#geog-human', '@DSNS+SCIS', '@DSHS', '~3'] },
    { label: 'Year 2 Spring', items: ['GEOG306', '#geog-physical', '#geog-support', 'GEOG212', '@DSSP', '~3'] },
    { label: 'Year 3 Fall', items: ['#geog-technique', '#geog-support', '@FSPW', '~3', '~3', '~1'] },
    { label: 'Year 3 Spring', items: ['#geog-electives', '@DSSP', '@DVUP', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['#geog-electives', '#geog-electives', '#geog-support', '~3:upper', '~3'] },
    { label: 'Year 4 Spring', items: ['#geog-electives', '#geog-support', '~3:upper', '~3:upper', '~1'] },
  ],
};
