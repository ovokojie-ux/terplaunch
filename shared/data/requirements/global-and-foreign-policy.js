// Global and Foreign Policy, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the School of Public
// Policy's plan of study, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The track elective lists, the approved global history courses and the language placement all live with the school
// and the language department, not in the catalog, so those slots stay open. GFPL203 and GFPL302 are taught for now
// as sections of PLCY203 and PLCY302 (the plan says so), and the plan names Global Movements as SLLC200 where the
// catalog says GLBC200; either code counts.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/public-policy/global-and-foreign-policy-major/';

export default {
  id: 'global-and-foreign-policy',
  name: 'Global and Foreign Policy',
  degree: 'B.A.',
  college: 'PLCY',
  subjects: ['GFPL', 'PLCY'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Global and Foreign Policy Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Global and Foreign Policy plans of study and checklist (School of Public Policy, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/1oAz8ucT3COXC655-u_TGp011rjzw1BD-6IPOw7njnhU/edit' },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['GFPL203', 'GFPL302'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    { id: 'gfpl-core', title: 'Core courses', kind: 'all', minGrade: 'C-', items: ['GFPL100', 'GFPL102', 'GFPL203|PLCY203', 'AREC345'] },
    { id: 'gfpl-pluralism', title: 'Pluralism and Global Policy', kind: 'pick', count: 1, minGrade: 'C-', from: ['GFPL302', 'PLCY302', 'GLBC200', 'SLLC200'], note: 'GFPL302 is taught for now as a section of PLCY302; ask an advisor which section.' },
    { id: 'gfpl-history', title: 'A global history course', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: 'the school’s approved list (ask your advisor)' },
    {
      id: 'gfpl-language', title: 'World language: two semesters in one language sequence', kind: 'pick', count: 2, credits: 6, minGrade: 'C-',
      chooseFrom: 'the language department’s placement exam: the course you place into and the next one in that language (for example SPAN103 then SPAN203)',
      note: 'Placing higher, AP or IB credit, or native proficiency can change this; an SLLC language advisor decides. Some languages are more than 3 credits a semester.',
    },
    { id: 'gfpl-stats', title: 'A statistics course', kind: 'pick', count: 1, minGrade: 'C-', from: ['BMGT230', 'CCJS200', 'QMMS251', 'PSYC200', 'SOCY201', 'STAT100'], note: 'You can petition for another statistics or research methods course.' },
    { id: 'gfpl-methods', title: 'PLCY200 and PLCY304', kind: 'all', minGrade: 'C-', items: ['PLCY200', 'PLCY304'] },
    {
      id: 'gfpl-anchor', title: 'Track anchor course', kind: 'pick', count: 1, minGrade: 'C-', from: ['GFPL371', 'GFPL372', 'PLCY301', 'AGNR301'],
      note: 'It picks your track: GFPL371 Security, Conflict, and Diplomacy; GFPL372 Human Security and Migration; PLCY301/AGNR301 Development and Sustainability. Take it within your first six semesters in the major.',
    },
    { id: 'gfpl-track', title: 'Two electives in your track', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', chooseFrom: 'the school’s list of electives for your track' },
    { id: 'gfpl-track-or-general', title: 'Two more track or general electives', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', chooseFrom: 'the school’s track and general elective lists' },
    { id: 'gfpl-experience', title: 'Experiential application', kind: 'pick', count: 1, minGrade: 'C-', from: ['PLCY400', 'PLCY309'], note: 'An approved study abroad program counts too.' },
  ],

  benchmarks: [
    { by: 30, items: ['GFPL100'], note: 'Within your first two semesters in the major.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or higher in every major course, and at least 15 major credits at the 300 level or higher.' },
  ],

  // The school's plan of study (its own credit counts, 120 in all). It shows one Scholarship in Practice course and
  // UMD requires two, so one of its Year 2 Fall electives is the second here.
  sample: [
    { label: 'Year 1 Fall', items: ['GFPL100', 'STAT100', '@DSHU+SCIS', 'PLCY200', '@DSNS'] },
    { label: 'Year 1 Spring', items: ['ENGL101', '@FSOC', '~3', 'GFPL102', '#gfpl-language'] },
    { label: 'Year 2 Fall', items: ['#gfpl-history', '#gfpl-language', '@DSSP', '~3', '~3'] },
    { label: 'Year 2 Spring', items: ['@DSNL:4', '@DSHU+DVUP', 'GFPL203|PLCY203', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['#gfpl-anchor', 'PLCY304', 'AREC345', '~3', '~3'] },
    { label: 'Year 3 Spring', items: ['#gfpl-pluralism', '#gfpl-track', '@DSSP', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['#gfpl-experience', '#gfpl-track', '@FSPW', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['#gfpl-track-or-general', '#gfpl-track-or-general', '~3', '~3', '~1'] },
  ],
};
