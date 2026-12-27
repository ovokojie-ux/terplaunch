// Elementary/Middle Special Education, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the College
// of Education's four-year plan (PDF, January 2025; one file with both tracks), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plan puts EDSP490 in Professional Semester III and EDSP487 in IV; the catalog lists them the other way round.
// The sample follows the plan. The plan's "Gen Ed (as needed)" slot takes a Big Question course, and its non-major
// Scholarship in Practice slot is also a Big Question course, so both Big Question requirements are met.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/counseling-higher-special-education/elementary-middle-special-education-major/';
const PLAN = 'https://education.umd.edu/sites/default/files/uploads/inline-files/Special%20Education%20ELEM-Middle%204%20Year%20Major%20Bench%20_%202501.pdf';

const YEARS_1_3F = [
  { label: 'Year 1 Fall', items: ['ENGL101', 'MATH107', '@DSNL:4', 'SOCY100|SOCY105', 'UNIV100'] },
  { label: 'Year 1 Spring', items: ['#emse-lit', 'MATH212', 'HIST201|HIST200', 'PSYC100', '@FSOC'] },
  { label: 'Year 2 Fall', items: ['EDSP210|EDSP211', 'STAT100', 'TLPL250|TLPL360', 'CHSE376|HESP202', 'PHYS115'] },
  { label: 'Year 2 Spring', items: ['EDHD411|PSYC355', '@DSSP+SCIS', '@SCIS', 'MATH213', '~3'] },
  { label: 'Year 3 Fall', items: ['EDSP400', 'EDSP411', 'EDSP413', 'EDSP443', 'EDSP451', 'EDSP425'] },
];

// Track 2: the plan's Track 2 page. 122 credits.
const TRACK2 = [
  ...YEARS_1_3F,
  { label: 'Year 3 Spring', items: ['TLPL362', 'EDSP415', 'EDSP416', 'EDSP485', 'EDSP426', '@FSPW'] },
  { label: 'Year 4 Fall', items: ['EDSP404', 'EDSP452:3', 'EDSP484', 'EDSP490', 'TLPL321'] },
  { label: 'Year 4 Spring', items: ['EDSP487', 'EDSP495:12'] },
];

export default {
  id: 'elementary-middle-special-education',
  name: 'Elementary/Middle Special Education',
  degree: 'B.S.',
  college: 'EDUC',
  subjects: ['EDSP'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Elementary/Middle Special Education Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Elementary/Middle Special Education four-year plan, Tracks 1 and 2 (PDF)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 122,
  options: [
    { id: 'track1', name: 'Track 1', default: true, note: 'The college’s Track 1 plan.' },
    { id: 'track2', name: 'Track 2', sample: TRACK2, note: 'The college’s Track 2 plan.' },
  ],

  groups: [
    { id: 'emse-found', title: 'EDSP210 or EDSP211 (B- or better)', kind: 'pick', count: 1, minGrade: 'B-', from: ['EDSP210', 'EDSP211'] },
    {
      id: 'emse-college', title: 'College requirements', kind: 'all', minGrade: 'C-',
      items: ['PSYC100', 'SOCY100|SOCY105', 'HIST200|HIST201', 'HESP202|CHSE376', 'STAT100', 'EDHD411|PSYC355', 'MATH212', 'MATH213', 'TLPL360|TLPL250'],
      note: 'The plan also allows EDSP376 for CHSE376.',
    },
    {
      id: 'emse-lit', title: 'One English literature course (Humanities)', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['ENGL2xx', 'ENGL3xx', 'ENGL4xx'], exclude: ['ENGL39x'], note: 'Any ENGL literature course that counts for Gen Ed Humanities (not a writing course).',
    },
    {
      id: 'emse-sem1', title: 'Professional Semester I (fall only)', kind: 'all', minGrade: 'C-',
      items: ['EDSP411', 'EDSP413', 'EDSP400', 'EDSP451', 'EDSP443', 'EDSP425'], note: 'Admission to teacher education comes first.',
    },
    { id: 'emse-sem2', title: 'Professional Semester II (spring only)', kind: 'all', minGrade: 'C-', items: ['EDSP415', 'EDSP416', 'EDSP485', 'EDSP426'] },
    { id: 'emse-sem2-t1', title: 'Track 1, Professional Semester II', kind: 'all', option: 'track1', minGrade: 'C-', items: ['EDSP403', 'EDSP410'] },
    { id: 'emse-sem2-t2', title: 'Track 2, Professional Semester II', kind: 'all', option: 'track2', minGrade: 'C-', items: ['TLPL362'] },
    {
      id: 'emse-sem34', title: 'Professional Semesters III (fall) and IV (spring)', kind: 'all', minGrade: 'C-',
      items: ['EDSP484', 'EDSP487', 'EDSP404', 'EDSP452', 'EDSP490', 'EDSP495'],
      note: 'EDSP452 is 2-4 credits (3 in the plan); the student-teaching internship EDSP495 is 12 credits in Track 1 and 6-12 in Track 2 (12 in the plan).',
    },
    { id: 'emse-sem3-t2', title: 'Track 2, Professional Semester III', kind: 'all', option: 'track2', minGrade: 'C-', items: ['TLPL321'] },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'A biological science with lab and a physical science with lab (4 credits each); the plan recommends PHYS115 for the physical science.' },
    { type: 'note', text: 'A 2.75 GPA after admission to teacher education, and satisfactory evaluations on the College of Education Foundational Competencies. Talk with a program advisor early: the program runs in a fixed sequence of fall and spring semesters.' },
  ],

  // Track 1: the plan's Track 1 page. 122 credits.
  sample: [
    ...YEARS_1_3F,
    { label: 'Year 3 Spring', items: ['EDSP403', 'EDSP410', 'EDSP415', 'EDSP416', 'EDSP485', 'EDSP426'] },
    { label: 'Year 4 Fall', items: ['EDSP404', 'EDSP452:3', 'EDSP484', 'EDSP490', '@FSPW'] },
    { label: 'Year 4 Spring', items: ['EDSP487', 'EDSP495:12'] },
  ],
};
