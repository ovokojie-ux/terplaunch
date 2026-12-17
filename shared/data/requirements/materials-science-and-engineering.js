// Materials Science and Engineering, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the Clark
// School's graduation plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog doesn't print the specialization or technical elective lists, so those slots stay open. The plan puts
// "ENMA312 or an upper-level science elective" in both Year 3 semesters; here that's ENMA312 (offered in spring) plus
// one upper-level science elective. Gen Ed: ENES100 counts as Scholarship in Practice and ENES200/ENEE200 as
// Humanities and Big Question.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/materials-science-engineering/materials-science-engineering-major/';
const ADVISOR = 'the department’s list for your specialization area (see your advisor)';

export default {
  id: 'materials-science-and-engineering',
  name: 'Materials Science and Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['ENMA'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Materials Science and Engineering Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Materials Science and Engineering graduation plan, Fall 2026 (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/materials_fall_2026_gradplan.pdf' },
  ],
  totalCredits: 123,
  sampleCredits: 124,
  unverified: Object.fromEntries(['ENMA457'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),

  groups: [
    {
      id: 'mse-science', title: 'Math and science', kind: 'all', minGrade: 'C-',
      items: ['MATH140', 'MATH141', 'MATH241', 'MATH246', 'CHEM135', 'CHEM136', 'PHYS161', 'PHYS260+PHYS261', 'PHYS270+PHYS271', 'CHEM231+CHEM232|CHEM481'],
      note: 'CHEM231 with CHEM232 is required if you focus on polymers or biomaterials; otherwise CHEM481 works too.',
    },
    { id: 'mse-eng', title: 'Engineering sciences', kind: 'all', minGrade: 'C-', items: ['ENES100', 'ENES200|ENEE200'] },
    {
      id: 'mse-core', title: 'Materials Science and Engineering courses', kind: 'all', minGrade: 'C-',
      items: ['ENMA165', 'ENMA180', 'ENMA300', 'ENMA301', 'ENMA312', 'ENMA441', 'ENMA460', 'ENMA461', 'ENMA465', 'ENMA470', 'ENMA471', 'ENMA487', 'ENMA490'],
    },
    // ENMA457 is in the 2026-2027 catalog but not in Testudo or PlanetTerp, so it's its own requirement and the plan
    // points at it without naming a code we can't check.
    { id: 'mse-new-enma457', title: 'ENMA457 (4 credits; required, in the 2026-2027 catalog)', kind: 'all', minGrade: 'C-', items: ['ENMA457'] },
    { id: 'mse-science-elective', title: 'An upper-level science elective (3 credits)', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: 'a 300-400 level science course (ask your advisor)' },
    { id: 'mse-specialization', title: 'Specialization electives (15 credits)', kind: 'pick', count: 5, credits: 15, minGrade: 'C-', chooseFrom: ADVISOR },
    { id: 'mse-tech', title: 'Technical electives (6 credits, 300 level or above)', kind: 'pick', count: 2, credits: 6, minGrade: 'C-', chooseFrom: 'a 300-400 level technical course (ask your advisor)' },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 123 },
    { type: 'note', text: 'C- or better in every course in the major, including chemistry and physics. You meet with three different faculty mentors (about once a semester, usually in Years 2 and 3) to choose a specialization area.' },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules.' },
  ],

  // The Clark School's Fall 2026 plan, with CHEM231 and CHEM232 (15 + 16 + 14 + 17 + 16 + 15 + 16 + 15 = 124 credits;
  // 123 with CHEM481).
  sample: [
    { label: 'Year 1 Fall', items: ['ENES100', 'MATH140', 'CHEM135', 'CHEM136', 'ENGL101', 'ENMA180'] },
    { label: 'Year 1 Spring', items: ['ENMA165', 'MATH141', 'PHYS161', '@DSHS+SCIS', '@FSOC'] },
    { label: 'Year 2 Fall', items: ['MATH241', 'PHYS260+PHYS261', 'ENMA300', 'ENES200|ENEE200'] },
    { label: 'Year 2 Spring', items: ['MATH246', 'PHYS270+PHYS271', 'ENMA301', 'CHEM231+CHEM232|CHEM481', '@DSHS+DVUP'] },
    { label: 'Year 3 Fall', items: ['#mse-science-elective', '#mse-new-enma457:4', 'ENMA460', '#mse-specialization', '@DSSP'] },
    { label: 'Year 3 Spring', items: ['ENMA312', 'ENMA461', 'ENMA465', 'ENMA470', '#mse-specialization'] },
    { label: 'Year 4 Fall', items: ['ENMA441', 'ENMA471', 'ENMA487', '#mse-specialization', '#mse-tech', '@FSPW'] },
    { label: 'Year 4 Spring', items: ['ENMA490', '#mse-specialization', '#mse-specialization', '#mse-tech', '@DSHU+DVUP|DVCC'] },
  ],
};
