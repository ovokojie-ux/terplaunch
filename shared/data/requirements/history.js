// History, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's sample four-year plan, read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
//
// Testudo lists HIST208 and HIST408 only as lettered topics (HIST208R, HIST408C...), so they're patterns here.
// The catalog's 39 credits are 12 introductory (HIST208 and three more 100-200 level courses), 24 of electives and the
// capstone; with 21 credits at the 300-400 level, the electives split into 6 any-level and 18 upper-level credits,
// the same way the college's plan lays them out.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/history/history-major/';
const ARHU = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/';

export default {
  id: 'history',
  name: 'History',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['HIST'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'History Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'College of Arts and Humanities requirements, 2026-2027 Undergraduate Catalog', url: ARHU },
    { title: 'History sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1ZjfdW75RKk-Hm41Hm4ylcpcjg908TFYP/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,

  groups: [
    // College of Arts and Humanities
    {
      id: 'arhu-158', title: 'ARHU158, Explorations in the Arts and Humanities', kind: 'pick', count: 1, from: ['ARHU158*'],
      note: 'All ARHU first-year students take it in their first semester (not students in a two-year living-learning program).',
    },
    {
      id: 'arhu-global', title: 'Global Engagement requirement', kind: 'pick', count: 2,
      chooseFrom: `the college’s approved world-language course sequences, an approved study abroad program, or an individual Global Engagement plan (${ARHU})`,
      note: 'You may already meet it with a Maryland Seal of Biliteracy or by showing proficiency in another language. The plan shows two courses; a language sequence may need more or fewer.',
    },
    // The major (39 credits)
    { id: 'hist-research', title: 'HIST208, Historical Research and Methods Seminar', kind: 'pick', count: 1, minGrade: 'C-', from: ['HIST208*'] },
    { id: 'hist-intro', title: 'Three introductory HIST courses (100-200 level)', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', from: ['HIST1xx', 'HIST2xx'], exclude: ['HIST208*'] },
    { id: 'hist-electives', title: 'HIST electives (any level), 6 credits', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', from: ['HIST1xx', 'HIST2xx', 'HIST3xx', 'HIST4xx'], exclude: ['HIST208*', 'HIST408*'] },
    { id: 'hist-upper', title: 'Upper-level HIST electives, 18 credits', kind: 'pick', count: 6, credits: 18, minGrade: 'C-', from: ['HIST3xx', 'HIST4xx'], exclude: ['HIST408*'] },
    {
      id: 'hist-capstone', title: 'Capstone: HIST408 Senior Seminar (or HIST396 Honors Colloquium II)', kind: 'pick', count: 1, minGrade: 'C-', from: ['HIST408*', 'HIST396'],
      note: 'Take it in your senior year, after HIST208.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    // A note, not a check: the college's own plan reaches 39 only if two of its any-level electives are upper-level.
    { type: 'note', text: 'College of Arts and Humanities: at least 39 of your 120 credits at the 300-400 level. If you’re short, make some free electives upper-level.' },
    { type: 'note', text: 'Courses in at least three regions: Africa and the African Diaspora; Latin America and the Caribbean; Middle East; Asia; Europe (with Britain and Russia); transregional.' },
    { type: 'note', text: 'At least one course on the period before 1750 and one after 1750.' },
    { type: 'note', text: 'No more than 6 credits from AP or IB. You can petition to count up to two courses from other departments (not for the capstone).' },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The college's plan. It prints no credits; with 3 per course and 4 for the lab science, it adds up to 121. The plan
  // counts on the first two introductory courses for History and Social Sciences (HS), and the capstone for the second
  // Scholarship in Practice. Starred Gen Eds may double up; the SCIS and DVUP tags show one way to fit them.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHU+SCIS', '#arhu-158', '#hist-intro@DSHS'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+DVUP', '~3', '#hist-intro@DSHS'] },
    { label: 'Year 2 Fall', items: ['~3', '#arhu-global', '@DSSP+SCIS', '~3', '#hist-intro@DVUP'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '#arhu-global', '~3', '#hist-research', '#hist-electives'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', '~3', '~3:upper', '#hist-electives', '#hist-upper'] },
    { label: 'Year 3 Spring', items: ['~3', '~3:upper', '#hist-upper', '#hist-upper', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '~3:upper', '~3', '#hist-upper', '#hist-upper'] },
    { label: 'Year 4 Spring', items: ['~3:upper', '#hist-capstone', '#hist-upper', '~3', '~3'] },
  ],
};
