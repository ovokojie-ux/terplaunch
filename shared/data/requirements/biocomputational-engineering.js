// Biocomputational Engineering, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the Clark School's
// graduation plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The last two years are at the Universities at Shady Grove (USG). The plan adds up to 113 credits: it shows two of
// the four technical electives and 24 of the 25 Gen Ed credits the catalog asks for before admission. Here the other
// two electives go in Year 3 Spring and Year 4 Fall, and a 1-credit elective in Year 2 Fall makes 120. The plan's
// eight "General Ed Requirement" slots carry the Gen Ed tags still needed; ENES100 counts as Scholarship in Practice.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/bioengineering/biocomputational-engineering-major/';

export default {
  id: 'biocomputational-engineering',
  name: 'Biocomputational Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['ENBC'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Biocomputational Engineering Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Biocomputational Engineering graduation plan (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/biocomp_fall_2026_gradplan.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['ENBC411', 'ENBC413', 'ENBC435', 'ENBC442', 'ENBC443', 'ENBC444', 'ENBC445'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    {
      id: 'enbc-prior', title: 'Before admission: math, science and engineering', kind: 'all',
      items: ['ENGL101', 'MATH140', 'MATH141', 'MATH241', 'PHYS161', 'PHYS260', 'PHYS261', 'ENES100', 'CHEM135', 'CHEM136', 'BSCI170|BIOE120'],
      note: 'Plus 60 credits and the lower-level Gen Ed courses (or an A.A. or A.S. from a Maryland public institution).',
    },
    { id: 'enbc-matlab', title: 'Before admission: a MATLAB programming course', kind: 'pick', count: 1, from: ['BIOE241'], note: 'BIOE241 or an equivalent.' },
    {
      id: 'enbc-core', title: 'Biocomputational Engineering courses', kind: 'all',
      items: ['ENBC301', 'ENBC311', 'ENBC312', 'ENBC321', 'ENBC322', 'ENBC331', 'ENBC332', 'ENBC341', 'ENBC342', 'ENBC351', 'ENBC352', 'ENBC353', 'ENBC425', 'ENBC431', 'ENBC441', 'ENBC491'],
    },
    {
      id: 'enbc-electives', title: 'Four technical electives (12 credits)', kind: 'pick', count: 4, credits: 12,
      from: ['ENBC403', 'ENBC411', 'ENBC413', 'ENBC423', 'ENBC435', 'ENBC442', 'ENBC443', 'ENBC444', 'ENBC445', 'ENBC455'],
      note: 'From the program director’s approved list of engineering and biology courses (these are some). At least two in engineering, math or programming; at most two in biology. Electives from other USG universities can count.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules.' },
  ],

  sample: [
    { label: 'Year 1 Fall', items: ['MATH140', 'CHEM135', 'CHEM136', 'ENGL101', '@FSOC', '@DSHS+SCIS'] },
    { label: 'Year 1 Spring', items: ['ENES100', 'BIOE120', 'MATH141', 'PHYS161', '@DSHU+SCIS'] },
    { label: 'Year 2 Fall', items: ['MATH241', 'BIOE241', '@DSHS+DVUP', '@DSHU+DVUP|DVCC', '~1'] },
    { label: 'Year 2 Spring', items: ['PHYS260', 'PHYS261', '@DSSP', '@any', '@any'] },
    { label: 'Year 3 Fall', items: ['ENBC301', 'ENBC311', 'ENBC331', 'ENBC332', 'ENBC341', 'ENBC322'] },
    { label: 'Year 3 Spring', items: ['ENBC312', 'ENBC351', 'ENBC342', 'ENBC352', 'ENBC321', '#enbc-electives'] },
    { label: 'Year 4 Fall', items: ['ENBC353', 'ENBC431', 'ENBC425', 'ENGL393', '#enbc-electives'] },
    { label: 'Year 4 Spring', items: ['#enbc-electives', 'ENBC441', 'ENBC491', '#enbc-electives'] },
  ],
};
