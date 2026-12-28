// Neuroscience, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog, read Dec 28, 2026.
// Format: see shared/data/requirements/index.js.
//
// The department's own page with sample plans (neur.umd.edu) couldn't be read: its server sends an incomplete
// certificate chain, so the connection fails a security check, and we don't skip those checks. The catalog lists
// every requirement, so the groups come from it; the two sample plans are TerpLaunch's layouts (OWN_PLAN), in
// prerequisite order, at 17 credits or fewer a semester, using only courses Neuroscience majors can register for
// (several Behavioral and Cognitive courses, like PSYC300, 404, 406 and 407, are restricted to Psychology majors
// on Testudo). The catalog gives no minimum grade for major courses beyond the C- gateway courses, so none is set.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/computer-mathematical-natural-sciences/biology/neuroscience-major/';
const OWN_PLAN = 'The department’s sample plans weren’t reachable, so this one is TerpLaunch’s layout of the catalog’s list. Check it with your Neuroscience advisor (advising is required every semester).';
const MCP = ['BCHM463', 'BCHM461', 'BSCI222', 'HLSC322', 'BSCI331', 'BSCI332', 'BSCI343', 'BSCI357', 'BSCI381', 'BSCI403', 'BSCI410', 'BSCI415', 'BSCI430', 'BSCI431', 'BSCI440', 'BSCI450', 'BSCI441', 'BSCI451', 'BSCI446', 'BSCI452', 'BSCI453', 'BSCI456', 'KNES370', 'KNES462'];
const BC = ['BSCI355', 'BSCI360', 'BSCI401', 'BSCI407', 'EDHD310', 'DATA110', 'DATA120', 'KNES385', 'KNES445', 'MATH206', 'MATH243', 'PHIL202', 'PHIL366', 'PSYC300', 'PSYC302', 'PSYC307', 'PSYC310', 'PSYC330', 'PSYC341', 'PSYC353', 'PSYC355', 'PSYC403', 'PSYC404', 'PSYC406', 'PSYC407', 'PSYC411', 'PSYC414', 'PSYC417', 'PSYC431', 'PSYC442'];
const RESEARCH = ['NEUR379', 'NEUR479'];
// 300-400 level lab courses on the track lists (the lab requirement needs one).
const TRACK_LABS = ['BSCI332', 'BSCI415', 'BSCI441', 'BSCI451', 'PSYC300', 'PSYC407'];

const FIRST_TWO_YEARS = [
  { label: 'Year 1 Fall', items: ['BSCI160', 'CHEM131', 'CHEM132', 'MATH135', 'ENGL101', 'PSYC100'] },
  { label: 'Year 1 Spring', items: ['BSCI170', 'BSCI180', 'CHEM231', 'CHEM232', 'MATH136', '@DSHU+SCIS'] },
  { label: 'Year 2 Fall', items: ['NEUR200', 'CHEM241', 'CHEM242', 'PSYC200', '@FSOC', '@DSHS+SCIS'] },
  { label: 'Year 2 Spring', items: ['NEUR305', 'CHEM271', 'CHEM272', 'PHYS131', '@DSHU+DVUP'] },
];
const MCP_SAMPLE = [
  ...FIRST_TWO_YEARS,
  { label: 'Year 3 Fall', items: ['PHYS132', 'NEUR306', 'BSCI331', 'BSCI332', '@DVUP|DVCC'] },
  { label: 'Year 3 Spring', items: ['NEUR405', 'BCHM463', '@FSPW', '~3', '~3'] },
  { label: 'Year 4 Fall', items: ['BSCI446', 'BSCI453', '@DSSP', '~3:upper', '~3'] },
  { label: 'Year 4 Spring', items: ['BSCI456', '~3:upper', '~3:upper', '~3', '~1'] },
];
const BC_SAMPLE = [
  ...FIRST_TWO_YEARS,
  { label: 'Year 3 Fall', items: ['PHYS132', 'NEUR306', 'BSCI331', 'BSCI332', '@DVUP|DVCC'] },
  { label: 'Year 3 Spring', items: ['NEUR405', 'PSYC310', '@FSPW', '~3', '~3'] },
  { label: 'Year 4 Fall', items: ['PSYC355', '~3:upper', '@DSSP', '~3:upper', '~3'] },
  { label: 'Year 4 Spring', items: ['PSYC403', 'PHIL366', '~3:upper', '~3', '~1'] },
];

export default {
  id: 'neuroscience',
  name: 'Neuroscience',
  degree: 'B.S.',
  college: 'CMNS',
  subjects: ['NEUR'],
  read: '2026-12-28',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Neuroscience Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Neuroscience major requirements and sample plans (department page; unreachable when read)', url: 'https://neur.umd.edu/landingtopic/major-requirements' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  options: [
    { id: 'mcp', name: 'Molecular, Cellular, and Physiological track', default: true, note: OWN_PLAN },
    { id: 'bc', name: 'Behavioral and Cognitive track', sample: BC_SAMPLE, sampleCredits: 120, note: OWN_PLAN },
  ],

  groups: [
    { id: 'neur-core', title: 'NEUR required courses', kind: 'all', items: ['NEUR200', 'NEUR305', 'NEUR306', 'NEUR405'] },
    { id: 'neur-math', title: 'Math: two semesters', kind: 'all', items: ['MATH135|MATH140', 'MATH136|MATH141'], note: 'MATH130, 135 or 140 with a C- or better is a gateway course for transfer admission.' },
    { id: 'neur-stat', title: 'Statistics', kind: 'pick', count: 1, from: ['BIOM301', 'EPIB315', 'PSYC200', 'STAT400', 'STAT464', 'DATA400'] },
    { id: 'neur-bio', title: 'Biology', kind: 'all', items: ['BSCI160', 'BSCI170', 'BSCI180|BSCI161+BSCI171'], note: 'BSCI161 and BSCI171 together can stand in for BSCI180.' },
    {
      id: 'neur-chem', title: 'Chemistry', kind: 'all', items: ['CHEM131+CHEM132', 'CHEM231+CHEM232', 'CHEM241+CHEM242|MATH243', 'CHEM271+CHEM272|MATH243'],
      note: 'MATH243 can replace one of the two 200-level chemistry pairs (or count as a Behavioral and Cognitive track course instead, not both).',
    },
    { id: 'neur-phys', title: 'Physics', kind: 'all', items: ['PHYS131|PHYS141|PHYS161', 'PHYS132|PHYS142|PHYS260+PHYS261'], note: 'PHYS260 needs PHYS261 with it for the 4 credits.' },
    { id: 'neur-psyc', title: 'Psychology', kind: 'all', items: ['PSYC100'] },
    {
      id: 'neur-track', title: 'Track courses: at least 15 credits, with a 300-400 level lab', kind: 'pick', credits: 15, from: [...MCP, ...BC, ...RESEARCH],
      note: 'From either track list, with at least 9 credits in your own track. At most 4 credits below the 300 level, and at most 3 credits of pre-approved research (NEUR379, NEUR479), which don’t count toward either track. Four NEUR479 credits in one lab can meet the lab requirement. BSCI331 and BSCI332 are taken together; credit counts for only one of BCHM461 and BCHM463. Some special-topics courses (BSCI338, 339, 438, 439, PSYC489) count when approved, so ask your advisor.',
    },
    { id: 'neur-mcp', title: 'At least 9 credits from the Molecular, Cellular, and Physiological list', kind: 'pick', credits: 9, option: 'mcp', overlap: ['neur-track'], from: MCP },
    { id: 'neur-bc', title: 'At least 9 credits from the Behavioral and Cognitive list', kind: 'pick', credits: 9, option: 'bc', overlap: ['neur-track'], from: BC, note: 'Several of these (PSYC300, 330, 353, 404, 406, 407, 414) are limited to Psychology majors on Testudo; check before you plan on one.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'combined', title: 'Track courses: at least 15 credits and one 300-400 level lab', groups: ['neur-track'], minCredits: 15, minLabs: 1, labs: TRACK_LABS },
    { type: 'note', text: 'Neuroscience is a Limited Enrollment Program. Transferring in (from another major or school) needs MATH130, 135 or 140; BSCI160 with BSCI161 and BSCI170 with BSCI171 (BSCI180 can replace either lab); CHEM131 with 132 and CHEM231 with 232, all with a C- or better, and a 2.7 GPA.' },
    { type: 'note', text: 'Advising is required every semester.' },
  ],

  sample: MCP_SAMPLE,
};
