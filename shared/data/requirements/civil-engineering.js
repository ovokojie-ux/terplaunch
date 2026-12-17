// Civil and Environmental Engineering, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog's semester-by-semester template is the newer curriculum (ENCE202, ENCE203, ENCE303 ...); the Clark
// School's posted track plans (2023) still use the older course numbers, so the sample here is the catalog's template.
// Gen Ed: ENES100 counts as Scholarship in Practice and ENES200 as Humanities and Big Question; the tags on the
// template's Gen Ed slots show one way to place the rest.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/civil-environmental-engineering/civil-environmental-engineering-major/';
// Courses in the 2026-2027 catalog that Testudo and PlanetTerp don't list yet. Each is its own one-course requirement
// so the plan can point at it without naming a code we can't check.
const NEW = ['ENCE336', 'ENCE342', 'ENCE383', 'ENCE464', 'ENCE483'];
const CAPPED = ['ENCE325', 'ENCE420', 'ENCE421', 'ENCE423', 'ENCE424', 'ENCE426'];

export default {
  id: 'civil-engineering',
  name: 'Civil and Environmental Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['ENCE'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Civil and Environmental Engineering Major, 2026-2027 Undergraduate Catalog (with its four-year template)', url: CATALOG },
  ],
  totalCredits: 122,
  sampleCredits: 122,
  unverified: Object.fromEntries(NEW.map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    { id: 'ence-science', title: 'Math and science', kind: 'all', items: ['MATH140', 'MATH141', 'MATH241', 'MATH243', 'CHEM135', 'PHYS161', 'PHYS260', 'PHYS261'] },
    { id: 'ence-science-elective', title: 'Science elective', kind: 'pick', count: 1, from: ['ENCE205', 'GEOL120', 'GEOL123', 'ENSP101', 'BSCI160', 'ECON200'] },
    { id: 'ence-eng', title: 'Engineering sciences', kind: 'all', items: ['ENES100', 'ENES102', 'ENES200', 'ENES220'] },
    {
      id: 'ence-core', title: 'Civil and Environmental Engineering courses', kind: 'all',
      items: ['ENCE202', 'ENCE203', 'ENCE303', 'ENCE305', 'ENCE312', 'ENCE340', 'ENCE365', 'ENCE367', 'ENCE436', 'ENCE442', 'ENCE467'],
    },
    ...NEW.map(c => ({ id: `ence-new-${c.toLowerCase()}`, title: `${c} (required; new in the 2026-2027 catalog)`, kind: 'all', items: [c] })),
    {
      id: 'ence-tech', title: 'In-major technical electives (6 credits, ENCE)', kind: 'pick', count: 2, credits: 6, from: ['ENCE3xx', 'ENCE4xx'],
      limits: [{ from: CAPPED, max: 2 }],
      note: 'At most two of ENCE325, ENCE420, ENCE421, ENCE423, ENCE424 and ENCE426 count toward the degree.',
    },
    { id: 'ence-stem', title: 'A STEM-based elective (3 credits)', kind: 'pick', count: 1, chooseFrom: 'a STEM course in or out of the major (ask your advisor)' },
    { id: 'ence-open', title: 'An open elective (3 credits, 300 level or above)', kind: 'pick', count: 1, chooseFrom: 'any 300-400 level course the department approves ahead of time' },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 122 },
    { type: 'note', text: 'The Clark School sets minimum grades in key prerequisite courses.' },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules.' },
  ],

  // The catalog's template (16 + 16 + 14 + 16 + 16 + 16 + 14 + 14 = 122 credits). Its ENGL39X is the Professional
  // Writing course.
  sample: [
    { label: 'Year 1 Fall', items: ['ENES100', 'CHEM135', 'MATH140', '#ence-science-elective', 'ENGL101'] },
    { label: 'Year 1 Spring', items: ['PHYS161', 'MATH141', 'ENES102', 'ENES200', '@FSOC'] },
    { label: 'Year 2 Fall', items: ['PHYS260', 'PHYS261', 'MATH241', 'ENES220', 'ENCE202'] },
    { label: 'Year 2 Spring', items: ['MATH243', '@DSHS+SCIS', '@DSHU+DVUP', 'ENCE305', 'ENCE203'] },
    { label: 'Year 3 Fall', items: ['ENCE303', 'ENCE312', 'ENCE365', '#ence-new-ence336', '@FSPW'] },
    { label: 'Year 3 Spring', items: ['ENCE340', '#ence-new-ence383', 'ENCE367', 'ENCE436', '#ence-new-ence342'] },
    { label: 'Year 4 Fall', items: ['#ence-tech', '#ence-tech', '#ence-new-ence483', 'ENCE442', '#ence-new-ence464:2'] },
    { label: 'Year 4 Spring', items: ['#ence-stem', '#ence-open', 'ENCE467', '@DSHS+DVUP|DVCC', '@DSSP'] },
  ],
};
