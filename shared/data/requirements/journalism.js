// Journalism, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the Philip Merrill College of
// Journalism's sample four-year plan, read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
//
// The optional Broadcast, Investigative Reporting and Sports specializations fit inside these requirements, so they
// aren't separate options here. The college's capstone list and approved programming courses aren't printed in the
// catalog, so those slots stay open.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/journalism/journalism-major/';
const SOCIETY = ['JOUR41x', 'JOUR42x', 'JOUR43x', 'JOUR44x', 'JOUR45x', 'JOUR46x']; // JOUR410-469
const SKILLS = ['JOUR32x', 'JOUR33x', 'JOUR34x', 'JOUR35x', 'JOUR36x', 'JOUR37x', 'JOUR38x']; // JOUR321-389

export default {
  id: 'journalism',
  name: 'Journalism',
  degree: 'B.A.',
  college: 'JOUR',
  subjects: ['JOUR'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Journalism Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Journalism Four Year Plan (Philip Merrill College of Journalism, PDF)', url: 'https://www.4yearplans.umd.edu/documents/JournalismFourYearPlanDoc.pdf' },
  ],
  totalCredits: 122,
  sampleCredits: 122,
  unverified: { COMM100: 'Listed by the catalog as a public speaking option; no such course in Testudo or PlanetTerp.' },

  // Checked in order: the journalism courses first, so the any-subject upper-level group doesn't take them,
  // and statistics before the JOUR course of choice, so JOUR405 counts as statistics.
  groups: [
    // Journalism
    {
      id: 'jour-core', title: 'Required journalism courses', kind: 'all', minGrade: 'C-',
      items: ['JOUR152', 'JOUR200', 'JOUR201', 'JOUR320', 'JOUR352', 'JOUR396', 'JOUR402'],
      note: 'JOUR152 is 1 credit and JOUR396 (internship) is 2. C- or higher in JOUR152, 200, 201, 320, 352 and 402.',
    },
    {
      id: 'jour-stat', title: 'Abstract thinking: one statistics course', kind: 'pick', count: 1,
      from: ['BIOM301', 'BMGT230', 'CCJS200', 'ECON230', 'ECON321', 'GEOG306', 'GVPT422', 'INST314', 'JOUR405', 'PSYC200', 'QMMS251', 'SOCY201', 'STAT400'],
      note: 'STAT400 or a more advanced statistics course.',
    },
    { id: 'jour-society', title: 'Journalism and Society: one JOUR course numbered 410-469', kind: 'pick', count: 1, from: SOCIETY },
    { id: 'jour-research', title: 'Media Research: one JOUR course numbered 470-479', kind: 'pick', count: 1, from: ['JOUR47x'] },
    { id: 'jour-visual', title: 'Visual menu: JOUR347 or JOUR370', kind: 'pick', count: 1, minGrade: 'C-', from: ['JOUR347', 'JOUR370'] },
    { id: 'jour-explore', title: 'Exploration menu', kind: 'pick', count: 1, minGrade: 'C-', from: ['JOUR202', 'JOUR347', 'JOUR360', 'JOUR370', 'JOUR371'] },
    {
      id: 'jour-capstone', title: 'Journalism capstone experience', kind: 'pick', count: 1, minGrade: 'C-',
      chooseFrom: 'the college’s approved capstone courses (3 to 9 credits; see your Merrill advisor)',
    },
    { id: 'jour-skills', title: 'Two upper-level skills courses (JOUR321-389)', kind: 'pick', count: 2, credits: 6, from: SKILLS, exclude: ['JOUR320'] },
    {
      id: 'jour-choice', title: 'One more upper-level JOUR course of your choice', kind: 'pick', count: 1, from: ['JOUR3xx', 'JOUR4xx'],
      note: 'Courses of choice are 9 to 15 upper-level JOUR credits in all, at least 6 of them skills courses (JOUR321-389).',
    },
    // Outside the college
    {
      id: 'jour-outside', title: 'Required courses outside journalism', kind: 'all',
      items: ['COMM100|COMM107|COMM200|COMM230', 'HIST200|HIST201', 'ANTH260|PSYC100|PSYC221|SOCY100|SOCY105', 'ECON200|ECON201', 'GVPT170'],
      note: 'Public speaking: COMM107, COMM200 or COMM230. Behavioral or social science: ANTH260, PSYC100, PSYC221, SOCY100 or SOCY105.',
    },
    {
      id: 'jour-abstract', title: 'Abstract thinking: 6 more credits of language, math or programming', kind: 'pick', count: 2, credits: 6,
      chooseFrom: 'a foreign language (up to two courses, at least one at the intermediate level), any MATH course numbered 107 or higher, or a programming course on the college’s approved list (merrill.umd.edu)',
      note: 'If you combine options, at least one language course must be at the intermediate level. High school language doesn’t count.',
    },
    {
      id: 'jour-supporting', title: 'Supporting area: four upper-level courses in one field', kind: 'pick', count: 4, credits: 12,
      chooseFrom: 'four courses numbered 300 or higher in one supporting field you choose (not Communication)',
    },
    {
      id: 'jour-upper', title: 'Four more upper-level courses', kind: 'pick', count: 4, credits: 12,
      from: ['****3xx', '****4xx'], excludeDept: ['COMM'],
      note: 'Numbered 300 or higher, not in Communication.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 122 },
    { type: 'note', text: 'At least 57 credits at the 300-400 level.' },
    { type: 'note', text: '42 to 48 credits in journalism (JOUR). Of your other credits, at least 65 must be in liberal-arts courses.' },
    { type: 'note', text: 'Before JOUR201: C- or higher in JOUR181 or 80+ on the grammar test, in ENGL101 (or another Academic Writing course) and in JOUR200.' },
    { type: 'note', text: 'C- or higher in JOUR152, 200, 201, 202, 320, 347, 352, 360, 361, 370, 371, 402 and your capstone, before you take a course that needs them.' },
  ],

  // The college's plan (16 + 16 + 15 + 16 + 14 + 15 + 15 + 15 = 122 credits). Starred Gen Eds may double up; the DVUP
  // tags show one way to fit the Diversity courses, which the plan doesn't list on their own.
  sample: [
    { label: 'Year 1 Fall', items: ['JOUR181:1', 'JOUR200', 'ENGL101', '@FSMA', 'COMM107|COMM200', '#jour-abstract'] },
    { label: 'Year 1 Spring', items: ['JOUR152:1', 'JOUR201', '#jour-visual', 'GVPT170', 'ANTH260|PSYC100|SOCY100|SOCY105', '#jour-abstract'] },
    { label: 'Year 2 Fall', items: ['JOUR320', 'JOUR402', '@DSNS', '@DSHU+DVUP', '@SCIS'] },
    { label: 'Year 2 Spring', items: ['#jour-explore', 'JOUR352', '@DSNL:4', 'HIST200|HIST201', '@SCIS'] },
    { label: 'Year 3 Fall', items: ['#jour-skills', 'JOUR396:2', 'ECON200|ECON201', '#jour-supporting', '#jour-upper'] },
    { label: 'Year 3 Spring', items: ['#jour-skills', '@DSSP', '#jour-stat@FSAR', '#jour-supporting', '#jour-upper'] },
    { label: 'Year 4 Fall', items: ['#jour-society', '#jour-research', '@FSPW', '#jour-supporting', '#jour-upper'] },
    { label: 'Year 4 Spring', items: ['#jour-choice', '#jour-capstone', '@DSSP+DVUP|DVCC', '#jour-supporting', '#jour-upper'] },
  ],
};
