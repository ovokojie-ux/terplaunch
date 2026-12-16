// Sociology, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the BSOS advising center's sample
// four-year plan, read Dec 16, 2026.
// Format: see shared/data/requirements/index.js.
//
// The two 400-level research courses come from a list the Sociology advising office keeps; it isn't in the catalog,
// so those slots stay open.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/behavioral-social-sciences/sociology/sociology-major/';
const MATH = 'MATH107|MATH111|MATH120|MATH140|STAT100';

export default {
  id: 'sociology',
  name: 'Sociology',
  degree: 'B.A.',
  college: 'BSOS',
  subjects: ['SOCY'],
  read: '2026-12-16',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Sociology Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'SOCY Major Checklist and Sample Four Year Plan (BSOS advising, Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/19q4rOaGZ0WmY2PDGFZ2vnVSE2NfwXy3dPAAA8FlxQNo/view' },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    {
      id: 'socy-foundation', title: 'Foundation courses', kind: 'all', minGrade: 'C-',
      items: [MATH, 'SOCY100', 'SOCY201', 'SOCY202', 'SOCY203', 'SOCY230', 'SOCY200|SOCY241|SOCY441'],
      note: 'Math: MATH107, MATH111, MATH120, MATH140 or STAT100. SOCY201 and SOCY202 are 4 credits each; SOCY201 needs MATH107 or higher with a C-.',
    },
    { id: 'socy-upper', title: 'One 300- or 400-level SOCY course', kind: 'pick', count: 1, minGrade: 'C-', from: ['SOCY3xx', 'SOCY4xx'] },
    { id: 'socy-400', title: 'One 400-level SOCY course', kind: 'pick', count: 1, minGrade: 'C-', from: ['SOCY4xx'] },
    {
      id: 'socy-research', title: 'Two 400-level SOCY research courses', kind: 'pick', count: 2, credits: 6, minGrade: 'C-',
      chooseFrom: 'the Sociology Undergraduate Advising Office’s list of methods and research courses (socy.umd.edu)',
      note: 'Take SOCY201 and SOCY202 first.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'At least 32 SOCY credits plus the math course. Finish 6 SOCY credits before your 300-400 level SOCY choices.' },
    { type: 'note', text: 'SOCY498 topics courses can count as 300-400 level choices; the advising office keeps the current list.' },
    { type: 'note', text: 'C- or higher in the math course and every major course, and a 2.0 GPA across them.' },
  ],

  // BSOS advising's plan (16 + 16 + 15 + 16 + 15 + 15 + 15 + 12 = 120 credits). Starred Gen Eds may double up; the
  // SCIS tags show one way to fit the two Big Question courses, which the plan doesn't list on their own.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', `${MATH}:3`, 'SOCY100', '@DSHU+SCIS', '~3', 'UNIV100|BSOS361:1'] },
    { label: 'Year 1 Spring', items: ['SOCY230', '@FSOC', '@DSNL:4', '@DSHS+SCIS', '~3'] },
    { label: 'Year 2 Fall', items: ['SOCY201:4', '@DSHU', '@DSSP', '~3', '~2'] },
    { label: 'Year 2 Spring', items: ['SOCY202:4', '@DSNS', '@DVUP|DVCC', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['SOCY203', '@DVUP', '~3', '~3', '~3'] },
    { label: 'Year 3 Spring', items: ['SOCY200|SOCY241|SOCY441', '@FSPW', '~3', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['#socy-upper', '#socy-research', '~3:upper', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['#socy-400', '#socy-research', '~3', '~3'] },
  ],
};
