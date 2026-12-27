// Global Health, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the School of Public Health's
// four-year plan (Box), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The world language, experiential learning and Global Health Options courses come from approved lists on the
// program's website (https://sph.umd.edu/gbhl-bs), which the catalog doesn't print, so those slots are left for you
// to fill. The plan's two language courses are 4 credits each.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/public-health/global-environmental-occupational-health/global-health-major/';
const PLAN = 'https://umd.box.com/s/whfrla0l8lmpz9t69w8vsr9ip0bg4x3h';
const SITE = 'https://sph.umd.edu/gbhl-bs';

export default {
  id: 'global-health',
  name: 'Global Health',
  degree: 'B.S.',
  college: 'SPHL',
  subjects: ['GBHL', 'SPHL', 'EPIB', 'HLSA', 'MIEH', 'HLTH'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Global Health Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Global Health four-year plan (School of Public Health)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    {
      id: 'gh-support', title: 'Global Health supporting courses', kind: 'all', minGrade: 'C-',
      items: ['BSCI170', 'BSCI180|BSCI171', 'BSCI213|BSCI223', 'NFSC100', 'GVPT200|GVPT282'],
      note: 'Students heading for allied health professions may take BSCI223 in place of BSCI213, but not both. You need math eligibility for MATH120 or higher.',
    },
    {
      id: 'gh-lang', title: 'Two levels of one world language', kind: 'pick', count: 2,
      chooseFrom: `two courses in the same language (approved list and exceptions: ${SITE})`, note: '6-12 credits.',
    },
    {
      id: 'gh-core', title: 'Global Health core (40 credits)', kind: 'all', minGrade: 'C-',
      items: ['GBHL200', 'GBHL210', 'SPHL100', 'FMSC110', 'HLTH230', 'ANTH210', 'EPIB301', 'EPIB315', 'ANTH310', 'GBHL310', 'MIEH321', 'HLSA320', 'INST420', 'GBHL497'],
      note: 'GBHL497 is the capstone.',
    },
    {
      id: 'gh-exp', title: 'Global Health experiential learning (two courses)', kind: 'pick', count: 2, minGrade: 'C-',
      chooseFrom: 'approved experiential learning courses, such as GBHL386 (internship, research, independent study or study abroad)',
      note: 'Two different courses of at least 3 credits each, approved by the program first. A course can’t count as both experiential learning and an option.',
    },
    {
      id: 'gh-options', title: 'Global Health Options (12 credits)', kind: 'pick', count: 4, minGrade: 'C-',
      chooseFrom: `the approved Global Health Options list (${SITE})`, note: 'Four 3-credit courses; at least two at the 300-400 level.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'If you take both GVPT200 and GVPT282, one counts as a supporting course and the other as an option.' },
  ],

  // The school's plan: 120 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['MATH113|MATH115', 'ENGL101', 'BSCI213', 'GBHL200', 'FMSC110', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['#gh-lang:4', '@FSOC', 'BSCI170', 'SPHL100', 'GBHL210'] },
    { label: 'Year 2 Fall', items: ['HLTH230', 'NFSC100', 'ANTH210', 'MIEH321', 'BSCI180', '@DSSP'] },
    { label: 'Year 2 Spring', items: ['EPIB301', '#gh-lang:4', 'ANTH310', 'GVPT200|GVPT282', 'GBHL310'] },
    { label: 'Year 3 Fall', items: ['#gh-options', 'EPIB315', 'HLSA320', '@FSPW', '#gh-exp'] },
    { label: 'Year 3 Spring', items: ['#gh-options', '#gh-exp', '@DSHU+SCIS', '@DSHU', '~1'] },
    { label: 'Year 4 Fall', items: ['INST420', '#gh-options', '~3', '~3', '~3'] },
    { label: 'Year 4 Spring', items: ['GBHL497', '#gh-options', '~3', '~3', '~3'] },
  ],
};
