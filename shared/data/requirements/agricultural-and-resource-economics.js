// Agricultural and Resource Economics, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the
// department's Agribusiness graduation plan (Google Sheet), read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The department posts a plan for the Agribusiness specialization only; the other two specializations use the same
// layout with their own courses (their option notes say so). The plan leaves Year 1 Fall's credits blank; with the
// usual credits (MATH113 or MATH115, ENGL101, two Gen Ed courses and UNIV100) it comes to 119, so a 1-credit elective
// brings it to 120. The tags on the plan's "GenEd" slots show one way to place them.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/agriculture-natural-resources/agricultural-resource-economics/agricultural-resource-economics-major/';
const SAME_LAYOUT = 'Laid out like the department’s Agribusiness plan, with this specialization’s courses.';
const FIELD_NOTE = 'All three from one field. A Student Designed Field needs a written proposal (three or more courses, 9+ credits) approved by the department’s Undergraduate Committee at least 30 credits before graduation.';

const FIELDS = {
  'adv-degree': ['ECON406', 'ECON414', 'ECON415', 'ECON422', 'ECON423', 'MATH141', 'MATH240', 'MATH241', 'STAT401', 'STAT420', 'STAT430'],
  'food-systems': ['AREC210', 'ANSC101', 'ANSC227', 'ANTH242', 'ANTH421', 'ENST441', 'GEOG431', 'GVPT206', 'NFSC100', 'PLSC112', 'PLSC125'],
  business: ['BMGT340', 'BMGT350', 'BMGT364', 'BMGT380'],
  entrepreneurship: ['ENES140', 'ENES461', 'ENES471', 'INAG103', 'INAG201', 'INAG204', 'INAG205', 'BMGT289E|ENES210|INAG102'],
  hunger: ['AREC260', 'AREC345', 'AREC365', 'AREC445', 'AASP320', 'AGNR301|PLCY301', 'ANTH407', 'HLTH325', 'SOCY340'],
  'env-data': ['AREC280', 'AREC380', 'AREC422', 'FIRE298', 'AOSC247|GEOG276', 'GEOG272', 'GEOG373', 'AOSC447'],
  'env-policy': ['AREC200', 'AGNR301|PLCY301', 'ANTH242|ANTH266', 'AOSC375', 'ENST403', 'ENST485', 'FGSM340', 'GEOG332'],
};
const FIELD_TITLES = {
  'adv-degree': 'Advanced Degree Preparation', 'food-systems': 'Agricultural, Food and Natural Resource Systems', business: 'Business Management',
  entrepreneurship: 'Agricultural Management and Entrepreneurship', hunger: 'Global Hunger, Poverty and Sustainable Development',
  'env-data': 'Environmental Data Science', 'env-policy': 'Environmental and Resource Management and Policy',
};
const SPECIALIZATIONS = {
  agribusiness: {
    name: 'Agribusiness',
    upper: ['AREC306', 'AREC380', 'AREC405', 'AREC422', 'AREC426', 'AREC427', 'AREC430', 'AREC431', 'AREC433', 'AREC435', 'AREC447', 'AREC455', 'AREC489'],
    fields: ['business', 'entrepreneurship'],
  },
  arec: {
    name: 'Agricultural and Resource Economics',
    upper: ['AREC306', 'AREC380', 'AREC405', 'AREC422', 'AREC426', 'AREC427', 'AREC430', 'AREC431', 'AREC433', 'AREC435', 'AREC445', 'AREC446', 'AREC447', 'AREC453', 'AREC454', 'AREC455', 'AREC456', 'AREC466', 'AREC481', 'AREC489'],
    fields: ['adv-degree', 'food-systems', 'hunger'],
  },
  environmental: {
    name: 'Environmental and Resource Economics',
    upper: ['AREC380', 'AREC405', 'AREC422', 'AREC431', 'AREC445', 'AREC446', 'AREC453', 'AREC454', 'AREC455', 'AREC456', 'AREC466', 'AREC481'],
    fields: ['adv-degree', 'env-data', 'env-policy'],
  },
};

// The department's plan (14 + 15 + 16 + 15 + 15 + 15 + 15 + 15 = 120 credits with the added elective).
const plan = s => [
  { label: 'Year 1 Fall', items: ['MATH113|MATH115', 'ENGL101', '@FSOC', '@DSHU+SCIS', 'UNIV100', '~1'] },
  { label: 'Year 1 Spring', items: ['ECON200|AREC240|AREC250', 'MATH120|MATH140', '@DSNS+SCIS', '@DSHU+DVUP|DVCC', '~3'] },
  { label: 'Year 2 Fall', items: ['ECON201', 'STAT100|MATH107', '@DSNL:4', '@DSSP', '@DVUP'] },
  { label: 'Year 2 Spring', items: ['AREC326', 'BMGT230|ECON230', `#arec-field-${s}`, '@FSPW', '~3'] },
  { label: 'Year 3 Fall', items: ['@DSSP', '~3', '@any', `#arec-upper-${s}`, '~3'] },
  { label: 'Year 3 Spring', items: [`#arec-upper-${s}`, `#arec-upper-${s}`, '~3', '~3', '~3'] },
  { label: 'Year 4 Fall', items: [`#arec-upper-${s}`, `#arec-upper-${s}`, `#arec-field-${s}`, '~3', '~3'] },
  { label: 'Year 4 Spring', items: [`#arec-field-${s}`, '~3', '~3', '~3', '~3'] },
];

export default {
  id: 'agricultural-and-resource-economics',
  name: 'Agricultural and Resource Economics',
  degree: 'B.S.',
  college: 'AGNR',
  subjects: ['AREC'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Agricultural and Resource Economics Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'AREC Agribusiness sample four-year plan (department Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1N2jPFwHmRHuy_VVmyOj1NMS0rHsbJ7glhd4xLp332r8/edit?usp=sharing' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['ANTH421', 'AREC431', 'AREC446', 'AREC489'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: Object.entries(SPECIALIZATIONS).map(([id, s], i) => ({
    id, name: s.name, ...(i ? { sample: plan(id), note: SAME_LAYOUT } : { default: true }),
  })),

  groups: [
    {
      id: 'arec-core', title: 'Foundational courses', kind: 'all', minGrade: 'C-',
      items: ['ECON200|AREC240|AREC250', 'ECON201', 'AREC326', 'MATH120|MATH140', 'BMGT230+STAT100|ECON230+STAT100|BMGT230+MATH107|ECON230+MATH107|STAT400'],
      note: 'For statistics: BMGT230 or ECON230, plus STAT100 or MATH107 (or STAT400 alone). A 2.0 average across these courses.',
    },
    ...Object.entries(SPECIALIZATIONS).flatMap(([id, s]) => [
      {
        id: `arec-upper-${id}`, title: `${s.name}: five upper-level AREC courses (15 credits)`, kind: 'pick', count: 5, credits: 15, option: id, minGrade: 'C-',
        from: s.upper, note: 'Other upper-level AREC courses can count with your advisor’s permission.',
      },
      {
        id: `arec-field-${id}`, title: `${s.name}: three courses in one field (9 credits)`, kind: 'pick', count: 3, credits: 9, option: id, minGrade: 'C-',
        areas: Object.fromEntries(s.fields.map(f => [f, FIELDS[f]])), areaTitles: Object.fromEntries(s.fields.map(f => [f, FIELD_TITLES[f]])),
        note: `${FIELD_NOTE} A course can’t count both here and toward the five upper-level AREC courses. Advisors can approve substitutions.`,
      },
    ]),
  ],

  benchmarks: [
    { by: 30, items: ['MATH120|MATH140'], minGrade: 'C-', note: 'Benchmark 1, by the end of two semesters (TerpLaunch counts that as 30 credits).' },
    { by: 60, items: ['BMGT230|ECON230|STAT400', 'STAT100|MATH107|STAT400', 'AREC326'], minGrade: 'C-', note: 'Benchmark 2, by the end of four semesters (60 credits).' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course for the major, including prerequisites and Gen Ed courses that count for it.' },
  ],

  sample: plan('agribusiness'),
};
