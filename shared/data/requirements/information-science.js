// Information Science, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the College of Information's
// graduation plan (sample plan and degree checklist, updated 4/22), read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/information/information-science-major/';

export default {
  id: 'information-science',
  name: 'Information Science',
  degree: 'B.S.',
  college: 'INFO',
  subjects: ['INST'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Information Science Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Bachelor of Science in Information Science Graduation Plan (College of Information, PDF)', url: 'https://info.umd.edu/wp-content/uploads/Bachelor-of-Science-in-Information-Science-GRADUATION-PLAN-1.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    {
      id: 'inst-benchmark', title: 'Benchmark courses', kind: 'all', minGrade: 'C-',
      items: ['MATH115', 'PSYC100', 'STAT100', 'INST126'],
      note: 'Other courses can stand in for INST126; check with an advisor before registering.',
    },
    {
      id: 'inst-core', title: 'Major core', kind: 'all', minGrade: 'C-',
      items: ['INST201', 'INST311', 'INST314', 'INST326', 'INST327', 'INST335', 'INST346', 'INST352', 'INST362', 'INST490'],
    },
    {
      id: 'inst-electives', title: 'Major electives, 15 credits of upper-level INST courses', kind: 'pick', count: 5, credits: 15, minGrade: 'C-',
      from: ['INST3xx', 'INST4xx'],
      note: 'Or a cognate area instead: Data Science, Cybersecurity and Privacy, Digital Curation, or Health Information. Check Testudo for the INST electives offered each term.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['MATH115', 'PSYC100'], minGrade: 'C-', note: 'Benchmark I: by the end of your first year.' },
    { by: 60, items: ['INST126', 'INST201', 'STAT100'], minGrade: 'C-', note: 'Benchmark II: by the end of your second year.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or higher in every major requirement, and a 2.0 average overall.' },
    { type: 'note', text: '15 of your final 30 credits at the 300-400 level; 12 upper-level major credits at UMD; at least 30 credits at UMD.' },
  ],

  // The college's sample plan (15 + 15 + 16 + 15 + 15 + 15 + 14 + 15 = 120 credits; the PDF prints 15 for every
  // semester). Two Distributive Studies courses must be Big Question (SCIS) courses and the plan doesn't place the two
  // Diversity courses; the +SCIS and +DVUP tags show one way to fit them.
  sample: [
    { label: 'Year 1 Fall', items: ['MATH115', 'STAT100', 'ENGL101', '~3', '@DSHU+SCIS'] },
    { label: 'Year 1 Spring', items: ['INST126', 'PSYC100', '@DSSP+SCIS', '@FSOC', '~3'] },
    { label: 'Year 2 Fall', items: ['INST201', 'INST326', 'INST311', '@DSNL:4', '~3'] },
    { label: 'Year 2 Spring', items: ['INST327', 'INST335', '@DSHU+DVUP', '@DSHS+DVUP|DVCC', '~3'] },
    { label: 'Year 3 Fall', items: ['INST314', '#inst-electives', '@FSPW', '~3', '~3'] },
    { label: 'Year 3 Spring', items: ['INST352', '#inst-electives', '~3', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['INST346', 'INST362', '#inst-electives', '~3', '~2'] },
    { label: 'Year 4 Spring', items: ['INST490', '#inst-electives', '#inst-electives', '~3', '~3'] },
  ],
};
