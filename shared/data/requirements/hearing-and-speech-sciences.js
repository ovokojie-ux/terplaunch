// Hearing and Speech Sciences, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the department's
// checklist and sample plan (Google Sheets), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The allied/related field courses come from a list the HESP advisor keeps, which the catalog doesn't print, so those
// slots are left for you to fill. The plan's starred Gen Ed slots carry the two Big Question courses.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/behavioral-social-sciences/hearing-speech-sciences/hearing-speech-sciences-major/';
const PLAN = 'https://docs.google.com/spreadsheets/d/1_xvLhdujK5vC-r4AC9Xw1LkkSA0i3k8xz410AEb4668/view';
const DISORDERS = ['HESP402', 'HESP404', 'HESP406', 'HESP498'];

export default {
  id: 'hearing-and-speech-sciences',
  name: 'Hearing and Speech Sciences',
  degree: 'B.S.',
  college: 'BSOS',
  subjects: ['HESP'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Hearing and Speech Sciences Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'HESP checklist and sample plan (Google Sheets)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    {
      id: 'hesp-core', title: 'Required HESP courses', kind: 'all', minGrade: 'C-',
      items: ['HESP120', 'HESP202', 'HESP300', 'HESP305', 'HESP311', 'HESP400', 'HESP403', 'HESP407', 'HESP411'],
      note: 'HESP305 is fall only; HESP311 and HESP407 are spring only. A HESP prerequisite needs a C- or better.',
    },
    { id: 'hesp-disorder', title: 'One disorders course', kind: 'pick', count: 1, minGrade: 'C-', from: DISORDERS },
    {
      id: 'hesp-elec', title: 'One HESP elective', kind: 'pick', count: 1, minGrade: 'C-',
      from: [...DISORDERS, 'HESP413', 'HESP415', 'HESP416', 'HESP417', 'HESP422'],
      note: 'Internships, clinical and research experiences (HESP386, 388, 389, 418, 469, 499) don’t count here. Some of these courses are prerequisites for graduate programs; check the ones you’re aiming for.',
    },
    {
      id: 'hesp-support', title: 'Additional major requirements', kind: 'all', minGrade: 'C-',
      items: ['PSYC100', 'QMMS251|PSYC200|BIOM301', 'PHYS102+PHYS103'],
    },
    {
      id: 'hesp-bio', title: 'A biology course on human systems', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['BSCI170+BSCI180', 'BSCI170+BSCI171', 'BSCI103'], note: 'Or another biology course on human systems (not plants or insects); ask your advisor.',
    },
    { id: 'hesp-allied', title: 'Two allied/related field courses', kind: 'pick', count: 2, minGrade: 'C-', chooseFrom: 'the list kept by the HESP academic advisor' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Advising is required before registration each semester, because the courses must be taken in order.' },
  ],

  // The department's plan: 120 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'HESP120', '@DSHU+SCIS', '~3', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['HESP202', 'BSCI170+BSCI180', 'PSYC100', '@FSOC', '~3'] },
    { label: 'Year 2 Fall', items: ['PHYS102+PHYS103', 'HESP305', '@DSHU+SCIS', '@DVUP|DVCC', '~2'] },
    { label: 'Year 2 Spring', items: ['HESP300', 'HESP311', '@DSSP', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['QMMS251|PSYC200|BIOM301', 'HESP400', 'HESP411', '@DVUP', '~3'] },
    { label: 'Year 3 Spring', items: ['HESP402', 'HESP413', '@DSHS', '@FSPW', '~3'] },
    { label: 'Year 4 Fall', items: ['HESP403', '#hesp-allied', '~3:upper', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['HESP407', '#hesp-allied', '~3:upper', '~3:upper', '~1'] },
  ],
};
