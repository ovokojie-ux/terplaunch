// Public Policy, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the School of Public Policy's
// sample four-year plan, read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
//
// The focus areas and their course lists live on the school's website, not in the catalog, so the focus and
// elective slots stay open.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/public-policy/public-policy-major/';

export default {
  id: 'public-policy',
  name: 'Public Policy',
  degree: 'B.A.',
  college: 'PLCY',
  subjects: ['PLCY'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Public Policy Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Public Policy sample four-year plan (School of Public Policy, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1s1-eel6n8YcFf5F7fcAMZxx4hhSrEjpi/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    {
      id: 'plcy-core', title: 'Required courses', kind: 'all', minGrade: 'C-',
      items: ['PLCY100', 'PLCY101', 'STAT100', 'PLCY200', 'HIST201', 'ECON200', 'PLCY201', 'PLCY203', 'PLCY300', 'PLCY302', 'PLCY303', 'PLCY304', 'PLCY309'],
      note: 'A STAT100 equivalent is accepted. PLCY304 is 4 credits; PLCY309 (internship) is 3 to 6.',
    },
    { id: 'plcy-senior', title: 'Senior courses', kind: 'all', minGrade: 'C-', items: ['PLCY400', 'PLCY401'], afterCredits: 90, note: 'Taken after 90 credits.' },
    {
      id: 'plcy-focus-intro', title: 'One introductory public policy focus course', kind: 'pick', count: 1, minGrade: 'C-',
      chooseFrom: 'the School of Public Policy’s introductory focus area courses (spp.umd.edu)',
    },
    {
      id: 'plcy-focus', title: 'Three focus area or PLCY elective courses', kind: 'pick', count: 3, credits: 9, minGrade: 'C-',
      chooseFrom: 'courses in your focus area or PLCY electives (spp.umd.edu)',
    },
  ],

  benchmarks: [
    { by: 30, items: ['PLCY100', 'PLCY101'], minGrade: 'C-', note: 'Benchmark 1: by the end of two semesters in the major.' },
    { by: 60, items: ['STAT100', 'PLCY200'], minGrade: 'C-', note: 'Benchmark 2: by the end of four semesters in the major.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 average across them.' },
  ],

  // The school's plan (15 + 15 + 15 + 16 + 16 + 15 + 15 + 13 = 120 credits). Its Gen Eds come mostly from the major:
  // PLCY101 and PLCY201 are Big Question courses, PLCY201 is the in-major Scholarship in Practice and PLCY302 the
  // Cultural Competence course.
  sample: [
    { label: 'Year 1 Fall', items: ['PLCY100', '@FSOC', '@DSHU', 'HIST201', '~3'] },
    { label: 'Year 1 Spring', items: ['ENGL101', '@DSNS', 'PLCY200', 'PLCY101', '~3'] },
    { label: 'Year 2 Fall', items: ['ECON200', 'STAT100', 'PLCY203', '#plcy-focus-intro', '~3'] },
    { label: 'Year 2 Spring', items: ['@DSNL:4', 'PLCY201', 'PLCY302', '@DSSP', '~3'] },
    { label: 'Year 3 Fall', items: ['PLCY300', 'PLCY304:4', '#plcy-focus', '@FSPW', '~3'] },
    { label: 'Year 3 Spring', items: ['PLCY303', 'PLCY309:3', '~3', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['PLCY401', '#plcy-focus', '~3', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['PLCY400', '#plcy-focus', '~3', '~3', '~1'] },
  ],
};
