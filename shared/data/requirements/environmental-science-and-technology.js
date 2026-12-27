// Environmental Science and Technology, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog, its addendum
// (ENST111 added to the core, effective Spring 2027, published October 28, 2026) and the department's graduation
// plans (Google Sheets, "Sample Graduation Plan" tabs), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plans predate ENST111; each puts it in Year 1 Fall in place of a Gen Ed or elective. Where a plan and the
// catalog disagree, the catalog wins, and the option's note says what changed:
//   Ecological Technology Design: the plan counts BSCI180 twice and leaves out ENST281 (2 credits); it has four
//     Depth Design slots where the catalog asks for three, so the fourth is a free elective. 120 becomes 122.
//   Ecosystem Health: the plan counts BSCI170 as 4 credits (it's 3) and leaves out ENST436, which takes an elective's
//     place. 121 stays 121.
//   Applied Ecology and Natural Resources (the plan calls it Natural Resources Management): the plan leaves out the
//     spatial-analysis course (ENST456, GEOG373 or INAG237) and one technical elective; two free electives take them.
//     It counts one Gen Ed as 4 credits; TerpLaunch counts 3. 122 stays 122.
//   Soil and Watershed Science: no plan is posted. TerpLaunch laid it out like the Natural Resources plan.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/agriculture-natural-resources/environmental-science-technology/environmental-science-technology-major/';
const ADDENDA = 'https://academiccatalog.umd.edu/undergraduate/addenda/';
const sheet = id => `https://docs.google.com/spreadsheets/d/${id}/edit?usp=sharing`;
const TECH_NOTE = 'Any combination counts; the catalog groups these by topic to help you tailor the concentration. The concentration sheet at enst.umd.edu/undergrads/advising has the full approved list.';
const PLANS = ['ecotech', 'health', 'applied'];
const Y1 = [
  { label: 'Year 1 Fall', items: ['BSCI170', 'MATH120', 'ENGL101', '@FSOC', 'ENST111'] },
  { label: 'Year 1 Spring', items: ['BSCI160+BSCI180', 'CHEM131+CHEM132', '@DSHU+SCIS', '@DSHS+DVUP'] },
];

// Ecological Technology Design plan: 16 + 15 + 14 + 14 + 17 + 15 + 15 + 16 = 122 credits.
const ECOTECH = [
  { label: 'Year 1 Fall', items: ['BSCI170', 'MATH120', 'ENGL101', '@FSOC', 'ENST111'] },
  { label: 'Year 1 Spring', items: ['BSCI160+BSCI180', 'MATH121', '@DSHU+SCIS', '@DSHS+DVUP', 'ENST281'] },
  { label: 'Year 2 Fall', items: ['CHEM131+CHEM132', 'ENST200', '@DSHU+SCIS', '@DSHS'] },
  { label: 'Year 2 Spring', items: ['ENST233', 'CHEM231+CHEM232', '@FSPW', '@DVCC'] },
  { label: 'Year 3 Fall', items: ['ENST360', 'GEOG306|BIOM301', 'PHYS121', '#enst-ecotech-tech', '@DSSP'] },
  { label: 'Year 3 Spring', items: ['@any', '#enst-ecotech-ecology', '#enst-ecotech-design', '#enst-ecotech-design', '#enst-ecotech-tech'] },
  { label: 'Year 4 Fall', items: ['ENST389', '#enst-ecotech-design', '#enst-ecotech-ecology', '~3', '#enst-ecotech-tech'] },
  { label: 'Year 4 Spring', items: ['#enst-senior', 'ENST481', '@any', '~3', '#enst-ecotech-tech'] },
];

// Ecosystem Health plan: 16 + 14 + 14 + 15 + 16 + 16 + 15 + 15 = 121 credits.
const HEALTH = [
  ...Y1,
  { label: 'Year 2 Fall', items: ['CHEM231+CHEM232', 'ENST200', '@DSHU+SCIS', 'BSCI207'] },
  { label: 'Year 2 Spring', items: ['ENST233', 'CHEM241+CHEM242', 'PHYS121', '@DSHS'] },
  { label: 'Year 3 Fall', items: ['ENST360', 'GEOG306|BIOM301', '#enst-health-tech', '@FSPW', 'ENST333'] },
  { label: 'Year 3 Spring', items: ['@DVCC', '#enst-health-tech', 'ENST334', 'BSCI222', '@DSSP'] },
  { label: 'Year 4 Fall', items: ['@any', 'ENST436', 'ENST389', '#enst-health-tech', '#enst-health-depth'] },
  { label: 'Year 4 Spring', items: ['#enst-senior', '@any', '~3', '#enst-health-tech', '#enst-health-depth'] },
];

// Applied Ecology and Natural Resources plan: 16 + 14 + 15 + 16 + 17 + 15 + 15 + 14 = 122 credits.
const APPLIED = [
  ...Y1,
  { label: 'Year 2 Fall', items: ['ENST233', 'ENST200', '@DSHU+SCIS', 'PHYS121'] },
  { label: 'Year 2 Spring', items: ['@DSHS', 'CHEM231+CHEM232', '@DVCC', 'ENST214', '~3'] },
  { label: 'Year 3 Fall', items: ['ENST360', 'BIOM301', '#enst-applied-depth', '@DSSP', 'BSCI222'] },
  { label: 'Year 3 Spring', items: ['@FSPW', '#enst-applied-depth', '#enst-applied-tech', '@any', 'ENST456|GEOG373'] },
  { label: 'Year 4 Fall', items: ['ENST389', '#enst-applied-tech', '#enst-applied-tech', '@any', '#enst-applied-tech'] },
  { label: 'Year 4 Spring', items: ['#enst-senior', '@any', '#enst-applied-depth', '#enst-applied-tech', 'ENST487:2'] },
];

// Soil and Watershed Science (TerpLaunch's layout, after the Natural Resources plan): 123 credits.
const SOIL = [
  ...Y1,
  { label: 'Year 2 Fall', items: ['ENST233', 'ENST200', '@DSHU+SCIS', 'PHYS121'] },
  { label: 'Year 2 Spring', items: ['@DSHS', 'CHEM231+CHEM232', '@FSPW', 'GEOL100+GEOL110', '~3'] },
  { label: 'Year 3 Fall', items: ['ENST360', 'BIOM301', '#enst-soil-depth', '@DSSP', 'ENST456|GEOG373'] },
  { label: 'Year 3 Spring', items: ['#enst-soil-depth', '#enst-soil-tech', '@DVCC', '#enst-soil-field', '~3'] },
  { label: 'Year 4 Fall', items: ['ENST389', '#enst-soil-depth', '#enst-soil-tech', '@any', '~3'] },
  { label: 'Year 4 Spring', items: ['#enst-senior', '#enst-soil-depth', '#enst-soil-tech', '#enst-soil-tech', '@any'] },
];

export default {
  id: 'environmental-science-and-technology',
  name: 'Environmental Science and Technology',
  degree: 'B.S.',
  college: 'AGNR',
  subjects: ['ENST'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog, with its Spring 2027 addendum',
  sources: [
    { title: 'Environmental Science and Technology Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Addenda to the 2026-2027 Undergraduate Catalog (ENST111 added to the core, effective Spring 2027)', url: ADDENDA },
    { title: 'ENST Ecological Technology Design graduation plan (department Google Sheet)', url: sheet('1dD4AoPEhVeDxGjlI4Erhha5xOBZh_XtO5Dk5e2FUeWI') },
    { title: 'ENST Ecosystem Health graduation plan (department Google Sheet)', url: sheet('1D7TltOBiqH5CHS05RCEn9GyUCNryQkx85GAZfAfZar4') },
    { title: 'ENST Natural Resources Management graduation plan (department Google Sheet)', url: sheet('1TeGI8T4jTy4msdL79VC_WKeALEmspL0UGgCXTpGkjDU') },
  ],
  totalCredits: 120,
  sampleCredits: 122,
  options: [
    { id: 'ecotech', name: 'Ecological Technology Design', default: true, note: 'The department’s plan, with ENST111 and ENST281 added (the plan predates ENST111 and leaves out ENST281). Its fourth Depth Design slot is a free elective, since the catalog asks for three.' },
    { id: 'health', name: 'Ecosystem Health', sample: HEALTH, sampleCredits: 121, note: 'The department’s plan, with ENST111 and ENST436 added in place of a Gen Ed and an elective (the plan predates ENST111 and leaves out ENST436).' },
    { id: 'applied', name: 'Applied Ecology and Natural Resources', sample: APPLIED, note: 'The department’s Natural Resources Management plan, with ENST111 added. Two of its free electives became the spatial-analysis course and a fifth technical elective, which the catalog requires.' },
    { id: 'soil', name: 'Soil and Watershed Science', sample: SOIL, sampleCredits: 123, note: 'The department posts no plan for this concentration. TerpLaunch laid it out like the Natural Resources plan, with the soil courses in Years 3 and 4.' },
  ],

  groups: [
    {
      id: 'enst-core', title: 'ENST core for every concentration', kind: 'all', minGrade: 'C-',
      items: ['ENST111', 'BSCI160', 'BSCI170', 'BSCI180|BSCI171', 'MATH120', 'CHEM131+CHEM132', 'ENST200', 'ENST233', 'CHEM231+CHEM232', 'PHYS121', 'ENST321|GEOG306|BIOM301', 'ENST360', 'ENST389'],
      note: 'ENST111 joined the core effective Spring 2027 (catalog addendum); if you started earlier, ask your advisor whether it applies to you.',
    },
    { id: 'enst-senior', title: 'Senior Integrative Experience (one course)', kind: 'pick', count: 1, credits: 3, minGrade: 'C-', from: ['ENST388', 'ENST470', 'ENST486', 'ENST472'] },

    // Ecological Technology Design
    { id: 'enst-ecotech-core', title: 'Ecological Technology Design: concentration core', kind: 'all', option: 'ecotech', minGrade: 'C-', items: ['ENST281', 'ENST481', 'MATH121'] },
    {
      id: 'enst-ecotech-ecology', title: 'Ecological Technology Design: Depth, Ecology (two courses)', kind: 'pick', count: 2, credits: 6, option: 'ecotech', minGrade: 'C-',
      from: ['ENST410', 'ENST422', 'ENST450', 'ENST453', 'GEOL453'],
    },
    {
      id: 'enst-ecotech-design', title: 'Ecological Technology Design: Depth, Design (three courses)', kind: 'pick', count: 3, credits: 9, option: 'ecotech', minGrade: 'C-',
      from: ['ENST282|ENST283', 'ENST405', 'ENST415', 'ENST456|GEOG272|GEOG373|INAG237', 'ENST485'],
    },
    {
      id: 'enst-ecotech-tech', title: 'Ecological Technology Design: technical electives (12 credits)', kind: 'pick', count: 4, credits: 12, option: 'ecotech', minGrade: 'C-',
      from: ['ENST461', 'GEOG331', 'ENST361|PLSC480', 'ENST432', 'ENST441', 'GEOL453', 'INAG250', 'PLSC425', 'ENST430', 'ENST450', 'ENST452', 'GEOL452', 'BSCI467', 'ENST373', 'ENST460', 'PLSC471'],
      note: TECH_NOTE,
    },

    // Ecosystem Health
    { id: 'enst-health-core', title: 'Ecosystem Health: concentration core', kind: 'all', option: 'health', minGrade: 'C-', items: ['BSCI207', 'ENST333', 'ENST334', 'ENST436'] },
    { id: 'enst-health-depth', title: 'Ecosystem Health: Depth (three courses)', kind: 'pick', count: 3, credits: 9, option: 'health', minGrade: 'C-', from: ['BSCI222', 'ENST403', 'ENST423', 'ENST432|BSCI223'] },
    {
      id: 'enst-health-tech', title: 'Ecosystem Health: technical electives (15 credits)', kind: 'pick', credits: 15, option: 'health', minGrade: 'C-',
      from: ['ENST403', 'ENST423', 'ENST434', 'ENST405', 'GEOG415', 'GEOL452', 'ENST422', 'ENST450', 'ENST460', 'PLSC400', 'BSCI467', 'BSCI424', 'BSCI425', 'BSCI437', 'BSCI450', 'CHEM241', 'CHEM242', 'ENST361', 'ENST410', 'GEOG331', 'GEOG431', 'PLCY301'],
      note: `${TECH_NOTE} The plan counts CHEM241 and CHEM242 (Chemistry Depth) here.`,
    },

    // Applied Ecology and Natural Resources
    { id: 'enst-applied-core', title: 'Applied Ecology and Natural Resources: concentration core', kind: 'all', option: 'applied', minGrade: 'C-', items: ['BSCI222', 'ENST214', 'ENST456|GEOG373|INAG237', 'ENST487'] },
    {
      id: 'enst-applied-depth', title: 'Applied Ecology and Natural Resources: Depth (one course in each area)', kind: 'pick', count: 3, credits: 9, option: 'applied', minGrade: 'C-',
      areas: { wildlife: ['ENST460', 'BSCI361', 'PLSC253', 'BSCI334'], wetlands: ['ENST450', 'ENST453', 'ENST430'], urban: ['ENST410', 'AREC240', 'AREC241'] },
      areaTitles: { wildlife: 'Wildlife and Habitats', wetlands: 'Wetlands and Waterways', urban: 'Urban Sustainability' },
      areaRule: { minPerArea: 1 },
      note: 'ENST450 is required for certification as a Wetland Professional in Training.',
    },
    {
      id: 'enst-applied-tech', title: 'Applied Ecology and Natural Resources: technical electives (15 credits)', kind: 'pick', count: 5, credits: 15, option: 'applied', minGrade: 'C-',
      from: ['ENST460', 'ENST461', 'ENST462', 'GEOG418', 'BSCI366', 'GVPT273', 'PLSC254', 'PLSC400', 'ENST430', 'ENST450', 'ENST452', 'ENST453', 'GEOL452', 'ENSP330', 'ENST410', 'AREC240', 'COMM382', 'GEOG331|GEOG333', 'GEOG416'],
      note: `${TECH_NOTE} ENST430, ENST450 and ENST452 are required for certification as a Wetland Professional in Training.`,
    },

    // Soil and Watershed Science
    { id: 'enst-soil-core', title: 'Soil and Watershed Science: concentration core', kind: 'all', option: 'soil', minGrade: 'C-', items: ['GEOL100+GEOL110', 'ENST456|GEOG272|GEOG373|INAG237'] },
    {
      id: 'enst-soil-depth', title: 'Soil and Watershed Science: Depth, Soil Sciences (four courses, at least 13 credits)', kind: 'pick', count: 4, credits: 13, option: 'soil', minGrade: 'C-',
      from: ['ENST411', 'ENST414', 'ENST417', 'ENST421', 'ENST422'], note: 'ENST414, ENST417, ENST421 and ENST422 are required for the soil certification exam.',
    },
    {
      id: 'enst-soil-field', title: 'Soil and Watershed Science: Depth, Field Experiences (3 credits)', kind: 'pick', credits: 3, option: 'soil', minGrade: 'C-',
      from: ['ENST301', 'ENST302', 'ENST303', 'ENST309', 'ENST430', 'ENST441', 'ENST450'], note: 'ENST301, ENST302, ENST303 and ENST309 are 1 credit each.',
    },
    {
      id: 'enst-soil-tech', title: 'Soil and Watershed Science: technical electives (12 credits)', kind: 'pick', count: 4, credits: 12, option: 'soil', minGrade: 'C-',
      from: ['AREC365', 'PLSC303', 'PLSC400', 'BSCI223', 'BSCI337', 'BSCI467', 'ENST432', 'PLSC404', 'GEOL340', 'GEOL341', 'ENST334', 'ENST423', 'ENST453', 'GEOL451', 'GEOL452', 'GEOL453'],
      note: TECH_NOTE,
    },
  ],

  benchmarks: [
    { by: 30, option: PLANS, items: ['MATH120|MATH140', 'BSCI170'], minGrade: 'C-', note: 'Benchmark 1, by the end of two semesters (TerpLaunch counts that as 30 credits).' },
    { by: 60, option: PLANS, items: ['BSCI160', 'CHEM131+CHEM132', 'ENST200', 'ENST233'], minGrade: 'C-', note: 'Benchmark 2, by the end of four semesters (60 credits).' },
    { by: 90, option: 'ecotech', items: ['CHEM231+CHEM232', 'PHYS121', 'ENST360', 'GEOG306|BIOM301|ENST321'], minGrade: 'C-', note: 'Benchmark 3, by the end of six semesters (90 credits).' },
    { by: 90, option: 'health', items: ['CHEM231+CHEM232', 'PHYS121'], minGrade: 'C-', note: 'Benchmark 3, by the end of six semesters (90 credits).' },
    { by: 90, option: 'applied', items: ['CHEM231+CHEM232', 'PHYS121', 'ENST360', 'ENST214', 'GEOG306|BIOM301|ENST321'], minGrade: 'C-', note: 'Benchmark 3, by the end of six semesters (90 credits).' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course for the major.' },
  ],

  sample: ECOTECH,
};
