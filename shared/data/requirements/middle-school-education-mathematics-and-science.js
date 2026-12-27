// Middle School Education: Mathematics and Science, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog
// and the College of Education's four-year plan (PDF, August 2025), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plan's "MATH 312 or 314" appears twice (Year 3 Fall and Year 4 Fall); the catalog requires both, so the
// sample takes MATH312 first. Its Science Sequence VI is an elective the catalog doesn't name. The catalog lists the
// 1-credit professional seminar as TLPL478 with no section; Testudo only has lettered sections, so it's a slot.
// The plan has two Humanities slots; TLPL250 counts for one, so the Year 1 Spring slot is a free elective here
// (if you take TLPL360 instead, take a second Humanities course there).
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/teaching-learning-policy-leadership/middle-school-education-major/';
const PLAN = 'https://education.umd.edu/sites/default/files/uploads/2025/09/Middle%20School%204%20Year%20Major%20Bench_%202508_ud.pdf';

export default {
  id: 'middle-school-education-mathematics-and-science',
  name: 'Middle School Education: Mathematics and Science',
  degree: 'B.S.',
  college: 'EDUC',
  subjects: ['TLPL'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Middle School Education: Mathematics and Science Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Middle School Education four-year plan (PDF)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 120,
  unverified: Object.fromEntries(['TLPL478'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    {
      id: 'ms-sci', title: 'Science sequence', kind: 'all', minGrade: 'C-',
      items: ['PHYS115|PHYS121', 'AOSC200+AOSC201', 'CHEM131+CHEM132', 'GEOL100+GEOL110'],
    },
    {
      id: 'ms-bsci', title: 'One biology option', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['BSCI103', 'BSCI160+BSCI180', 'BSCI160+BSCI161', 'BSCI170+BSCI180', 'BSCI170+BSCI171'],
    },
    { id: 'ms-math', title: 'Mathematics for middle school teachers', kind: 'all', minGrade: 'C-', items: ['MATH212', 'MATH213', 'MATH214', 'MATH312', 'MATH314', 'MATH315'] },
    {
      id: 'ms-prepro', title: 'Pre-professional education courses', kind: 'all', minGrade: 'C-',
      items: ['TLPL101', 'TLPL102', 'TLPL250|TLPL360', 'TLPL252', 'EDHD413', 'EDHD436'],
      note: 'The plan says EDHD436 is offered in the spring of even years only.',
    },
    {
      id: 'ms-prof', title: 'Professional education courses', kind: 'all', minGrade: 'C-',
      items: ['TLPL413', 'EDSP401', 'TLPL420', 'TLPL423', 'TLPL424', 'TLPL441', 'TLPL481', 'TLPL479E', 'TLPL489E', 'TLPL300'],
      note: 'Admission to teacher education comes first. The 12-credit student teaching (TLPL489E) is in the last semester.',
    },
    { id: 'ms-478', title: 'Professional seminar (TLPL478, 1 credit)', kind: 'all', minGrade: 'C-', items: ['TLPL478'], note: 'Testudo lists TLPL478 only by lettered section; ask your advisor which one.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'For Professional Writing, any approved course counts, but the catalog recommends ENGL398L.' },
    { type: 'note', text: 'A 2.75 GPA after admission to teacher education, and satisfactory evaluations on the College of Education Foundational Competencies.' },
  ],

  // The college's plan: 120 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'PHYS115', '@DSHU+SCIS', 'TLPL101', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['MATH212', 'AOSC200+AOSC201', '~3', '@DSHS+DVUP', 'TLPL102'] },
    { label: 'Year 2 Fall', items: ['MATH213', 'CHEM131+CHEM132', 'TLPL250|TLPL360', '@FSOC', '@DSSP'] },
    { label: 'Year 2 Spring', items: ['TLPL252', 'MATH214', 'BSCI160+BSCI180', '@FSAR', 'EDHD436'] },
    { label: 'Year 3 Fall', items: ['TLPL413', 'GEOL100+GEOL110', 'EDHD413', 'EDSP401', 'MATH312'] },
    { label: 'Year 3 Spring', items: ['MATH315', 'TLPL441', '~3', '@FSPW'] },
    { label: 'Year 4 Fall', items: ['TLPL420', 'TLPL423', 'TLPL481', 'TLPL479E', '#ms-478:1', 'MATH314'] },
    { label: 'Year 4 Spring', items: ['TLPL489E', 'TLPL424', 'TLPL300'] },
  ],
};
