// Public Health Science, B.S. (College Park). Copied by hand from the 2026-2027 Undergraduate Catalog and the School
// of Public Health's sample plan and checklist (updated 8/21/2026), read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/public-health/public-health-science/public-health-science-major/';
// HLTH366 needs one of these first; the checklist lists them as the first History and Social Science (DSHS) course.
const HLTH366_PREREQ = 'ANTH260|HLTH130|HLTH230|PSYC100|SOCY100|SOCY105';

export default {
  id: 'public-health-science',
  name: 'Public Health Science',
  degree: 'B.S.',
  college: 'SPHL',
  subjects: ['PHSC', 'SPHL', 'EPIB', 'HLSA', 'HLTH', 'MIEH'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Public Health Science Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'PHSC Sample Plan and Checklist (School of Public Health, PDF)', url: 'https://sph.umd.edu/sites/default/files/2026-09/PHSC%20Sample%20Plan%20%26%20Checklist.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    {
      id: 'phsc-science', title: 'Scientific foundation courses', kind: 'all', minGrade: 'C-',
      items: ['MATH120', 'BSCI170', 'BSCI180|BSCI171', 'BSCI201', 'BSCI202', 'CHEM131+CHEM132', 'CHEM231+CHEM232', 'BSCI222', 'BSCI223'],
    },
    {
      id: 'phsc-foundation', title: 'Public health science foundation courses', kind: 'all', minGrade: 'C-',
      items: ['SPHL100', 'HLTH366', 'EPIB301', 'EPIB315', 'HLSA300', 'MIEH300', 'PHSC450', 'KNES320', 'PHSC415', 'PHSC497'],
      note: `HLTH366 needs 45+ credits and one of ${HLTH366_PREREQ.replace(/\|/g, ', ')}. PHSC497 is the capstone for your final semester, after Professional Writing and PHSC450.`,
    },
    {
      id: 'phsc-options', title: 'Public Health Science option courses, 12 credits', kind: 'pick', count: 4, credits: 12, minGrade: 'C-',
      chooseFrom: 'the approved PHSC option courses (300-400 level, mostly in the School of Public Health; go.umd.edu/phsclasses)',
      note: 'Pick options that fit the career you want.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['CHEM131', 'CHEM132'], minGrade: 'C-', note: 'Benchmark 1: by the end of your second semester in the major.' },
    { by: 60, items: ['CHEM231', 'CHEM232'], minGrade: 'C-', note: 'Benchmark 2: by the end of your fourth semester in the major.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or higher in every course the major requires (74 credits).' },
    { type: 'note', text: 'One Scholarship in Practice (DSSP) course must be outside the major and not count for any PHSC requirement, options included; PHSC497 is the other.' },
    { type: 'note', text: '15 of your final 30 credits at the 300-400 level; at least 30 credits at UMD.' },
  ],

  // The school's sample plan for a student ready for MATH120 (16 + 14 + 16 + 16 + 16 + 16 + 13 + 13 = 120 credits).
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH120', 'BSCI170', 'SPHL100', 'UNIV100:1', '~3'] },
    { label: 'Year 1 Spring', items: ['CHEM131', 'CHEM132', HLTH366_PREREQ, '@DSHU', 'BSCI180|BSCI171', '~3'] },
    { label: 'Year 2 Fall', items: ['CHEM231', 'CHEM232', '@DSHS+SCIS', '@DSSP', '@FSOC', '~3'] },
    { label: 'Year 2 Spring', items: ['BSCI223', 'HLTH366', 'EPIB301', '@DSHU+DVUP|DVCC', '~3'] },
    { label: 'Year 3 Fall', items: ['BSCI201', 'EPIB315', 'MIEH300', '#phsc-options', '~3'] },
    { label: 'Year 3 Spring', items: ['BSCI202', 'PHSC450', '@FSPW', '#phsc-options', '~3'] },
    { label: 'Year 4 Fall', items: ['PHSC415', 'HLSA300', 'BSCI222', '#phsc-options'] },
    { label: 'Year 4 Spring', items: ['PHSC497', 'KNES320', '#phsc-options', '~3'] },
  ],
};
