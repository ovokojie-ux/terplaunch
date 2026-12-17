// Aerospace Engineering, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog (for students starting Fall 2025
// or later) and the Clark School's graduation plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// Gen Ed: ENES100 counts as Scholarship in Practice and ENES200 as Humanities and Big Question; the tags on the plan's
// Gen Ed slots show one way to place the rest.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/aerospace-engineering/aerospace-engineering-major/';

// Courses in the 2026-2027 catalog that Testudo and PlanetTerp don't list yet (the new curriculum). Each is its own
// one-course requirement so the plan can point at it without naming a code we can't check.
const NEW = ['ENAE310', 'ENAE325', 'ENAE364', 'ENAE410', 'ENAE480', 'ENAE491', 'ENAE492', 'ENAE493', 'ENAE494'];
const n = c => (NEW.includes(c.split(':')[0]) ? `#ae-new-${c.toLowerCase()}` : c);

const TRACK = {
  aeronautical: ['ENAE403', 'ENAE455', 'ENAE491', 'ENAE492'],
  astronautical: ['ENAE404', 'ENAE457', 'ENAE493', 'ENAE494'],
};

// The Clark School's plan (14 + 16 + 16 + 17 + 15 + 15 + 16 + 15 = 124 credits).
const plan = ([a, b, c, d]) => sample([a, b, c, d]).map(t => ({ ...t, items: t.items.map(n) }));
const sample = ([a, b, c, d]) => [
  { label: 'Year 1 Fall', items: ['ENAE100', 'ENES100', 'MATH140', 'CHEM135', 'ENGL101'] },
  { label: 'Year 1 Spring', items: ['ENAE202', 'ENES200', 'MATH141', 'PHYS161', '@FSOC'] },
  { label: 'Year 2 Fall', items: ['ENAE203', 'ENAE222', 'ENAE283', 'MATH241', 'PHYS260+PHYS261'] },
  { label: 'Year 2 Spring', items: ['ENAE284', 'ENES232', 'MATH243', '@DSHS+SCIS', 'PHYS270+PHYS271'] },
  { label: 'Year 3 Fall', items: ['ENAE301', 'ENAE310', 'ENAE362', 'ENAE380', '@DSHS+DVUP'] },
  { label: 'Year 3 Spring', items: ['ENAE325', 'ENAE364', 'ENAE410', 'ENAE432', '@FSPW'] },
  { label: 'Year 4 Fall', items: ['ENAE423', 'ENAE480:2', '@DSHU+DVUP|DVCC', a, b, `${c}:2`] },
  { label: 'Year 4 Spring', items: ['#ae-electives', '#ae-electives', '#ae-tech', '@DSSP', d] },
];

export default {
  id: 'aerospace-engineering',
  name: 'Aerospace Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['ENAE'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog (students starting Fall 2025 or later)',
  sources: [
    { title: 'Aerospace Engineering Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Aerospace Engineering graduation plan, Fall 2025 to present (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/aerospace_fall_2026_gradplan.pdf' },
  ],
  totalCredits: 124,
  sampleCredits: 124,
  unverified: Object.fromEntries(NEW.map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'aeronautical', name: 'Aeronautical track', default: true },
    { id: 'astronautical', name: 'Astronautical track', sample: plan(TRACK.astronautical) },
  ],

  groups: [
    {
      id: 'ae-science', title: 'Math and science', kind: 'all',
      items: ['MATH140', 'MATH141', 'MATH241', 'MATH243|MATH246+MATH240|MATH246+MATH461', 'CHEM135', 'PHYS161', 'PHYS260+PHYS261', 'PHYS270+PHYS271'],
      note: 'MATH246 with MATH240 or MATH461 can stand in for MATH243.',
    },
    { id: 'ae-eng', title: 'Engineering sciences', kind: 'all', items: ['ENES100', 'ENES200', 'ENES232', 'ENAE222|ENES102+ENES220'], note: 'ENES102 with ENES220 can stand in for ENAE222.' },
    {
      id: 'ae-core', title: 'Aerospace Engineering courses', kind: 'all',
      items: ['ENAE100', 'ENAE202', 'ENAE203', 'ENAE283', 'ENAE284', 'ENAE301', 'ENAE362', 'ENAE380', 'ENAE423', 'ENAE432'],
    },
    ...['ENAE310', 'ENAE325', 'ENAE364', 'ENAE410', 'ENAE480'].map(c => ({ id: `ae-new-${c.toLowerCase()}`, title: `${c} (required; new in the 2026-2027 catalog)`, kind: 'all', items: [c] })),
    ...Object.entries(TRACK).flatMap(([t, list]) => [
      { id: `ae-${t}`, title: `${t[0].toUpperCase()}${t.slice(1)} track`, kind: 'all', option: t, items: list.filter(c => !NEW.includes(c)) },
      ...list.filter(c => NEW.includes(c)).map(c => ({ id: `ae-new-${c.toLowerCase()}`, title: `${c} (${t} track; new in the 2026-2027 catalog)`, kind: 'all', option: t, items: [c] })),
    ]),
    {
      id: 'ae-electives', title: 'Two ENAE electives', kind: 'pick', count: 2, from: ['ENAE4xx', 'ENAE398H'],
      exclude: ['ENAE410', 'ENAE423', 'ENAE432', 'ENAE480'],
      note: 'Any 400-level ENAE course your track doesn’t require, or ENAE398H. Recent ones: ENAE415, ENAE425, ENAE471, ENAE488 topics, ENAE499 (repeatable to 6 credits).',
    },
    {
      id: 'ae-tech', title: 'Technical elective', kind: 'pick', count: 1,
      chooseFrom: 'a 300-400 level course in engineering, math or the physical sciences that the Undergraduate Program Director approves',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 124 },
    { type: 'note', text: 'The Clark School sets minimum grades in key prerequisite courses (academiccatalog.umd.edu, College of Engineering) and reviews academic benchmarks (4yearplans.umd.edu).' },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules.' },
  ],

  sample: plan(TRACK.aeronautical),
};
