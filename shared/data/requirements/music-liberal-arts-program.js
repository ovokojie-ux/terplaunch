// Music, B.A. (the Liberal Arts program). Copied by hand from the 2026-2027 Undergraduate Catalog and the School of
// Music's five B.A. four-year plans (Jazz Studies, Piano, Strings, Voice, Wind & Percussion), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog gives the outline (five semesters of lessons and ensemble, four of theory, two of history, global music,
// class piano, form and analysis, 6 music elective credits) and points to the school's plans for the details, so the
// groups follow the plans. Notes:
//   - Lessons (MUSP) are arranged with your teacher and don't appear on Testudo's schedule; PlanetTerp lists them.
//     Each is 2 credits (the school's 2026-2027 handbook: "all lessons are taken for two credits each semester"). The letter is
//     your instrument (A piano, B voice), so the groups accept any letter.
//   - Ensembles (MUSC229 for instruments, MUSC329 for choirs) and MUSC099 repeat every semester, so they're
//     `repeatable` and count each time.
//   - Piano majors skip class piano and take 4 more music elective credits instead. The Jazz plan has MUSC455 in
//     place of MUSC450, and MUSC436 and MUSC453 as its music electives.
//   - The plans' footnote asks for two Big Question (SCIS) courses among the Distributive Studies; the samples tag a
//     History/Social Sciences and a Humanities slot for them, and the other History slot for the second diversity course.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/music/music-major/';
const [arhu158, arhuGlobal] = arhuGroups();
const REQUIRED = ['MUSC099', 'MUSC102*', 'MUSC103', 'MUSC150', 'MUSC151', 'MUSC250', 'MUSC251', 'MUSC260', 'MUSC360', 'MUSC361', 'MUSC450', 'MUSC455'];
const NOT_ELECTIVE = [...REQUIRED, 'MUSC229*', 'MUSC329*'];
const BENCH = 'From the school’s plans: benchmark 1 by the end of your second semester, 2 by the fourth, 3 by the sixth.';

// Jazz Studies
const JAZZ = [
  { label: 'Year 1 Fall', items: ['#mus-ba-lessons:2', 'MUSC102', 'MUSC150', '#mus-ba-ens:1', 'MUSC099', 'ENGL101', '#arhu-158'] },
  { label: 'Year 1 Spring', items: ['#mus-ba-lessons:2', 'MUSC103', 'MUSC151', '#mus-ba-ens:1', 'MUSC099', '@FSMA', '@FSOC'] },
  { label: 'Year 2 Fall', items: ['#mus-ba-lessons:2', '#mus-ba-ens:1', 'MUSC250', 'MUSC260', 'MUSC099', '@DSNL:4'] },
  { label: 'Year 2 Spring', items: ['#mus-ba-lessons:2', '#mus-ba-ens:1', 'MUSC251', 'MUSC360', 'MUSC099', '@DSNS', '@DSSP'] },
  { label: 'Year 3 Fall', items: ['#mus-ba-lessons:2', '#mus-ba-ens:1', 'MUSC361', 'MUSC455', '#arhu-global', '@DSHS+SCIS'] },
  { label: 'Year 3 Spring', items: ['MUSC436', '@DSHU+SCIS', '@FSAR', '#arhu-global', '~3:upper'] },
  { label: 'Year 4 Fall', items: ['MUSC453', '@DSSP', '~3:upper', '~3:upper', '~3:upper', '~1:upper'] },
  { label: 'Year 4 Spring', items: ['@FSPW', '@DSHS+DVUP|DVCC', '~3:upper', '~3:upper', '~3', '~1'] },
];

// Piano
const PIANO = [
  { label: 'Year 1 Fall', items: ['MUSP109A:2', 'MUSC150', '#mus-ba-ens:1', 'MUSC099', 'ENGL101', '#arhu-158', '@DSHS+SCIS'] },
  { label: 'Year 1 Spring', items: ['MUSP110A:2', 'MUSC151', '#mus-ba-ens:1', 'MUSC099', '#mus-ba-elec-p:1', '@FSMA', '@FSOC'] },
  { label: 'Year 2 Fall', items: ['MUSP207A:2', 'MUSC250', 'MUSC260', '#mus-ba-ens:1', 'MUSC099', '#arhu-global', '@DSNS'] },
  { label: 'Year 2 Spring', items: ['MUSP208A:2', 'MUSC251', 'MUSC360', '#mus-ba-ens:1', 'MUSC099', '#arhu-global', '@DSSP'] },
  { label: 'Year 3 Fall', items: ['MUSP305A:2', '#mus-ba-ens:1', 'MUSC361', '@DSNL:4', '~3:upper', '~3:upper'] },
  { label: 'Year 3 Spring', items: ['MUSC450', '@FSAR', '@DSHU+SCIS', '@DSHS+DVUP|DVCC', '~3:upper'] },
  { label: 'Year 4 Fall', items: ['#mus-ba-elec-p', '#mus-ba-elec-p', '@DSSP', '~3:upper', '~3:upper'] },
  { label: 'Year 4 Spring', items: ['#mus-ba-elec-p', '@FSPW', '~3', '~3', '~2:upper'] },
];

// Strings
const STRINGS = [
  { label: 'Year 1 Fall', items: ['#mus-ba-lessons:2', 'MUSC102', 'MUSC099', 'MUSC150', '#mus-ba-ens:1', '#arhu-158', 'ENGL101'] },
  { label: 'Year 1 Spring', items: ['#mus-ba-lessons:2', 'MUSC103', 'MUSC099', 'MUSC151', '#mus-ba-ens:1', '@FSMA', '@DSNL:4'] },
  { label: 'Year 2 Fall', items: ['#mus-ba-lessons:2', '#mus-ba-ens:1', 'MUSC250', 'MUSC260', 'MUSC099', '@FSOC', '@DSNS'] },
  { label: 'Year 2 Spring', items: ['#mus-ba-lessons:2', '#mus-ba-ens:1', 'MUSC251', 'MUSC360', 'MUSC099', '@DSHU+SCIS', '@DSSP'] },
  { label: 'Year 3 Fall', items: ['#mus-ba-lessons:2', '#mus-ba-ens:1', 'MUSC361', '#arhu-global', '@DSHS+SCIS', '~3:upper'] },
  { label: 'Year 3 Spring', items: ['#mus-ba-elec', 'MUSC450', '@FSAR', '#arhu-global', '@DSHS+DVUP|DVCC'] },
  { label: 'Year 4 Fall', items: ['#mus-ba-elec', '@DSSP', '~3:upper', '~3:upper', '~3:upper'] },
  { label: 'Year 4 Spring', items: ['@FSPW', '~3:upper', '~3:upper', '~1:upper', '~3', '~1'] },
];

// Voice
const VOICE = [
  { label: 'Year 1 Fall', items: ['MUSP109B:2', 'MUSC102', 'MUSC150', '#mus-ba-ens:1', 'MUSC099', '#arhu-158', 'ENGL101'] },
  { label: 'Year 1 Spring', items: ['MUSP110B:2', 'MUSC103', 'MUSC151', '#mus-ba-ens:1', 'MUSC099', '@FSMA', '@DSNL:4'] },
  { label: 'Year 2 Fall', items: ['MUSP207B:2', 'MUSC250', 'MUSC260', '#mus-ba-ens:1', 'MUSC099', '@FSOC', '@DSNS'] },
  { label: 'Year 2 Spring', items: ['MUSP208B:2', 'MUSC251', 'MUSC360', '#mus-ba-ens:1', 'MUSC099', '@DSHS+SCIS', '@DSSP'] },
  { label: 'Year 3 Fall', items: ['MUSP305B:2', '#mus-ba-ens:1', 'MUSC361', '#arhu-global', '@DSHS+DVUP|DVCC', '@DSHU+SCIS'] },
  { label: 'Year 3 Spring', items: ['#mus-ba-elec-v', 'MUSC450', '@FSAR', '#arhu-global', '~2:upper'] },
  { label: 'Year 4 Fall', items: ['#mus-ba-elec-v', '@DSSP', '~3:upper', '~3:upper', '~3:upper'] },
  { label: 'Year 4 Spring', items: ['@FSPW', '~3:upper', '~3:upper', '~3', '~3'] },
];

// Wind & Percussion
const WINDS = [
  { label: 'Year 1 Fall', items: ['#mus-ba-lessons:2', 'MUSC102', 'MUSC150', '#mus-ba-ens:1', 'MUSC099', '#arhu-158', 'ENGL101'] },
  { label: 'Year 1 Spring', items: ['#mus-ba-lessons:2', 'MUSC103', 'MUSC151', '#mus-ba-ens:1', 'MUSC099', '@FSMA', '@DSNL:4'] },
  { label: 'Year 2 Fall', items: ['#mus-ba-lessons:2', '#mus-ba-ens:1', 'MUSC250', 'MUSC260', 'MUSC099', '@FSOC', '@DSNS'] },
  { label: 'Year 2 Spring', items: ['#mus-ba-lessons:2', '#mus-ba-ens:1', 'MUSC251', 'MUSC360', 'MUSC099', '@DSHS+SCIS', '@DSSP'] },
  { label: 'Year 3 Fall', items: ['#mus-ba-lessons:2', '#mus-ba-ens:1', 'MUSC361', '#arhu-global', '@DSHS+DVUP|DVCC', '@DSHU+SCIS'] },
  { label: 'Year 3 Spring', items: ['#mus-ba-elec', 'MUSC450', '@FSAR', '#arhu-global', '~3:upper'] },
  { label: 'Year 4 Fall', items: ['#mus-ba-elec', '@DSSP', '~3:upper', '~3:upper', '~3:upper'] },
  { label: 'Year 4 Spring', items: ['@FSPW', '~3:upper', '~3:upper', '~1:upper', '~3', '~1'] },
];

export default {
  id: 'music-liberal-arts-program',
  name: 'Music (B.A.)',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['MUSC', 'MUSP'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Music Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'School of Music Academic Handbook 2026-2027, undergraduate policies', url: 'https://sites.google.com/umd.edu/som-academic-handbook26-27/part-ii-undergraduate-studies/academic-policies-for-all-undergraduate-degrees' },
    ARHU_SOURCE,
    { title: 'Music B.A. four-year plan, Jazz Studies (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1g8J24Bz68wwqpZDqN_O19lIzJwle4FkX/view?usp=drive_link' },
    { title: 'Music B.A. four-year plan, Piano (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1w2YlzMQT2kVfHveaxuIsWW0K2WCqseIL/view?usp=drive_link' },
    { title: 'Music B.A. four-year plan, Strings (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1YMxqNvmPxryb9_R0765_pYGFvMeSnxpS/view?usp=drive_link' },
    { title: 'Music B.A. four-year plan, Voice (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1K6l4dzfqSSkBtQ18uhr6HpPY__Xjw1mP/view?usp=drive_link' },
    { title: 'Music B.A. four-year plan, Wind & Percussion (School of Music, Google Drive)', url: 'https://drive.google.com/file/d/1DDiNX6QWhGPlxsxE_YJGaGBlvgbAQms2/view?usp=drive_link' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  repeatable: ['MUSC229*', 'MUSC329*', 'MUSC099'],
  options: [
    { id: 'jazz', name: 'Jazz Studies', sample: JAZZ, sampleCredits: 120 },
    { id: 'piano', name: 'Piano', sample: PIANO, sampleCredits: 120 },
    { id: 'strings', name: 'Strings', default: true },
    { id: 'voice', name: 'Voice', sample: VOICE, sampleCredits: 120 },
    { id: 'winds', name: 'Wind & Percussion', sample: WINDS, sampleCredits: 120 },
  ],

  groups: [
    arhu158,
    arhuGlobal,
    {
      id: 'mus-ba-lessons', title: 'Private lessons (five semesters)', kind: 'all', minGrade: 'C-',
      items: ['MUSP109*', 'MUSP110*', 'MUSP207*', 'MUSP208*', 'MUSP305*'],
      note: '2 credits each, with your studio teacher; the letter is your instrument. A recital usually isn’t required for the B.A. Lessons aren’t on Testudo’s schedule; the School of Music arranges them.',
    },
    {
      id: 'mus-ba-ens', title: 'Ensemble (five semesters)', kind: 'pick', count: 5, minGrade: 'C-', from: ['MUSC229*', 'MUSC329*'],
      note: 'One ensemble a semester, 1 credit each: MUSC229 (orchestras, bands, jazz) for instrumentalists, MUSC329 (choirs) for singers; the Piano plan uses MUSC329. Your placement depends on auditions. Two credits of large ensemble are due by the end of your second semester.',
    },
    { id: 'mus-ba-099', title: 'Performance Attendance (four semesters)', kind: 'pick', count: 4, from: ['MUSC099'], note: 'MUSC099, 0 credits, in each of your first four semesters.' },
    { id: 'mus-ba-theory', title: 'Music theory', kind: 'all', minGrade: 'C-', items: ['MUSC150', 'MUSC151', 'MUSC250', 'MUSC251'] },
    { id: 'mus-ba-hist', title: 'Music history and global music', kind: 'all', minGrade: 'C-', items: ['MUSC260', 'MUSC360', 'MUSC361'] },
    { id: 'mus-ba-piano', title: 'Class piano', kind: 'all', option: ['jazz', 'strings', 'voice', 'winds'], minGrade: 'C-', items: ['MUSC102|MUSC102B', 'MUSC103'] },
    { id: 'mus-ba-form', title: 'Musical Form', kind: 'all', option: ['piano', 'strings', 'voice', 'winds'], minGrade: 'C-', items: ['MUSC450'] },
    { id: 'mus-ba-jazz', title: 'Theory of Jazz', kind: 'all', option: 'jazz', minGrade: 'C-', items: ['MUSC455'], note: 'The Jazz Studies plan takes MUSC455 where the others take MUSC450.' },
    {
      id: 'mus-ba-elec', title: 'Music electives, 300-400 level (6 credits)', kind: 'pick', credits: 6, option: ['jazz', 'strings', 'winds'], minGrade: 'C-',
      from: ['MUSC3xx', 'MUSC4xx'], exclude: NOT_ELECTIVE,
      note: 'The Jazz Studies plan uses MUSC436 (Jazz: Then and Now) and MUSC453 (Jazz Improvisation I) here.',
    },
    {
      id: 'mus-ba-elec-v', title: 'Music electives (6 credits)', kind: 'pick', credits: 6, option: 'voice', minGrade: 'C-',
      from: ['MUSC1xx', 'MUSC2xx', 'MUSC3xx', 'MUSC4xx'], exclude: NOT_ELECTIVE,
      note: 'The Voice plan has one at any level and one at the 300-400 level.',
    },
    {
      id: 'mus-ba-elec-p', title: 'Music electives (10 credits)', kind: 'pick', credits: 10, option: 'piano', minGrade: 'C-',
      from: ['MUSC1xx', 'MUSC2xx', 'MUSC3xx', 'MUSC4xx'], exclude: NOT_ELECTIVE,
      note: 'Piano majors skip class piano, so the plan has 4 extra elective credits: 1 and 3 and 3 at any level, and 3 at the 300-400 level.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['#mus-ba-lessons', '#mus-ba-ens'], note: `Benchmark 1: 4 credits of lessons and 2 credits of large ensemble. ${BENCH}` },
    { by: 60, minGrade: 'C-', items: ['MUSC150', 'MUSC151'], note: `Benchmark 2. ${BENCH}` },
    { by: 90, minGrade: 'C-', items: ['MUSC250', 'MUSC251'], note: `Benchmark 3. ${BENCH}` },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'No grade below C- counts toward the major, and you need a 2.0 average across the major. Admission is by audition.' },
  ],

  sample: STRINGS,
};
