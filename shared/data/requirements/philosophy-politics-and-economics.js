// Philosophy, Politics, and Economics, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the major and the
// College of Arts and Humanities pages) and the department's sample four-year plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The HIST special-topics numbers (HIST319, 329, 339, 419, 428) are always offered with a topic letter, so any topic
// counts (HIST319*). The plan names no I-series or diversity courses; its Year 1 Spring electives carry them here.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/philosophy/philosophy-politics-economics-major/';
const [arhu158, arhuGlobal] = arhuGroups();

export default {
  id: 'philosophy-politics-and-economics',
  name: 'Philosophy, Politics, and Economics',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['PHPE'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Philosophy, Politics, and Economics Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Philosophy, Politics, and Economics sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1GLntl2I-ebb7jVOIAnhkCy1F2Jvd5530/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  unverified: Object.fromEntries(['AASP499'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    arhu158,
    arhuGlobal,
    { id: 'ppe-foundations', title: 'Disciplinary foundations', kind: 'all', minGrade: 'C-', items: ['ECON200', 'ECON201', 'GVPT170', 'PHIL140', 'PHIL245', 'PLCY100'] },
    { id: 'ppe-core', title: 'Core sequence', kind: 'all', minGrade: 'C-', items: ['PHPE400', 'PHPE401', 'PHPE402'] },
    {
      id: 'ppe-electives', title: 'Four electives (12 credits)', kind: 'pick', count: 4, credits: 12, minGrade: 'C-',
      from: ['PHPE3xx', 'PHPE4xx', 'AASP301', 'AASP314', 'AASP499', 'BMGT468Y', 'COMM330', 'COMM458', 'COMM469', 'ECON311', 'ECON312',
        'GVPT409I', 'GVPT439A', 'HIST319*', 'HIST326', 'HIST328L', 'HIST329*', 'HIST339*', 'HIST415', 'HIST419*', 'HIST428*', 'HIST450',
        'HIST451', 'PHIL341', 'PHIL344', 'PHIL347', 'PHIL440', 'PHIL445', 'PHIL446', 'WGSS302', 'WMST400'],
      exclude: ['PHPE400', 'PHPE401', 'PHPE402'],
      note: 'You can petition the Program Director to count another 300-level or higher course.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 average across them.' },
  ],

  // The department's plan (3 per course, 4 for the lab science).
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@FSOC', 'GVPT170', '#arhu-158'] },
    { label: 'Year 1 Spring', items: ['@SCIS+DVUP', '@SCIS+DVUP', '@FSAR', 'PHIL140', '~3'] },
    { label: 'Year 2 Fall', items: ['@DSNS', '~3', 'ECON200', 'PLCY100', '#arhu-global'] },
    { label: 'Year 2 Spring', items: ['@DSNL:4', '@DSSP', 'ECON201', 'PHIL245', '#arhu-global'] },
    { label: 'Year 3 Fall', items: ['PHPE400', '#ppe-electives', '~3', '~3:upper', '~3:upper'] },
    { label: 'Year 3 Spring', items: ['~3', 'PHPE401', '#ppe-electives', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Fall', items: ['@FSPW', 'PHPE402', '#ppe-electives', '~3', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['@DSSP', '#ppe-electives', '~3', '~3', '~3'] },
  ],
};
