// Cinema and Media Studies, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the College of
// Arts and Humanities pages) and the college's two sample four-year plans (Critical Studies, Film Production), read
// Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The four core categories (film theories; documentary, animation and experimental; national and international
// cinemas; genres, auteurs and movements) come from pre-approved CINE course groups and a list the Cinema and Media
// Studies office keeps; the catalog doesn't say which course is in which, so those slots stay open.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/english-language-literature/cinema-media-studies-major/';
const LIST = 'the Cinema and Media Studies office’s list of courses in this category (pre-approved CINE courses and film electives)';
const CINE = ['CINE2xx', 'CINE3xx', 'CINE4xx'];
const NAMED = ['CINE245', 'CINE301', 'CINE302', 'CINE310', 'CINE376', 'CINE415', 'CINE499'];

export default {
  id: 'cinema-and-media-studies',
  name: 'Cinema and Media Studies',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['CINE'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Cinema and Media Studies Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Cinema and Media Studies sample four-year plan, Critical Studies (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1B9ifEzSZ_rtJDP-6P0b5_D-AiNAAEmrw/view' },
    { title: 'Cinema and Media Studies sample four-year plan, Film Production (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1-dNgdkQ622vupRk-U2eRXNRcfAniVSk-/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  options: [
    { id: 'critical', name: 'Critical Studies track', default: true },
    {
      id: 'production', name: 'Film Production track',
      note: 'CINE310, CINE376, CINE415 and CINE499 plus two electives, in place of the Critical Studies track’s two extra core courses and four electives.',
      // The Film Production plan (121 credits with 3 per course and 4 for the lab science). Its Year 3 Spring line
      // "CINE Documentary, Animation, or CINE 415" reads as two courses, the documentary-category course and CINE415.
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', '#arhu-158', 'CINE245|ENGL245'] },
        { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS+DVUP', '@DSSP', '#cine-prod-electives'] },
        { label: 'Year 2 Fall', items: ['#arhu-global', '@FSOC', 'CINE301', 'CINE376', '~3'] },
        { label: 'Year 2 Spring', items: ['#arhu-global', '@DSHS+DVUP', '@DSSP', 'CINE302', 'CINE310'] },
        { label: 'Year 3 Fall', items: ['@DSNL:4', '#cine-genres', '#cine-prod-electives', '~3', '~3'] },
        { label: 'Year 3 Spring', items: ['@FSPW', '#cine-documentary', 'CINE415', '~3', '~3:upper'] },
        { label: 'Year 4 Fall', items: ['#cine-national', '~3:upper', '~3:upper', '~3:upper', '~3'] },
        { label: 'Year 4 Spring', items: ['#cine-theory', 'CINE499:3', '~3:upper', '~3', '~3'] },
      ],
    },
  ],

  groups: [
    ...arhuGroups(),
    // The major (39 credits)
    { id: 'cine-foundation', title: 'Foundation: CINE245 (or ENGL245), CINE301 and CINE302', kind: 'all', minGrade: 'C-', items: ['CINE245|ENGL245', 'CINE301', 'CINE302'], note: 'Take CINE245 before other 300-400 level CINE courses.' },
    { id: 'cine-theory', title: 'One course in film theories', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: LIST },
    { id: 'cine-documentary', title: 'One course in documentary, animation, experimental cinema or other visual media', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: LIST },
    { id: 'cine-national', title: 'National and international cinemas (Critical Studies: two courses)', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: LIST },
    { id: 'cine-genres', title: 'Genres, auteurs and movements (Critical Studies: two courses)', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: LIST },
    { id: 'cine-national-2', title: 'Critical Studies: a second national or international cinemas course', kind: 'pick', count: 1, minGrade: 'C-', option: 'critical', chooseFrom: LIST },
    { id: 'cine-genres-2', title: 'Critical Studies: a second genres, auteurs or movements course', kind: 'pick', count: 1, minGrade: 'C-', option: 'critical', chooseFrom: LIST },
    {
      id: 'cine-electives', title: 'Critical Studies: four Cinema and Media Studies electives', kind: 'pick', count: 4, credits: 12, minGrade: 'C-', option: 'critical',
      from: CINE, exclude: NAMED,
      note: 'Up to two at the 200 level. Two may come from other programs with the advisor’s approval. At least one track course at the 400 level.',
    },
    { id: 'cine-prod-core', title: 'Film Production: CINE310, CINE376, CINE415 and CINE499', kind: 'all', minGrade: 'C-', option: 'production', items: ['CINE310', 'CINE376', 'CINE415', 'CINE499'] },
    {
      id: 'cine-prod-electives', title: 'Film Production: two Cinema and Media Studies electives', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', option: 'production',
      from: CINE, exclude: NAMED,
      note: 'For example CINE315 and CINE317, or two courses in a similar area from other programs with the advisor’s approval. Up to two at the 200 level.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: '39 major credits: no more than 9 at the 200 level and at least 6 at the 400 level.' },
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The Critical Studies plan (121 credits with 3 per course and 4 for the lab science).
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS+SCIS', '#arhu-158', 'CINE245|ENGL245'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS+DVUP', '~3', '#cine-electives'] },
    { label: 'Year 2 Fall', items: ['@FSOC', '#arhu-global', 'CINE301', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['@DSSP', '#arhu-global', 'CINE302', '#cine-national', '~3'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', '~3', '~3', '#cine-national-2', '#cine-electives'] },
    { label: 'Year 3 Spring', items: ['@DSHS+DVUP', '@FSPW', '~3', '#cine-genres', '#cine-electives'] },
    { label: 'Year 4 Fall', items: ['@DSSP', '~3:upper', '~3:upper', '#cine-electives', '#cine-theory'] },
    { label: 'Year 4 Spring', items: ['~3', '~3', '~3', '#cine-genres-2', '#cine-documentary'] },
  ],
};
