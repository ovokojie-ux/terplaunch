// Fire Protection Engineering, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the Clark School's
// graduation plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plan also lists ENFP101 (1 credit) as optional in Year 1 Fall; it's left out here, so the sample is the
// catalog's 120 credits. Gen Ed: ENES100 counts as Scholarship in Practice.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/fire-protection-engineering/fire-protection-engineering-major/';
const REQUIRED_ENFP = ['ENFP201', 'ENFP250', 'ENFP300', 'ENFP310', 'ENFP312', 'ENFP350', 'ENFP405', 'ENFP410', 'ENFP411', 'ENFP413', 'ENFP415', 'ENFP420', 'ENFP425', 'ENFP426', 'ENFP440'];
const ENGINEERING = ['ENAE', 'ENBC', 'ENCE', 'CHBE', 'ENEB', 'ENEE', 'ENES', 'ENFP', 'ENMA', 'ENME', 'ENMT', 'ENRE', 'BIOE'];

export default {
  id: 'fire-protection-engineering',
  name: 'Fire Protection Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['ENFP'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Fire Protection Engineering Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Fire Protection Engineering graduation plan (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/fire_protection_fall_2026_gradplan.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    { id: 'fp-science', title: 'Math and science', kind: 'all', items: ['CHEM135', 'MATH140', 'MATH141', 'MATH241|MATH240', 'MATH246', 'PHYS161', 'PHYS260+PHYS261'] },
    { id: 'fp-eng', title: 'Engineering sciences', kind: 'all', items: ['ENES100', 'ENES102', 'ENES220', 'ENES221', 'ENES232'] },
    { id: 'fp-core', title: 'Fire Protection Engineering courses', kind: 'all', items: REQUIRED_ENFP },
    { id: 'fp-tech-math', title: 'Technical elective: math or statistics (3 credits, 400 level)', kind: 'pick', count: 1, from: ['MATH4xx', 'STAT4xx'] },
    { id: 'fp-tech-enfp', title: 'Technical elective: Fire Protection (3 credits, 400 level)', kind: 'pick', count: 1, from: ['ENFP4xx'], exclude: REQUIRED_ENFP },
    {
      id: 'fp-tech-eng', title: 'Technical electives: engineering or science (6 credits)', kind: 'pick', count: 2, credits: 6,
      from: [...ENGINEERING.flatMap(s => [`${s}3xx`, `${s}4xx`]), 'CHEM4xx', 'CMSC4xx', 'MATH4xx', 'PHYS4xx'],
      exclude: REQUIRED_ENFP,
      note: 'Engineering courses at the 300 level or above, or CHEM, CMSC, MATH or PHYS at the 400 level. Choose all technical electives with your advisor.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'The Clark School sets minimum grades in key prerequisite courses (academiccatalog.umd.edu, College of Engineering) and reviews academic benchmarks (4yearplans.umd.edu).' },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules.' },
  ],

  // The Clark School's plan without the optional ENFP101 (13 + 16 + 17 + 15 + 15 + 16 + 15 + 13 = 120 credits).
  sample: [
    { label: 'Year 1 Fall', items: ['ENES100', 'MATH140', 'CHEM135', 'ENGL101'] },
    { label: 'Year 1 Spring', items: ['ENES102', 'MATH141', 'PHYS161', '@DSHS+SCIS', '@DSHU+DVUP|DVCC'] },
    { label: 'Year 2 Fall', items: ['ENFP250', 'ENES221', 'MATH241|MATH240', 'PHYS260+PHYS261', '@DSSP'] },
    { label: 'Year 2 Spring', items: ['ENFP201', 'ENES220', 'ENES232', 'MATH246', '@FSOC'] },
    { label: 'Year 3 Fall', items: ['ENFP300', 'ENFP440', '#fp-tech-math', '@FSPW', '@DSHS+DVUP'] },
    { label: 'Year 3 Spring', items: ['ENFP310', 'ENFP312', 'ENFP350', 'ENFP413', '#fp-tech-eng', '@DSHU+SCIS'] },
    { label: 'Year 4 Fall', items: ['ENFP405', 'ENFP410', 'ENFP415', 'ENFP425', '#fp-tech-enfp'] },
    { label: 'Year 4 Spring', items: ['ENFP411', 'ENFP420', 'ENFP426', '#fp-tech-eng'] },
  ],
};
