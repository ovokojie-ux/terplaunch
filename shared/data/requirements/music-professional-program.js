// Music, B.M. (the Professional Program). Copied by hand from the 2026-2027 Undergraduate Catalog and the School of
// Music's seven B.M. four-year plans (Composition, Jazz, Piano, Strings, Theory, Voice, Wind & Percussion), read
// Dec 28, 2026. Format: see shared/data/requirements/index.js.
//
// The catalog lists what B.M. students "generally complete" and sends you to the school for the details, so the
// groups follow each plan's own requirement list. Notes:
//   - B.M. majors are exempt from the college's upper-level credit rule and its Global Engagement requirement
//     (catalog, school and handbook), so neither is here. ARHU158 still is.
//   - The plans print no credits for lessons. The school's handbook does: "all lessons are taken for two credits
//     each semester except for MUSP 420, which is taken for four credits." Lessons are arranged with your teacher
//     and aren't on Testudo's schedule; the letter is your instrument (A piano, B voice, T composition).
//   - The plans' "MUSC 4xx Music History Elective" is, per the handbook, "a 400-level ethnomusicology or musicology
//     course of their choosing"; the group lists the catalog's musicology and ethnomusicology courses by title.
//     The Theory plan's two "MUSC 4xx Theory Electives" aren't defined anywhere we could find, so that group lists
//     the catalog's 400-level theory and composition courses and says to confirm with the theory faculty.
//   - The plans count MUSP420 as your second Scholarship in Practice course, so its slot carries that Gen Ed.
//   - Counted this way the Jazz, Strings, Theory and Wind & Percussion plans come to 120 credits, Composition and
//     Piano to 121, and Voice, with its two 4-credit language courses, to 124.
//   - Ensembles, chamber music and the other courses taken more than once are `repeatable`.
import { arhuGroups, ARHU_SOURCE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/music/music-major/';
const [arhu158] = arhuGroups();
const PERFORM = ['jazz', 'piano', 'strings', 'voice', 'winds'];
const ALL = ['composition', 'theory', ...PERFORM];
const REQUIRED = ['MUSC099', 'MUSC102*', 'MUSC103', 'MUSC123', 'MUSC126', 'MUSC127', 'MUSC128', 'MUSC129*', 'MUSC150', 'MUSC151', 'MUSC202', 'MUSC226', 'MUSC227', 'MUSC228', 'MUSC229*', 'MUSC250', 'MUSC251', 'MUSC260', 'MUSC328', 'MUSC329*', 'MUSC360', 'MUSC361', 'MUSC379', 'MUSC400*', 'MUSC436', 'MUSC443', 'MUSC444', 'MUSC446', 'MUSC448W', 'MUSC450', 'MUSC453', 'MUSC455', 'MUSC456', 'MUSC460', 'MUSC461', 'MUSC463', 'MUSC464', 'MUSC467', 'MUSC470', 'MUSC472', 'MUSC486', 'MUSC490', 'MUSC492'];
const BENCH = 'From the school’s plans: benchmark 1 by the end of your second semester, 2 by the fourth, 3 by the sixth.';

// Composition
const COMPOSITION = [
  { label: 'Year 1 Fall', items: ['#bm-inst:2', 'MUSP119T:2', 'MUSC102', 'MUSC150', '#bm-ens:1', 'MUSC099', 'ENGL101', '#arhu-158'] },
  { label: 'Year 1 Spring', items: ['#bm-inst:2', 'MUSP120T:2', 'MUSC103', 'MUSC151', '#bm-ens:1', 'MUSC099', '@FSMA', '@DSHS+SCIS'] },
  { label: 'Year 2 Fall', items: ['#bm-inst:2', 'MUSP217T:2', '#bm-ens:1', 'MUSC250', 'MUSC260', 'MUSC099', '@FSOC'] },
  { label: 'Year 2 Spring', items: ['#bm-inst:2', 'MUSP218T:2', '#bm-ens:1', 'MUSC251', 'MUSC360', 'MUSC099', '@FSAR'] },
  { label: 'Year 3 Fall', items: ['MUSP315T:2', '#bm-ens:1', 'MUSC361', 'MUSC460', 'MUSC099', '@DSNL:4'] },
  { label: 'Year 3 Spring', items: ['MUSP316T:2', '#bm-ens:1', 'MUSC463', 'MUSC470', 'MUSC099', '@DSNS', '@DSHU+SCIS'] },
  { label: 'Year 4 Fall', items: ['MUSP419T:2', '#bm-ens:1', 'MUSC450', 'MUSC490', '#bm-hist4', '@DSSP'] },
  { label: 'Year 4 Spring', items: ['#bm-recital@DSSP:4', '#bm-ens:1', 'MUSC486', '@DSHS+DVUP|DVCC', '@FSPW', '~3'] },
];

// Jazz
const JAZZ = [
  { label: 'Year 1 Fall', items: ['#bm-lessons:2', 'MUSC102', 'MUSC150', 'MUSC229J', 'MUSC229Z', 'MUSC099', 'ENGL101', '#arhu-158'] },
  { label: 'Year 1 Spring', items: ['#bm-lessons:2', 'MUSC103', 'MUSC151', 'MUSC229J', 'MUSC229Z', 'MUSC099', '@FSMA', '@DSHS+SCIS'] },
  { label: 'Year 2 Fall', items: ['#bm-lessons:2', 'MUSC229J', 'MUSC229Z', 'MUSC250', 'MUSC260', 'MUSC099', '@DSHS+DVUP|DVCC'] },
  { label: 'Year 2 Spring', items: ['#bm-lessons:2', 'MUSC229J', 'MUSC229Z', 'MUSC251', 'MUSC360', 'MUSC099', '@DSNL:4'] },
  { label: 'Year 3 Fall', items: ['#bm-lessons:2', 'MUSC229J', 'MUSC229Z', 'MUSC361', 'MUSC455', 'MUSC099', '@DSNS', '@FSAR'] },
  { label: 'Year 3 Spring', items: ['#bm-lessons:2', 'MUSC229J', 'MUSC229Z', 'MUSC436', 'MUSC099', '@DSSP', '@DSHU+SCIS', '~2'] },
  { label: 'Year 4 Fall', items: ['#bm-lessons:2', 'MUSC229J', 'MUSC229Z', 'MUSC453', 'MUSC490', '#bm-hist4', '@FSOC'] },
  { label: 'Year 4 Spring', items: ['#bm-recital@DSSP:4', 'MUSC229J', 'MUSC229Z', 'MUSC456', '@FSPW', '~3'] },
];

// Piano
const PIANO = [
  { label: 'Year 1 Fall', items: ['MUSP119A:2', 'MUSC128', 'MUSC150', '#bm-ens-p:1', 'MUSC099', 'ENGL101', '#arhu-158'] },
  { label: 'Year 1 Spring', items: ['MUSP120A:2', 'MUSC128', 'MUSC151', '#bm-ens-p:1', 'MUSC099', '@FSMA', '@DSHS+SCIS'] },
  { label: 'Year 2 Fall', items: ['MUSP217A:2', 'MUSC228', 'MUSC250', 'MUSC260', '#bm-ens-p:1', 'MUSC099', '@FSOC'] },
  { label: 'Year 2 Spring', items: ['MUSP218A:2', 'MUSC228', 'MUSC251', 'MUSC360', '#bm-ens-p:1', 'MUSC099', '@DSSP'] },
  { label: 'Year 3 Fall', items: ['MUSP315A:2', 'MUSC328', 'MUSC361', 'MUSC467', 'MUSC099', '@DSNL:4', '~3'] },
  { label: 'Year 3 Spring', items: ['MUSP316A:2', 'MUSC328', 'MUSC450', '#bm-elec-p', 'MUSC099', '@DSNS', '@DSHU+SCIS'] },
  { label: 'Year 4 Fall', items: ['MUSP419A:2', 'MUSC490', 'MUSC492', '#bm-elec-p', '#bm-hist4', '~3'] },
  { label: 'Year 4 Spring', items: ['#bm-recital@DSSP:4', '#bm-elec-p:1', '@FSAR', '@DSHS+DVUP|DVCC', '@FSPW'] },
];

// Strings
const STRINGS = [
  { label: 'Year 1 Fall', items: ['#bm-lessons:2', 'MUSC102', '#bm-chamber:1', 'MUSC150', '#bm-ens:1', 'MUSC099', 'ENGL101', '#arhu-158'] },
  { label: 'Year 1 Spring', items: ['#bm-lessons:2', 'MUSC103', '#bm-chamber:1', 'MUSC151', '#bm-ens:1', 'MUSC099', '@FSMA', '@DSHU+SCIS'] },
  { label: 'Year 2 Fall', items: ['#bm-lessons:2', '#bm-chamber:1', '#bm-ens:1', 'MUSC250', 'MUSC260', 'MUSC099', '@DSNL:4'] },
  { label: 'Year 2 Spring', items: ['#bm-lessons:2', '#bm-chamber:1', '#bm-ens:1', 'MUSC251', 'MUSC360', 'MUSC099', '@DSSP'] },
  { label: 'Year 3 Fall', items: ['#bm-lessons:2', '#bm-chamber:1', '#bm-ens:1', 'MUSC361', 'MUSC099', '@FSOC', '@DSHS+SCIS', '~3'] },
  { label: 'Year 3 Spring', items: ['#bm-lessons:2', '#bm-chamber:1', '#bm-ens:1', 'MUSC450', 'MUSC099', '@DSNS', '@FSAR', '~3'] },
  { label: 'Year 4 Fall', items: ['#bm-lessons:2', '#bm-ens:1', 'MUSC400S', 'MUSC490', '#bm-hist4', '~3'] },
  { label: 'Year 4 Spring', items: ['#bm-recital@DSSP:4', '#bm-ens:1', 'MUSC446:1', '#bm-elec', '@DSHS+DVUP|DVCC', '@FSPW'] },
];

// Theory
const THEORY = [
  { label: 'Year 1 Fall', items: ['#bm-inst:2', '#bm-ens-t:1', 'MUSC150', 'MUSC102', 'MUSC099', 'ENGL101', '#arhu-158'] },
  { label: 'Year 1 Spring', items: ['#bm-inst:2', '#bm-ens-t:1', 'MUSC151', 'MUSC103', 'MUSC099', '@FSMA', '@DSNL:4'] },
  { label: 'Year 2 Fall', items: ['#bm-inst:2', '#bm-ens-t:1', 'MUSC260', 'MUSC250', 'MUSC099', '@FSAR', '~2'] },
  { label: 'Year 2 Spring', items: ['#bm-inst:2', '#bm-ens-t:1', 'MUSC360', 'MUSC251', 'MUSC099', '@DSSP', '~3'] },
  { label: 'Year 3 Fall', items: ['#bm-inst305:2', '#bm-ens-t:1', 'MUSC450', 'MUSC361', 'MUSC099', 'MUSC460|MUSC472', '@FSOC'] },
  { label: 'Year 3 Spring', items: ['MUSC461', '#bm-hist4', 'MUSC099', '@DSNS', '@DSHU+SCIS', '~3'] },
  { label: 'Year 4 Fall', items: ['#bm-theory4', 'MUSC464', '@DSHS+SCIS', '@DSSP', '~3'] },
  { label: 'Year 4 Spring', items: ['#bm-theory4', '@DSHS+DVUP|DVCC', '@FSPW', '~3', '~3'] },
];

// Voice
const VOICE = [
  { label: 'Year 1 Fall', items: ['MUSP119B:2', '#bm-ens:1', 'MUSC127', 'MUSC102', 'MUSC150', 'MUSC099', 'ENGL101', '#arhu-158'] },
  { label: 'Year 1 Spring', items: ['MUSP120B:2', '#bm-ens:1', 'MUSC126', 'MUSC103', 'MUSC151', 'MUSC099', '@FSMA', '@FSAR', '~3'] },
  { label: 'Year 2 Fall', items: ['MUSP217B:2', '#bm-ens:1', 'MUSC123', 'MUSC227', 'MUSC202', 'MUSC250', 'MUSC260', 'MUSC099'] },
  { label: 'Year 2 Spring', items: ['MUSP218B:2', '#bm-ens:1', 'MUSC226', 'MUSC251', 'MUSC360', 'MUSC099', '#bm-lang:4'] },
  { label: 'Year 3 Fall', items: ['MUSP315B:2', '#bm-ens:1', 'MUSC361', 'MUSC490', 'MUSC099', '#bm-lang:4', '@DSSP'] },
  { label: 'Year 3 Spring', items: ['MUSP316B:2', '#bm-ens:1', 'MUSC450', 'MUSC099', '@DSNS', '@DSHU+SCIS', '@FSOC'] },
  { label: 'Year 4 Fall', items: ['MUSP419B:2', '#bm-ens:1', 'MUSC379', 'MUSC443', '#bm-hist4', '@DSHS+SCIS', '@FSPW'] },
  { label: 'Year 4 Spring', items: ['#bm-recital@DSSP:4', '#bm-ens:1', 'MUSC379', 'MUSC400V', '@DSNL:4', '@DSHS+DVUP|DVCC'] },
];

// Wind & Percussion
const WINDS = [
  { label: 'Year 1 Fall', items: ['#bm-lessons:2', 'MUSC102', '#bm-chamber:1', 'MUSC150', '#bm-ens:1', 'MUSC099', 'ENGL101', '#arhu-158'] },
  { label: 'Year 1 Spring', items: ['#bm-lessons:2', 'MUSC103', '#bm-chamber:1', 'MUSC151', '#bm-ens:1', 'MUSC099', '@FSMA', '@DSHS+SCIS'] },
  { label: 'Year 2 Fall', items: ['#bm-lessons:2', '#bm-chamber:1', '#bm-ens:1', 'MUSC250', 'MUSC260', 'MUSC099', '@FSOC'] },
  { label: 'Year 2 Spring', items: ['#bm-lessons:2', '#bm-chamber:1', '#bm-ens:1', 'MUSC251', 'MUSC360', 'MUSC099', '@FSAR'] },
  { label: 'Year 3 Fall', items: ['#bm-lessons:2', '#bm-chamber:1', '#bm-ens:1', 'MUSC361', 'MUSC099', '@DSNL:4', '~3', '~3'] },
  { label: 'Year 3 Spring', items: ['#bm-lessons:2', '#bm-chamber:1', '#bm-ens:1', 'MUSC450', 'MUSC099', '#bm-elec-w', '@DSNS', '@DSHU+SCIS'] },
  { label: 'Year 4 Fall', items: ['#bm-lessons:2', '#bm-ens:1', 'MUSC448W:1', 'MUSC490', '#bm-hist4', '@DSSP', '~3'] },
  { label: 'Year 4 Spring', items: ['#bm-recital@DSSP:4', '#bm-ens:1', 'MUSC444:1', '#bm-elec-w:2', '@DSHS+DVUP|DVCC', '@FSPW'] },
];

export default {
  id: 'music-professional-program',
  name: 'Music (B.M.)',
  degree: 'B.M.',
  college: 'ARHU',
  subjects: ['MUSC', 'MUSP'],
  read: '2026-12-28',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Music Major (Bachelor of Music), 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Music Performance (MUSP) courses, 2026-2027 Undergraduate Catalog', url: 'https://academiccatalog.umd.edu/undergraduate/approved-courses/musp/' },
    { title: 'School of Music Academic Handbook 2026-2027, undergraduate policies', url: 'https://sites.google.com/umd.edu/som-academic-handbook26-27/part-ii-undergraduate-studies/academic-policies-for-all-undergraduate-degrees' },
    ARHU_SOURCE,
    { title: 'Music B.M. four-year plan, Composition (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1du3_qWLtmXz5ISfDcZPZqbfk3j_i8VU-/view?usp=drive_link' },
    { title: 'Music B.M. four-year plan, Jazz (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1nlVRA54LPKzrofWqjOwEozZ-NI3Aajnq/view?usp=drive_link' },
    { title: 'Music B.M. four-year plan, Piano (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1ynFMU1Wj48gXVxKtkrrReC2KKerzQDCO/view?usp=drive_link' },
    { title: 'Music B.M. four-year plan, Strings (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1KKQburfg7BLqxm2EnshvLLnm0SckYw0i/view?usp=drive_link' },
    { title: 'Music B.M. four-year plan, Theory (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1JxSZQ1DN7HKJUNvUtr0foVUAm-Rm-pmn/view?usp=drive_link' },
    { title: 'Music B.M. four-year plan, Voice (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1HGZC7G4ULXXPlXEB6QrN3Fp0RJ5-ZpWL/view?usp=drive_link' },
    { title: 'Music B.M. four-year plan, Wind & Percussion (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1pg0VkRRx43VVi85Y8_xmmvXXM5XpOumi/view?usp=drive_link' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['MUSC420'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  repeatable: ['MUSC099', 'MUSC128', 'MUSC129*', 'MUSC228', 'MUSC229*', 'MUSC328', 'MUSC329*', 'MUSC379'],
  options: [
    { id: 'composition', name: 'Composition', sample: COMPOSITION, sampleCredits: 121 },
    { id: 'jazz', name: 'Jazz Studies', sample: JAZZ, sampleCredits: 120 },
    { id: 'piano', name: 'Piano', sample: PIANO, sampleCredits: 121 },
    { id: 'strings', name: 'Strings', default: true },
    { id: 'theory', name: 'Theory', sample: THEORY, sampleCredits: 120 },
    { id: 'voice', name: 'Voice', sample: VOICE, sampleCredits: 124 },
    { id: 'winds', name: 'Wind & Percussion', sample: WINDS, sampleCredits: 120 },
  ],

  groups: [
    arhu158,
    {
      id: 'bm-lessons', title: 'Private lessons in your major area (seven semesters)', kind: 'all', option: ['composition', ...PERFORM], minGrade: 'C-',
      items: ['MUSP119*', 'MUSP120*', 'MUSP217*', 'MUSP218*', 'MUSP315*', 'MUSP316*', 'MUSP419*'],
      note: '2 credits each with your studio teacher; the letter is your instrument (composition lessons are T). Lessons aren’t on Testudo’s schedule; the School of Music arranges them.',
    },
    {
      id: 'bm-recital', title: 'Senior Recital', kind: 'all', option: ['composition', ...PERFORM], minGrade: 'C-', items: ['MUSP420*'],
      note: 'MUSP420, 4 credits, your eighth semester of lessons, with a recital. The plans count it as your second Scholarship in Practice course.',
    },
    {
      id: 'bm-inst', title: 'Lessons on your instrument or voice (four semesters)', kind: 'all', option: ['composition', 'theory'], minGrade: 'C-',
      items: ['MUSP109*', 'MUSP110*', 'MUSP207*', 'MUSP208*'], note: '2 credits each.',
    },
    { id: 'bm-inst305', title: 'A fifth semester of lessons', kind: 'all', option: 'theory', minGrade: 'C-', items: ['MUSP305*'] },
    {
      id: 'bm-ens', title: 'Large ensemble (eight semesters)', kind: 'pick', count: 8, option: ['composition', 'strings', 'voice', 'winds'], minGrade: 'C-', from: ['MUSC229*', 'MUSC329*'],
      note: 'One a semester, 1 credit each: MUSC229 (orchestras, bands) for instrumentalists, MUSC329 (choirs) for singers. Placement is by audition. Two credits are due by the end of your second semester.',
    },
    { id: 'bm-ens-t', title: 'Large ensemble (five semesters)', kind: 'pick', count: 5, option: 'theory', minGrade: 'C-', from: ['MUSC229*', 'MUSC329*'], note: 'MUSC229 or MUSC329, 1 credit each.' },
    { id: 'bm-ens-p', title: 'Ensemble (four semesters)', kind: 'pick', count: 4, option: 'piano', minGrade: 'C-', from: ['MUSC329*', 'MUSC229*'], note: 'The plan has a choir (MUSC329) in each of your first two years; the handbook also lets pianists play a second instrument in an instrumental ensemble.' },
    { id: 'bm-jazz-ens', title: 'Jazz ensembles (eight semesters each)', kind: 'all', option: 'jazz', minGrade: 'C-', items: ['MUSC229J', 'MUSC229J', 'MUSC229J', 'MUSC229J', 'MUSC229J', 'MUSC229J', 'MUSC229J', 'MUSC229J', 'MUSC229Z', 'MUSC229Z', 'MUSC229Z', 'MUSC229Z', 'MUSC229Z', 'MUSC229Z', 'MUSC229Z', 'MUSC229Z'], note: 'MUSC229J and MUSC229Z every semester, 1 credit each.' },
    { id: 'bm-chamber', title: 'Chamber music (six semesters)', kind: 'pick', count: 6, option: ['strings', 'winds'], minGrade: 'C-', from: ['MUSC129*'], note: 'MUSC129, 1 credit each. It isn’t on the 2026-2027 schedule under that number yet; the school places you.' },
    { id: 'bm-099', title: 'Performance Attendance (six semesters)', kind: 'pick', count: 6, from: ['MUSC099'], note: 'MUSC099, 0 credits, in each of your first six semesters.' },
    { id: 'bm-theory', title: 'Music theory', kind: 'all', minGrade: 'C-', items: ['MUSC150', 'MUSC151', 'MUSC250', 'MUSC251'] },
    { id: 'bm-hist', title: 'Music history and global music', kind: 'all', minGrade: 'C-', items: ['MUSC260', 'MUSC360', 'MUSC361'] },
    {
      id: 'bm-hist4', title: 'Musicology or ethnomusicology, 400 level', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['MUSC420', 'MUSC436', 'MUSC438*', 'MUSC445', 'MUSC481', 'MUSC482', 'MUSC484'], exclude: REQUIRED,
      note: 'Any 400-level musicology or ethnomusicology course (the handbook’s rule). Offerings change each semester, so ask the undergraduate advisor whether a course not listed here, such as a MUSC448 topic, counts.',
    },
    { id: 'bm-piano', title: 'Class piano', kind: 'all', option: ['composition', 'jazz', 'strings', 'theory', 'voice', 'winds'], minGrade: 'C-', items: ['MUSC102|MUSC102B', 'MUSC103'] },
    { id: 'bm-form', title: 'Musical Form', kind: 'all', option: ['composition', 'piano', 'strings', 'theory', 'voice', 'winds'], minGrade: 'C-', items: ['MUSC450'] },
    { id: 'bm-conduct', title: 'Conducting', kind: 'all', option: ['composition', ...PERFORM], minGrade: 'C-', items: ['MUSC490'] },
    { id: 'bm-comp', title: 'Composition courses', kind: 'all', option: 'composition', minGrade: 'C-', items: ['MUSC460', 'MUSC463', 'MUSC470', 'MUSC486'] },
    { id: 'bm-jazz', title: 'Jazz courses', kind: 'all', option: 'jazz', minGrade: 'C-', items: ['MUSC436', 'MUSC453', 'MUSC455', 'MUSC456'] },
    {
      id: 'bm-pianist', title: 'Piano courses', kind: 'all', option: 'piano', minGrade: 'C-',
      items: ['MUSC128', 'MUSC128', 'MUSC228', 'MUSC228', 'MUSC328', 'MUSC328', 'MUSC467', 'MUSC492'],
      note: 'Sight reading (MUSC128), accompanying (MUSC228) and chamber music (MUSC328), two semesters each, plus piano pedagogy and keyboard literature.',
    },
    { id: 'bm-strings', title: 'String pedagogy and literature', kind: 'all', option: 'strings', minGrade: 'C-', items: ['MUSC400S', 'MUSC446'] },
    { id: 'bm-winds', title: 'Wind and percussion pedagogy and literature', kind: 'all', option: 'winds', minGrade: 'C-', items: ['MUSC448W', 'MUSC444'] },
    { id: 'bm-theorist', title: 'Theory courses', kind: 'all', option: 'theory', minGrade: 'C-', items: ['MUSC460|MUSC472', 'MUSC461', 'MUSC464'] },
    {
      id: 'bm-theory4', title: 'Music theory electives, 400 level (two)', kind: 'pick', count: 2, option: 'theory', minGrade: 'C-',
      from: ['MUSC451', 'MUSC460', 'MUSC470', 'MUSC471', 'MUSC472', 'MUSC486'],
      note: 'The plan says only “MUSC 4xx Theory Elective”, so these are the catalog’s 400-level theory and composition courses beyond the ones you already take. Confirm your choices with the theory faculty.',
    },
    {
      id: 'bm-voice', title: 'Voice courses', kind: 'all', option: 'voice', minGrade: 'C-',
      items: ['MUSC123', 'MUSC126', 'MUSC127', 'MUSC202', 'MUSC226', 'MUSC227', 'MUSC379', 'MUSC379', 'MUSC400V', 'MUSC443'],
      note: 'Movement, diction in English, Italian, French and German, intermediate class piano, two semesters of Opera Workshop, voice pedagogy and solo vocal literature.',
    },
    { id: 'bm-lang', title: 'Two languages for singers', kind: 'pick', count: 2, option: 'voice', from: ['FREN103', 'GERS103', 'ITAL103'], note: 'Two of FREN103, GERS103 and ITAL103 (4 credits each).' },
    { id: 'bm-elec', title: 'Music electives', kind: 'pick', credits: 3, option: 'strings', minGrade: 'C-', from: ['MUSC1xx', 'MUSC2xx', 'MUSC3xx', 'MUSC4xx'], exclude: REQUIRED, note: '3 credits of MUSC courses at any level.' },
    { id: 'bm-elec-w', title: 'Music electives', kind: 'pick', credits: 5, option: 'winds', minGrade: 'C-', from: ['MUSC1xx', 'MUSC2xx', 'MUSC3xx', 'MUSC4xx'], exclude: REQUIRED, note: '5 credits of MUSC courses at any level (the plan has a 3 and a 2).' },
    { id: 'bm-elec-p', title: 'Music electives', kind: 'pick', credits: 7, option: 'piano', minGrade: 'C-', from: ['MUSC1xx', 'MUSC2xx', 'MUSC3xx', 'MUSC4xx'], exclude: REQUIRED, note: '7 credits of MUSC courses at any level (the plan has 3, 3 and 1).' },
  ],

  benchmarks: [
    { by: 30, option: ['composition', 'strings', 'voice', 'winds'], items: ['#bm-lessons', '#bm-ens'], note: `Benchmark 1: 4 credits of lessons and 2 credits of large ensemble. ${BENCH}` },
    { by: 30, option: 'jazz', items: ['#bm-lessons', '#bm-jazz-ens'], note: `Benchmark 1: 4 credits of lessons and 2 credits of large ensemble. ${BENCH}` },
    { by: 30, option: 'piano', items: ['#bm-lessons', '#bm-ens-p'], note: `Benchmark 1: 4 credits of lessons and 2 credits of large ensemble. ${BENCH}` },
    { by: 30, option: 'theory', items: ['#bm-inst', '#bm-ens-t'], note: `Benchmark 1: 4 credits of lessons and 2 credits of large ensemble. ${BENCH}` },
    { by: 60, minGrade: 'C-', items: ['MUSC150', 'MUSC151'], note: `Benchmark 2. ${BENCH}` },
    { by: 90, minGrade: 'C-', items: ['MUSC250', 'MUSC251'], note: `Benchmark 3. ${BENCH}` },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'No grade below C- counts toward the major, and you need a 2.0 average across the major. Admission is by audition. B.M. majors don’t need the college’s upper-level credits or its Global Engagement courses, but the university still wants 15 of your last 30 credits at the 300-400 level.' },
    { type: 'note', option: 'theory', text: 'The Theory B.M. takes an application: an A- or better in MUSC150, 151, 250 and 251 and a portfolio, due March 15 of your sophomore year.' },
  ],

  sample: STRINGS,
};
