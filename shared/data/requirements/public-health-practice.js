// Public Health Practice, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the School of Public
// Health's four-year plan (PDF, Fall 2026), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The health electives come from the department's pre-approved list, which the catalog doesn't print, so those slots
// are left for you to fill.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/public-health/behavioral-community-health/public-health-practice-major/';
const PLAN = 'https://sph.umd.edu/sites/default/files/2026-07/Public%20Health%20Practice%20Four%20Year%20Plan%20FA26.pdf';

export default {
  id: 'public-health-practice',
  name: 'Public Health Practice',
  degree: 'B.S.',
  college: 'SPHL',
  subjects: ['HLTH', 'SPHL', 'EPIB'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Public Health Practice Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Public Health Practice four-year plan, Fall 2026 (PDF)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    { id: 'php-core', title: 'Public and community health core', kind: 'all', minGrade: 'C-', items: ['SPHL100', 'HLTH124', 'EPIB301', 'EPIB315', 'HLTH306'] },
    { id: 'php-science', title: 'Public and community health foundational science', kind: 'all', minGrade: 'C-', items: ['BSCI170', 'BSCI180|BSCI171', 'HLTH212|BSCI201'] },
    { id: 'php-social', title: 'Social and behavioral public health', kind: 'all', minGrade: 'C-', items: ['HLTH200', 'HLTH230', 'HLTH364'] },
    { id: 'php-community', title: 'Community public health', kind: 'all', minGrade: 'C-', items: ['HLTH140', 'HLTH302', 'HLTH391'] },
    { id: 'php-elec', title: 'Health electives (12 credits)', kind: 'pick', count: 4, minGrade: 'C-', chooseFrom: 'the department’s pre-approved list of 3-credit health electives' },
    {
      id: 'php-prof', title: 'Professional preparation', kind: 'all', minGrade: 'C-', items: ['HLTH420', 'HLTH490', 'HLTH491'],
      note: 'HLTH491 is the 12-credit internship in your last semester.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
  ],

  // The school's plan: 120 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['@FSMA', 'HLTH140', 'SPHL100', 'HLTH124', 'UNIV100', '~3'] },
    { label: 'Year 1 Spring', items: ['ENGL101', 'BSCI170', '@DVUP', 'HLTH230', '~3', '~1'] },
    { label: 'Year 2 Fall', items: ['BSCI180', '@DSHU+SCIS', 'HLTH200', '@DVUP|DVCC', '#php-elec', '~3'] },
    { label: 'Year 2 Spring', items: ['HLTH306', '~3', 'EPIB301', '@DSSP', 'HLTH212'] },
    { label: 'Year 3 Fall', items: ['HLTH302', 'EPIB315', '@FSPW', 'HLTH420', '~3', '~1'] },
    { label: 'Year 3 Spring', items: ['@DSHS', '@DSHU+SCIS', '@DSHS', 'HLTH364', '#php-elec'] },
    { label: 'Year 4 Fall', items: ['HLTH391', 'HLTH490', '#php-elec', '#php-elec', '~3'] },
    { label: 'Year 4 Spring', items: ['HLTH491'] },
  ],
};
