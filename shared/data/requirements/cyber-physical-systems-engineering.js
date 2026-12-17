// Cyber-Physical Systems Engineering, B.S. (taught at the Universities at Shady Grove). Copied by hand from the
// 2026-2027 Undergraduate Catalog and the Clark School's graduation plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The department's plan covers only Years 3 and 4 (taken at Shady Grove) and leaves Years 1 and 2 blank. Years 1 and
// 2 here are TerpLaunch's layout of the catalog's "First & Second Year" list, with Gen Ed and electives to reach 120
// credits; each option's note says so. The catalog doesn't print a credit total, so 120 (the university minimum) is
// used. ENES100 counts as Scholarship in Practice.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/electrical-and-computer/cyber-physical-systems-engineering-major/';
const ALL_ELECTIVES = ['ENEB352', 'ENEB443', 'ENEB451', 'ENEB452', 'ENEB453', 'ENEB455', 'ENEB456', 'ENEB457'];
const TRACKS = {
  hardware: { name: 'Hardware track', required: 'ENEB455' },
  computational: { name: 'Computational track', required: 'ENEB456' },
  security: { name: 'Security track', required: 'ENEB451' },
};
const LAYOUT = 'Years 1 and 2 are TerpLaunch’s layout of the catalog’s first- and second-year courses (the department’s plan starts in Year 3, at Shady Grove).';

// Years 1-2: 15 + 16 + 13 + 14 = 58 credits. Years 3-4, the department's plan: 17 + 15 + 15 + 15 = 62. In all, 120.
const plan = last => [
  { label: 'Year 1 Fall', items: ['MATH140', 'ENGL101', 'CHEM135', 'ENEE140|CMSC131|CMSC106', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['MATH141', 'PHYS161', 'ENES100', '@DSHS+SCIS', '@DSHU+DVUP|DVCC'] },
  { label: 'Year 2 Fall', items: ['MATH246|MATH241|MATH240', 'PHYS260+PHYS261', '@DSHS+DVUP', '~3'] },
  { label: 'Year 2 Spring', items: ['@DSHU+SCIS', '@DSSP', '~3', '~3', '~2'] },
  { label: 'Year 3 Fall', items: ['ENEB302', 'ENEB340', 'ENEB341', 'ENEB344', 'ENEB354'] },
  { label: 'Year 3 Spring', items: ['ENEB304', 'ENEB352', 'ENEB353', 'ENEB355', 'ENEB345'] },
  { label: 'Year 4 Fall', items: ['ENEB408A', 'ENEB454', 'ENEB444', 'ENEB346', '@FSPW'] },
  { label: 'Year 4 Spring', items: ['ENEB408B', ...last] },
];

export default {
  id: 'cyber-physical-systems-engineering',
  name: 'Cyber-Physical Systems Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['ENEB'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Cyber-Physical Systems Engineering Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Cyber-Physical Systems Engineering graduation plan, Years 3 and 4 (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/cyber-physical_fall_2026_gradplan_0.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  options: [
    ...Object.entries(TRACKS).map(([id, t], i) => ({
      id, name: t.name, ...(i ? {} : { default: true }), note: LAYOUT,
      ...(i ? { sample: plan([t.required, '#cpse-electives', '#cpse-electives', '#cpse-electives']) } : {}),
    })),
    { id: 'general', name: 'General track', note: `Courses from each of the three tracks; there’s no set list, so plan it with an advisor. ${LAYOUT}`, sample: plan(['#cpse-general', '#cpse-general', '#cpse-general', '#cpse-general']) },
  ],

  groups: [
    {
      id: 'cpse-lower', title: 'Before the major: math, science and engineering', kind: 'all',
      items: ['MATH140', 'MATH141', 'ENGL101', 'CHEM135', 'PHYS161', 'PHYS260+PHYS261', 'ENES100', 'ENEE140|CMSC131|CMSC106', 'MATH246|MATH241|MATH240'],
      note: 'Finish the Engineering gateway courses and most Gen Ed before entering the major. For programming, ENEE140, CMSC131, CMSC106 or another intro course in C, C++, Java or Python (the ECE department evaluates it).',
    },
    {
      id: 'cpse-core', title: 'Cyber-Physical Systems Engineering courses', kind: 'all',
      items: ['ENEB302', 'ENEB304', 'ENEB340', 'ENEB341', 'ENEB344', 'ENEB345', 'ENEB346', 'ENEB353', 'ENEB354', 'ENEB355', 'ENEB408A', 'ENEB408B', 'ENEB444', 'ENEB454'],
    },
    ...Object.entries(TRACKS).map(([id, t]) => ({ id: `cpse-${id}`, title: `${t.name}: required course`, kind: 'all', option: id, items: [t.required] })),
    {
      id: 'cpse-electives', title: 'Four track electives (12 credits)', kind: 'pick', count: 4, credits: 12, option: Object.keys(TRACKS),
      from: ALL_ELECTIVES, note: 'Any four on this list other than your track’s required course.',
    },
    {
      id: 'cpse-general', title: 'General track: five courses from the three tracks (15 credits)', kind: 'pick', count: 5, credits: 15, option: 'general',
      from: ALL_ELECTIVES, note: 'Ask an advisor how to spread them across the tracks.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Years 3 and 4 are taught at the Universities at Shady Grove in Rockville. Engineering is a Limited Enrollment Program; see lep.umd.edu for the gateway rules.' },
  ],

  sample: plan(['ENEB455', '#cpse-electives', '#cpse-electives', '#cpse-electives']),
};
