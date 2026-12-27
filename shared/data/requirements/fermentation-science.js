// Fermentation Science, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the department's graduation
// plan (Google Sheet, "Sample Graduation Plan" tab), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog lists five courses by placeholder (AGST3XX twice, NFSC4XX three times). Testudo's titles match two of
// them: NFSC413 is the Fermentation Science Laboratory (3 credits in Testudo and the plan; the catalog says 4) and
// NFSC463 the Sensory Evaluation Laboratory. The plan calls the two AGST3XX courses (Viticulture and Enology, and
// Brewing and Distilling) AGST311 and AGST312; PlanetTerp has both, though neither is offered Fall 2026 or Spring
// 2027. The plan leaves out the Cheese and Fermented Dairy Products course (NFSC4XX, 3 credits), which takes the place
// of a University Elective. The catalog lists PLSC130, "Did Yeast Create Civilization?"; the plan and Testudo use
// AGST130, with the same title, so either counts.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/agriculture-natural-resources/nutrition-food-science/fermentation-science-major/';

export default {
  id: 'fermentation-science',
  name: 'Fermentation Science',
  degree: 'B.S.',
  college: 'AGNR',
  subjects: ['NFSC'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Fermentation Science Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Fermentation Science graduation plan (department Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1-uY90uVXaqS7mAS8N1xvtByn3vkd0T_ab98uSyb-3gY/edit?usp=sharing' },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    {
      id: 'ferm-req', title: 'Required courses', kind: 'all', minGrade: 'C-',
      items: [
        'BSCI170', 'BSCI180|BSCI171', 'BSCI223', 'CHEM131', 'CHEM132', 'CHEM231', 'CHEM232', 'CHEM241', 'CHEM242', 'CHEM271', 'CHEM272',
        'ENGL101', 'ENGL393', 'MATH120', 'NFSC112', 'BCHM463', 'NFSC398', 'NFSC421', 'NFSC423', 'NFSC430', 'NFSC431', 'PLSC110|PLSC112',
        'AGST130|PLSC130', 'NFSC412', 'NFSC341', 'NFSC413', 'NFSC463', 'NFSC386', 'AGST311', 'AGST312',
      ],
      note: 'NFSC386 (Experiential Learning) is 3-6 credits; the plan takes 4. AGST311 and AGST312 are the catalog’s two 4-credit AGST3XX courses.',
    },
    {
      id: 'ferm-dairy', title: 'Cheese and Fermented Dairy Products (NFSC4XX, 3 credits; required)', kind: 'pick', count: 1, credits: 3, minGrade: 'C-',
      chooseFrom: 'the NFSC course in Cheese and Fermented Dairy Products (the catalog lists it as NFSC4XX; ask your advisor for its number)',
    },
  ],

  benchmarks: [
    { by: 30, items: ['CHEM231+CHEM232', 'BSCI170'], minGrade: 'C-', note: 'Benchmark 1, by the end of two semesters (TerpLaunch counts that as 30 credits).' },
    {
      by: 60, items: ['CHEM271+CHEM272', 'BSCI223'], minGrade: 'C-',
      note: 'Benchmark 2, by the end of four semesters (60 credits). The sheet also lists a Benchmark 3, two of NFSC421, NFSC423, NFSC430 and NFSC431 plus an AGST3XX course; it says “by completion of 4 semesters” but the plan puts it in Year 3, so ask your advisor.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Suggested free electives (not required): AREC250, BMGT110, BMGT220, BMGT360, BMGT364, COMM200, INAG103, INAG204, INAG206, NFSC100, NFSC422, NFSC434, ANSC410, NFSC450, NFSC498 and AGST333.' },
    { type: 'note', text: 'C- or better in every course for the major, required and elective. BCHM463, the end of the chemistry sequence, should be done by the spring before your final year.' },
  ],

  // The department's plan: 16 + 14 + 14 + 16 + 16 + 17 + 12 + 15 = 120 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['MATH120', 'AGST130', 'CHEM131+CHEM132', 'BSCI170', 'ENGL101'] },
    { label: 'Year 1 Spring', items: ['PLSC110|PLSC112', '@FSOC', 'CHEM231+CHEM232', 'BSCI180', '@DSHU'] },
    { label: 'Year 2 Fall', items: ['NFSC112', 'CHEM241+CHEM242', 'BSCI223', '@DSHU'] },
    { label: 'Year 2 Spring', items: ['NFSC341', 'CHEM271+CHEM272', '@DSHS', '@DVUP', '~3'] },
    { label: 'Year 3 Fall', items: ['BCHM463', 'ENGL393', 'AGST311:4', '@DVCC', '@DSSP'] },
    { label: 'Year 3 Spring', items: ['AGST312:4', 'NFSC430', 'NFSC431', 'NFSC413', '~3'] },
    { label: 'Year 4 Fall', items: ['NFSC463', 'NFSC421', 'NFSC423', '#ferm-dairy'] },
    { label: 'Year 4 Spring', items: ['NFSC412', 'NFSC386:4', 'NFSC398', '~3', '~3'] },
  ],
};
