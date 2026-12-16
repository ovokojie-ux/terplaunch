// English Language and Literature, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the
// College of Arts and Humanities pages) and the college's sample four-year plan, read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog names the historical periods, tracks and co-requirements but not which courses fit each one (the
// department keeps those lists), so those slots stay open.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/english-language-literature/english-major/';
const ARHU = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/';
// Writing courses that don't count toward the 36 major credits.
const NOT_MAJOR = ['ENGL101', 'ENGL391', 'ENGL392', 'ENGL393', 'ENGL394', 'ENGL395', 'ENGL398*'];

export default {
  id: 'english',
  name: 'English Language and Literature',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['ENGL'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'English Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'College of Arts and Humanities requirements, 2026-2027 Undergraduate Catalog', url: ARHU },
    { title: 'English sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1hCmIPjZi3fZy96AM4mF4S1grGFEbZ46A/view' },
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
    // The major (36 credits)
    {
      id: 'engl-core', title: 'This is English: Fields and Methods', kind: 'all', minGrade: 'C-', items: ['ENGL301'],
      note: 'Take it before (or with) your first 300- or 400-level English course.',
    },
    {
      id: 'engl-historical', title: 'Historical studies: four courses', kind: 'pick', count: 4, credits: 12, minGrade: 'C-',
      chooseFrom: 'the department’s historical studies courses, in at least three of the four periods: Beginning, Medieval, and Early Modern; Long Eighteenth Century; Long Nineteenth Century; Modern and Contemporary (english.umd.edu)',
    },
    {
      id: 'engl-track', title: 'Track: four courses', kind: 'pick', count: 4, credits: 12, minGrade: 'C-',
      chooseFrom: 'the courses for your track (english.umd.edu): Literary and Cultural Studies; Language, Writing, and Rhetoric; Media Studies; or Creative Writing. Track courses are at the 200-400 level',
      note: 'Each track names topics to cover (for example, Creative Writing: a 200-level workshop, a 300-level workshop and a form and theory course). Track credits can’t also count for the Rhetoric or Professional Writing minors.',
    },
    {
      id: 'engl-electives', title: 'English electives, 9 credits', kind: 'pick', count: 3, credits: 9, minGrade: 'C-',
      from: ['ENGL1xx', 'ENGL2xx', 'ENGL3xx', 'ENGL4xx'], exclude: NOT_MAJOR,
      note: 'Any English course, or an approved course outside the department. Up to 6 credits of ENGL388 internships (two different letters, like 388W and 388V) and up to 3 credits of ENGL429.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: '36 English credits, not counting ENGL101 or the professional writing courses (ENGL391-395, 398). No more than two 100- or 200-level courses, and at least 12 credits at the 400 level.' },
    { type: 'note', text: 'Along the way, take one Differences and Diasporas course, one Methods course (200-400 level) and one Advanced Writing course (300-400 level), each a different course. These add no credits.' },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
    { type: 'note', text: 'College of Arts and Humanities: at least 39 of your 120 credits at the 300-400 level. If you’re short, make some free electives upper-level.' },
  ],

  // The college's plan. It prints no credits; with 3 per course and 4 for the lab science, it adds up to 121.
  // Starred Gen Eds may double up; the SCIS and DVUP tags show one way to fit them.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', '#arhu-158', '~3'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS', '#engl-historical', '~3'] },
    { label: 'Year 2 Fall', items: ['~3', '@DSHU+DVUP', '@DSNL:4', '#engl-historical', '#arhu-global'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '@DSSP', 'ENGL301', '#engl-historical', '#arhu-global'] },
    { label: 'Year 3 Fall', items: ['~3', '~3', '#engl-track', '#engl-electives', '~3'] },
    { label: 'Year 3 Spring', items: ['@DSHS+DVUP|DVCC', '#engl-historical', '#engl-track', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', '#engl-track', '#engl-electives', '~3'] },
    { label: 'Year 4 Spring', items: ['#engl-track', '#engl-electives', '~3', '~3', '~3'] },
  ],
};
