// Early Childhood and Early Childhood Special Education, B.S. Copied by hand from the 2026-2027 Undergraduate
// Catalog and the College of Education's four-year plan (PDF, January 2024), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plan also schedules HESP202 and EDSP211, which the catalog doesn't list; TerpLaunch keeps them in the sample
// as the college laid it out, but doesn't check them. The professional blocks run in order: Block I starts only in
// the fall, and Block II only in the spring.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/human-development-quantitative-methodology/early-childhood-special-education-major/';
const PLAN = 'https://education.umd.edu/sites/default/files/uploads/inline-files/Early%20Childhood%20Early%20Childhood%20Special%20Education%204%20Year%20Major%20Bench%20_%202401_0.pdf';

const sample = track => [
  { label: 'Year 1 Fall', items: ['ENGL101', 'MATH107', '@DSNL:4', 'PSYC100', 'UNIV100'] },
  { label: 'Year 1 Spring', items: ['MATH212', 'TLPL250|TLPL360', '@DSNL:4', 'SOCY100|SOCY105', '@FSOC'] },
  { label: 'Year 2 Fall', items: ['MATH213', 'EDHD220', 'EDHD210', 'HIST200', '@SCIS'] },
  { label: 'Year 2 Spring', items: ['THET120|ARTT100|ARTT110', 'EDSP211', '@DVUP|DVCC', 'STAT100', '@DSSP+SCIS'] },
  { label: 'Year 3 Fall', items: ['HESP202', 'EDHD314', 'EDSP420|EDHD434', 'EDHD425', '@FSPW'] },
  { label: 'Year 3 Spring', items: ['EDSP315', 'EDHD431', 'EDSP423', ...track] },
  { label: 'Year 4 Fall', items: ['EDSP321', 'EDHD322', 'EDHD323', 'EDSP417', 'EDHD441', 'EDHD442', 'EDHD443', 'EDHD444'] },
  { label: 'Year 4 Spring', items: ['EDHD432', 'EDHD437'] },
];

export default {
  id: 'early-childhood-and-early-childhood-special-education',
  name: 'Early Childhood and Early Childhood Special Education',
  degree: 'B.S.',
  college: 'EDUC',
  subjects: ['EDHD', 'EDSP'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Early Childhood and Early Childhood Special Education Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Early Childhood/Early Childhood Special Education four-year plan (PDF)', url: PLAN },
  ],
  totalCredits: 120,
  unverified: Object.fromEntries(['TLPL331'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  // The college's plan: 121 credits.
  sampleCredits: 121,
  options: [
    { id: 'track1', name: 'Track I (birth to 5 years)', default: true, note: 'The college’s plan, with the Track I courses in Year 3 Spring.' },
    { id: 'track2', name: 'Track II (PreK to grade 3)', sample: sample(['EDHD415', 'EDHD424']), note: 'The college’s plan, with the Track II courses in Year 3 Spring.' },
  ],

  groups: [
    { id: 'ec-college', title: 'College requirements (also count for Gen Ed)', kind: 'all', minGrade: 'C-', items: ['PSYC100', 'HIST200', 'TLPL250|TLPL360'] },
    {
      id: 'ec-socsci', title: 'One social science course (ANTH, ECON, GEOG, GVPT, HIST or SOCY)', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['ANTHxxx', 'ECONxxx', 'GEOGxxx', 'GVPTxxx', 'HISTxxx', 'SOCYxxx'], exclude: ['HIST200'], note: 'The plan takes SOCY100 or SOCY105.',
    },
    { id: 'ec-prepro', title: 'Other pre-professional requirements', kind: 'all', minGrade: 'C-', items: ['MATH212', 'MATH213', 'EDHD210', 'EDHD220'] },
    {
      id: 'ec-art', title: 'One creative art course (2-3 credits)', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['THET120', 'MUED155', 'TLPL202', 'TLPL331', 'ARTT100|ARTT110', 'ARTH221'],
    },
    {
      id: 'ec-block1', title: 'Professional Block I (fall, junior year)', kind: 'all', minGrade: 'C-',
      items: ['EDHD434|EDSP420', 'EDHD425', 'EDHD314'], note: 'Block I starts only in the fall and comes before Block II (spring only); Block III is the fall of the yearlong internship.',
    },
    { id: 'ec-block2', title: 'Professional Block II (spring, junior year)', kind: 'all', minGrade: 'C-', items: ['EDHD431', 'EDSP423', 'EDSP315'] },
    { id: 'ec-track1', title: 'Track I (birth to 5 years)', kind: 'all', option: 'track1', minGrade: 'C-', items: ['EDSP430', 'EDSP433'] },
    { id: 'ec-track2', title: 'Track II (PreK to grade 3)', kind: 'all', option: 'track2', minGrade: 'C-', items: ['EDHD415', 'EDHD424'] },
    {
      id: 'ec-senior', title: 'Senior year: methods and internship', kind: 'all', minGrade: 'C-',
      items: ['EDSP321', 'EDHD322', 'EDHD323', 'EDSP417', 'EDHD441', 'EDHD442', 'EDHD443', 'EDHD444', 'EDHD437', 'EDHD432'],
      note: 'The methods courses in the fall; the 12-credit internship (EDHD432) and EDHD437 in the spring.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'A biological science with lab and a physical science with lab (ASTR, CHEM, GEOL or PHYS), 4 credits each, are college requirements that also count for Gen Ed.' },
    { type: 'note', text: 'C- or better in every pre-professional and professional course, all finished before the yearlong internship, and a 2.75 GPA after admission to the program.' },
    { type: 'note', text: 'Satisfactory evaluations on the College of Education Foundational Competencies/Technical Standards, and Maryland qualifying scores on a basic skills test (for admission) and Praxis II (for the final internship semester and graduation). Five semesters of field placement, including the yearlong internship in a Professional Development School.' },
  ],

  sample: sample(['EDSP430', 'EDSP433']),
};
