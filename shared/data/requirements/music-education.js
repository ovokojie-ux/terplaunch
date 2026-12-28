// Music Education, B.M.E. Copied by hand from the 2026-2027 Undergraduate Catalog, the School of Music's two
// four-year plans (Choral/General and Instrumental) and its 2026-2027 Academic Handbook, read Dec 28, 2026.
// Format: see shared/data/requirements/index.js.
//
// Notes:
//   - 137 credits ("Total Credits for Degree: 137" on both plans; the catalog says 134-140).
//   - The plans list MUED186 as the "ARHU 158 or equivalent", so there's no separate ARHU158 group. The college's
//     upper-level and Global Engagement rules apply only to the B.A. (handbook).
//   - Lessons are 2 credits each (handbook: "all lessons are taken for two credits each semester except for MUSP 420").
//     The B.M.E. series ends with MUSP410, a half recital in the first semester of senior year.
//   - The music history elective is "a 400-level ethnomusicology or musicology course" (handbook); the group lists the
//     catalog's courses of that kind by title, as the B.M. file does.
//   - Education courses cover both History/Social Sciences slots (TLPL360, EDHD413) and the first Scholarship in
//     Practice (MUED433 or MUED420). The samples tag the open Natural Science and Humanities slots for the two Big
//     Question courses and one free elective for the second diversity course.
//   - 400-level MUED courses need admission to the College of Education's Teacher Education Program first.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/music/music-major/';
const HANDBOOK = 'https://sites.google.com/umd.edu/som-academic-handbook26-27/part-ii-undergraduate-studies';
const REQUIRED = ['MUED186', 'MUED187', 'MUED213', 'MUED215', 'MUED216', 'MUED217', 'MUED311', 'MUED320', 'MUED322', 'MUED333', 'MUED411', 'MUED420', 'MUED422', 'MUED433', 'MUED474', 'MUED484', 'MUED494'];
const BENCH = 'From the school’s plans: benchmark 1 by the end of your second semester, 2 by the fourth (with the Praxis Core exam or SAT/ACT minimums for the College of Education), 3 by the sixth.';

// Choral
const CHORAL = [
  { label: 'Year 1 Fall', items: ['#bme-lessons:2', 'MUSC102', 'MUSC127', 'MUSC150', '#bme-ens:1', 'MUSC099', 'MUED186', 'ENGL101', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['#bme-lessons:2', 'MUSC103', 'MUSC151', '#bme-ens:1', 'MUSC099', 'MUED187', '#bme-diction:1', '@FSMA', '@DSNL:4'] },
  { label: 'Year 2 Fall', items: ['#bme-lessons:2', 'MUSC202', '#bme-ens:1', 'MUSC250', 'MUSC260', 'MUSC099', 'MUED333', '@DSNS+SCIS', '@DVUP|DVCC'] },
  { label: 'Year 2 Spring', items: ['#bme-lessons:2', 'MUSC203', '#bme-ens:1', 'MUSC251', 'MUSC360', 'MUSC099', 'MUSC106', 'MUSC490', 'MUED322'] },
  { label: 'Year 3 Fall', items: ['#bme-lessons:2', '#bme-ens:1', 'MUSC361', 'MUED422', 'EDHD413', 'TLPL360', 'MUSC099', '@FSAR'] },
  { label: 'Year 3 Spring', items: ['#bme-lessons:2', '#bme-ens:1', '#bme-elec:2', 'MUED433', '#bme-tech:2', 'MUSC099', '~3'] },
  { label: 'Year 4 Fall', items: ['#bme-lessons:2', '#bme-ens:1', 'MUED474', 'EDHD426', '#bme-hist4', '@DSHU+SCIS', '@DSSP', '@FSPW'] },
  { label: 'Year 4 Spring', items: ['MUED484', 'MUED494'] },
];

// Instrumental
const INSTRUMENTAL = [
  { label: 'Year 1 Fall', items: ['#bme-lessons:2', 'MUSC102', 'MUSC150', '#bme-ens-i:1', 'MUSC099', 'MUED186', 'ENGL101', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['#bme-lessons:2', 'MUSC103', 'MUSC151', '#bme-ens-i:1', 'MUSC099', 'MUED187', '@FSMA', '@DSNL:4'] },
  { label: 'Year 2 Fall', items: ['#bme-lessons:2', '#bme-ens-i:1', 'MUSC250', 'MUSC260', 'MUSC099', 'MUED213', 'MUED320', '@DSNS+SCIS', '@DVUP|DVCC'] },
  { label: 'Year 2 Spring', items: ['#bme-lessons:2', '#bme-ens-i:1', 'MUSC251', 'MUSC360', 'MUSC099', 'MUED217', 'MUED311', 'MUSC490'] },
  { label: 'Year 3 Fall', items: ['#bme-lessons:2', '#bme-ens-i:1', 'MUSC361', 'MUSC099', 'MUED215:2', 'MUED420', 'TLPL360', '@FSAR'] },
  { label: 'Year 3 Spring', items: ['#bme-lessons:2', '#bme-ens-i:1', 'MUED216', 'MUED411', '#bme-elec:2', 'EDHD413', 'EDHD426', 'MUED322', 'MUSC099'] },
  { label: 'Year 4 Fall', items: ['#bme-lessons:2', '#bme-ens-i:1', 'MUED474', '#bme-hist4', '@FSPW', '@DSHU+SCIS', '@DSSP', '~3'] },
  { label: 'Year 4 Spring', items: ['MUED484', 'MUED494'] },
];

export default {
  id: 'music-education',
  name: 'Music Education',
  degree: 'B.M.E.',
  college: 'ARHU',
  subjects: ['MUED', 'MUSC', 'MUSP'],
  read: '2026-12-28',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Music Major (Bachelor of Music Education), 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'School of Music Academic Handbook 2026-2027, Division of Music Education', url: `${HANDBOOK}/undergraduate-degree-requirements/division-of-music-education` },
    { title: 'School of Music Academic Handbook 2026-2027, undergraduate policies', url: `${HANDBOOK}/academic-policies-for-all-undergraduate-degrees` },
    { title: 'Music Education four-year plan, Choral (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1gsAwruL7JiOj3BHkKkix16YOPS4NhbMT/view?usp=sharing' },
    { title: 'Music Education four-year plan, Instrumental (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1KG9zVt2VyHnytYFlROSaHHcsPHenO7lF/view?usp=sharing' },
  ],
  totalCredits: 137,
  sampleCredits: 137,
  unverified: Object.fromEntries(['MUSC420'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  repeatable: ['MUSC099', 'MUSC229*', 'MUSC329*'],
  options: [
    { id: 'choral', name: 'Choral/General', default: true },
    { id: 'instrumental', name: 'Instrumental', sample: INSTRUMENTAL, sampleCredits: 137 },
  ],

  groups: [
    {
      id: 'bme-lessons', title: 'Private lessons (seven semesters)', kind: 'all', minGrade: 'C-',
      items: ['MUSP109*', 'MUSP110*', 'MUSP207*', 'MUSP208*', 'MUSP305*', 'MUSP306*', 'MUSP410*'],
      note: '2 credits each on your principal instrument or voice; the letter is your instrument. MUSP410, in the first semester of senior year, includes a half recital. Lessons aren’t on Testudo’s schedule; the School of Music arranges them.',
    },
    { id: 'bme-ens', title: 'Choir (seven semesters)', kind: 'pick', count: 7, option: 'choral', minGrade: 'C-', from: ['MUSC329*'], note: 'MUSC329, 1 credit each, every semester before student teaching. Placement is by audition.' },
    { id: 'bme-ens-i', title: 'Large ensemble (seven semesters)', kind: 'pick', count: 7, option: 'instrumental', minGrade: 'C-', from: ['MUSC229*'], note: 'MUSC229, 1 credit each, every semester before student teaching. One semester may be Jazz Ensemble (MUSC229J, sections 0101 or 0201), per the handbook.' },
    { id: 'bme-099', title: 'Performance Attendance (six semesters)', kind: 'pick', count: 6, from: ['MUSC099'], note: 'MUSC099, 0 credits, in six semesters.' },
    { id: 'bme-theory', title: 'Music theory', kind: 'all', minGrade: 'C-', items: ['MUSC150', 'MUSC151', 'MUSC250', 'MUSC251'] },
    { id: 'bme-hist', title: 'Music history and global music', kind: 'all', minGrade: 'C-', items: ['MUSC260', 'MUSC360', 'MUSC361'] },
    {
      id: 'bme-hist4', title: 'Musicology or ethnomusicology, 400 level', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['MUSC420', 'MUSC436', 'MUSC438*', 'MUSC445', 'MUSC481', 'MUSC482', 'MUSC484'],
      note: 'Any 400-level musicology or ethnomusicology course (the handbook’s rule). Offerings change each semester, so ask the undergraduate advisor whether a course not listed here, such as a MUSC448 topic, counts.',
    },
    { id: 'bme-piano', title: 'Class piano', kind: 'all', minGrade: 'C-', items: ['MUSC102|MUSC102B', 'MUSC103'] },
    { id: 'bme-core', title: 'Music education and conducting', kind: 'all', minGrade: 'C-', items: ['MUED186', 'MUED187', 'MUSC490', 'MUED322'], note: 'MUED186 also stands in for ARHU158.' },
    { id: 'bme-educ', title: 'Education courses', kind: 'all', minGrade: 'C-', items: ['TLPL360', 'EDHD413', 'EDHD426'] },
    {
      id: 'bme-choral', title: 'Choral/general courses', kind: 'all', option: 'choral', minGrade: 'C-',
      items: ['MUSC106', 'MUSC127', 'MUSC202', 'MUSC203', 'MUED422', 'MUED433'],
      note: 'Class instrument, Italian diction, two more semesters of class piano, and the general and choral methods courses.',
    },
    { id: 'bme-333', title: 'Classroom Vocal Pedagogy (B or better)', kind: 'all', option: 'choral', minGrade: 'B', items: ['MUED333'], note: 'A B or better is one of the conditions for entering the Teacher Education Program.' },
    { id: 'bme-diction', title: 'Another diction course', kind: 'pick', count: 1, option: 'choral', minGrade: 'C-', from: ['MUSC126', 'MUSC226', 'MUSC227'], note: 'English, French or German diction.' },
    { id: 'bme-tech', title: 'One instrument technique course', kind: 'pick', count: 1, option: 'choral', minGrade: 'C-', from: ['MUED213', 'MUED215', 'MUED216', 'MUED217'], note: 'Strings, woodwinds, percussion or brass.' },
    {
      id: 'bme-instr', title: 'Instrumental courses', kind: 'all', option: 'instrumental', minGrade: 'C-',
      items: ['MUED213', 'MUED215', 'MUED216', 'MUED217', 'MUED311', 'MUED411', 'MUED420'],
      note: 'Technique and pedagogy for strings, woodwinds, percussion and brass, and the elementary and secondary instrumental methods courses.',
    },
    { id: 'bme-320', title: 'Teaching Secondary Instrumental Music I (B or better)', kind: 'all', option: 'instrumental', minGrade: 'B', items: ['MUED320'], note: 'A B or better is one of the conditions for entering the Teacher Education Program.' },
    { id: 'bme-elec', title: 'Music education elective (2 credits)', kind: 'pick', credits: 2, minGrade: 'C-', from: ['MUED1xx', 'MUED2xx', 'MUED3xx', 'MUED4xx'], exclude: REQUIRED, note: 'Any MUED course you don’t already take, such as Marching Band Techniques (MUED305) or Technology for Music Education (MUED342).' },
    {
      id: 'bme-teach', title: 'Field experience and student teaching', kind: 'all', minGrade: 'C-', items: ['MUED474', 'MUED484', 'MUED494'],
      note: 'MUED474 the semester before student teaching. MUED484 and MUED494 (6 credits each) are your whole last semester: no other courses, lessons or ensembles, and the Praxis II exam must be passed first.',
    },
  ],

  benchmarks: [
    { by: 30, option: 'choral', items: ['#bme-lessons', '#bme-ens'], note: `Benchmark 1: 4 credits of lessons and 2 credits of large ensemble. ${BENCH}` },
    { by: 30, option: 'instrumental', items: ['#bme-lessons', '#bme-ens-i'], note: `Benchmark 1: 4 credits of lessons and 2 credits of large ensemble. ${BENCH}` },
    { by: 60, minGrade: 'C-', items: ['MUSC150', 'MUSC151'], note: `Benchmark 2. ${BENCH}` },
    { by: 90, minGrade: 'C-', items: ['MUSC250', 'MUSC251'], note: `Benchmark 3. ${BENCH}` },
  ],

  rules: [
    { type: 'totalCredits', min: 137 },
    { type: 'note', text: 'No grade below C- counts toward the major, and you need a 2.75 average across the major. Admission is by audition.' },
    { type: 'note', text: 'Before any 400-level MUED course you must be admitted to the College of Education’s Teacher Education Program, usually in the spring of your second year: 56 credits, a 2.75 UMD GPA, the Praxis Core exam (or Maryland’s SAT/ACT minimums), a B or better in MUED333 (choral) or MUED320 (instrumental), MUSC251, junior standing in lessons (MUSP305) and a review by the music education faculty. School placements also need background checks and fingerprinting.' },
  ],

  sample: CHORAL,
};
