// Communication, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of Arts and
// Humanities pages) and the college's sample four-year plans for each specialization, read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog lists some courses as plain numbers that Testudo and PlanetTerp only have as lettered topics
// (COMM419A, 428D, 448C, 449A, 459A...), so those are patterns here. Several listed courses (COMM420, 421, 436,
// 454, 455...) haven't been offered lately; they stay on the lists as the catalog writes them.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/communication/communication-major/';
const ARHU = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/';
const drive = id => `https://drive.google.com/file/d/${id}/view`;

const LSC = ['COMM330', 'COMM385', 'COMM420', 'COMM421', 'COMM422', 'COMM424', 'COMM425', 'COMM428*', 'COMM436', 'COMM448*', 'COMM449*', 'COMM455', 'COMM459*', 'COMM461', 'COMM462', 'COMM469', 'COMM469*', 'COMM470', 'COMM475'];
const NOT_PR = ['studies', 'health', 'media', 'political'];

// The college's plans are the same for four specializations except the theory and elective courses. Each plan prints
// no credits; with 3 per course, COMM130 at 1 and the lab science at 4, they add up to 122.
const plan = ({ theory1, theory2, electives, lsc = '#comm-lsc' }) => [
  { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'COMM107|COMM200', '#arhu-158'] },
  { label: 'Year 1 Spring', items: ['@DSNS', '@DSHU+SCIS', 'COMM130:1', '#comm-stat', '~3', '~3'] },
  { label: 'Year 2 Fall', items: ['@DSHU+DVUP', '#arhu-global', 'COMM250', '#comm-di', '~3'] },
  { label: 'Year 2 Spring', items: ['@DSSP', '#arhu-global', theory1, 'COMM304', '~3'] },
  { label: 'Year 3 Fall', items: ['@DSNL:4', '#comm-methods', lsc, electives, '~3'] },
  { label: 'Year 3 Spring', items: ['@DSHS+DVUP|DVCC', '#comm-applied-2', theory2, '~3', '~3'] },
  { label: 'Year 4 Fall', items: ['@FSPW', '@DSSP', '#comm-applied-1', electives, '~3'] },
  { label: 'Year 4 Spring', items: [electives, electives, '~3:upper', '~3', '~3'] },
];

export default {
  id: 'communication',
  name: 'Communication',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['COMM'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Communication Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'College of Arts and Humanities requirements, 2026-2027 Undergraduate Catalog', url: ARHU },
    { title: 'Communication Studies sample four-year plan (ARHU, Google Drive)', url: drive('1I36HqnXfxSpWs3PW_3on9226EDeW8CaR') },
    { title: 'Health and Science Communication sample four-year plan (ARHU, Google Drive)', url: drive('1ETspCX6Xy8feCY6kQlAhVTYc_XhYKWmS') },
    { title: 'Media and Digital Communication sample four-year plan (ARHU, Google Drive)', url: drive('1gujq1AvfdD6crXvPwS8TVSB877MTQp54') },
    { title: 'Political Communication and Public Advocacy sample four-year plan (ARHU, Google Drive)', url: drive('1O_OqBgmiMqMASjpXXrRxG6JaR1f7gZjN') },
    { title: 'Public Relations sample four-year plan (ARHU, Google Drive)', url: drive('1p7VsEESCucKzHn92KjkI1CwjMIVUpyz3') },
  ],
  totalCredits: 120,
  sampleCredits: 122,
  options: [
    { id: 'studies', name: 'Communication Studies', default: true },
    {
      id: 'health', name: 'Health and Science Communication',
      sample: plan({ theory1: 'COMM302', theory2: 'COMM201|COMM301|COMM303', electives: '#comm-health-electives' }),
    },
    {
      id: 'media', name: 'Media and Digital Communication',
      sample: plan({ theory1: 'COMM303', theory2: 'COMM201|COMM301|COMM302', electives: '#comm-media-electives', lsc: '#comm-lsc-media' }),
    },
    {
      id: 'political', name: 'Political Communication and Public Advocacy',
      sample: plan({ theory1: 'COMM301', theory2: 'COMM201|COMM302|COMM303', electives: '#comm-political-electives' }),
    },
    {
      id: 'pr', name: 'Public Relations',
      // The college's Public Relations plan (no credits printed; 122 the same way as the others).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', 'COMM107|COMM200', '#arhu-158'] },
        { label: 'Year 1 Spring', items: ['@DSNS', '@DSHU+SCIS', '#comm-stat', 'COMM130:1', '~3', '~3'] },
        { label: 'Year 2 Fall', items: ['@DSHU+DVUP', '#arhu-global', 'COMM250', '#comm-lsc', '~3'] },
        { label: 'Year 2 Spring', items: ['@DSSP', '@DSHS+DVUP|DVCC', '#arhu-global', 'COMM201', 'COMM304'] },
        { label: 'Year 3 Fall', items: ['@DSNL:4', 'COMM331', '#comm-di', '~3', '~3'] },
        { label: 'Year 3 Spring', items: ['COMM351', '#comm-methods', 'COMM476', '~3', '~3'] },
        { label: 'Year 4 Fall', items: ['@FSPW', 'COMM353', 'COMM301|COMM302|COMM303', '~3', '~3'] },
        { label: 'Year 4 Spring', items: ['COMM386', 'COMM483', '~3:upper', '~3', '~3'] },
      ],
    },
  ],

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
    // Every specialization
    { id: 'comm-core', title: 'Required courses', kind: 'all', items: ['COMM107|COMM200|COMM230', 'COMM250', 'COMM130', 'COMM304'], note: 'Oral communication: COMM107, COMM200 or COMM230.' },
    { id: 'comm-stat', title: 'One statistics course', kind: 'pick', count: 1, from: ['BMGT230', 'STAT100', 'QMMS251', 'CCJS200', 'PSYC200', 'SOCY201'] },
    { id: 'comm-methods', title: 'One research methods course', kind: 'pick', count: 1, from: ['COMM305', 'COMM306', 'COMM307'] },
    { id: 'comm-lsc', title: 'One Leadership & Social Change course', kind: 'pick', count: 1, option: ['studies', 'health', 'political', 'pr'], from: LSC },
    { id: 'comm-lsc-media', title: 'One Leadership & Social Change course', kind: 'pick', count: 1, option: 'media', from: LSC.filter(c => c !== 'COMM436') },
    { id: 'comm-di', title: 'One Diversity & Inclusion course', kind: 'pick', count: 1, from: ['COMM324', 'COMM360', 'COMM382', 'COMM454', 'COMM460'] },
    // Applied courses (every specialization but Public Relations)
    { id: 'comm-applied-1', title: 'One applied course: COMM311, 386 or 388', kind: 'pick', count: 1, option: NOT_PR, from: ['COMM311', 'COMM386', 'COMM388'] },
    {
      id: 'comm-applied-2', title: 'One more applied course', kind: 'pick', count: 1, option: NOT_PR,
      from: ['COMM311', 'COMM330', 'COMM331', 'COMM370', 'COMM371', 'COMM375', 'COMM386', 'COMM388', 'COMM425', 'COMM426', 'COMM455'],
    },
    // Communication Studies
    { id: 'comm-theory-studies', title: 'Two theory courses', kind: 'pick', count: 2, option: 'studies', from: ['COMM201', 'COMM301', 'COMM302', 'COMM303'] },
    { id: 'comm-electives', title: 'Upper-level COMM electives, 12 credits', kind: 'pick', count: 4, credits: 12, option: 'studies', from: ['COMM3xx', 'COMM4xx'] },
    // Health and Science Communication
    { id: 'comm-theory-health', title: 'Theory courses', kind: 'all', option: 'health', items: ['COMM302', 'COMM201|COMM301|COMM303'] },
    {
      id: 'comm-health-electives', title: 'Four specialization electives', kind: 'pick', count: 4, credits: 12, option: 'health',
      from: ['COMM390', 'COMM419*', 'COMM422', 'COMM424', 'COMM426', 'COMM427', 'COMM435', 'COMM459*'],
      note: 'The same course can’t count for more than one requirement.',
    },
    // Media and Digital Communication
    { id: 'comm-theory-media', title: 'Theory courses', kind: 'all', option: 'media', items: ['COMM303', 'COMM201|COMM301|COMM302'] },
    {
      id: 'comm-media-electives', title: 'Four specialization electives', kind: 'pick', count: 4, credits: 12, option: 'media',
      from: ['COMM365', 'COMM370', 'COMM371', 'COMM372', 'COMM373', 'COMM374', 'COMM375', 'COMM376', 'COMM449*', 'COMM468', 'COMM468*'],
      note: 'The same course can’t count for more than one requirement.',
    },
    // Political Communication and Public Advocacy
    { id: 'comm-theory-political', title: 'Theory courses', kind: 'all', option: 'political', items: ['COMM301', 'COMM201|COMM302|COMM303'] },
    {
      id: 'comm-political-electives', title: 'Four specialization electives', kind: 'pick', count: 4, credits: 12, option: 'political',
      from: ['COMM330', 'COMM340', 'COMM341', 'COMM360', 'COMM428*', 'COMM450', 'COMM452', 'COMM456', 'COMM458', 'COMM458*', 'COMM460', 'COMM461', 'COMM469', 'COMM469*'],
      note: 'The same course can’t count for more than one requirement.',
    },
    // Public Relations
    { id: 'comm-theory-pr', title: 'Theory courses', kind: 'all', option: 'pr', items: ['COMM201', 'COMM301|COMM302|COMM303'] },
    { id: 'comm-pr-applied', title: 'Applied courses', kind: 'all', option: 'pr', items: ['COMM331', 'COMM386'], note: 'COMM386 (Experiential Learning) is 3 to 6 credits.' },
    { id: 'comm-pr-electives', title: 'Specialization courses', kind: 'all', option: 'pr', items: ['COMM351', 'COMM353', 'COMM483', 'COMM476'] },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: '46 credits in the major: the oral communication, COMM250, COMM130 and statistics courses, plus 36 in your specialization.' },
    { type: 'note', text: 'College of Arts and Humanities: at least 39 of your 120 credits at the 300-400 level. If you’re short, make some free electives upper-level.' },
  ],

  // The college's Communication Studies plan.
  sample: plan({ theory1: '#comm-theory-studies', theory2: '#comm-theory-studies', electives: '#comm-electives' }),
};
