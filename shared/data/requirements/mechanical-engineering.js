// Mechanical Engineering, B.S. Copied by hand from the Clark School's and the department's own documents, read Dec 4, 2026.
// Format: see shared/data/requirements/index.js.
export default {
  id: 'mechanical-engineering',
  name: 'Mechanical Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['ENME'],
  effective: 'Fall 2026 graduation plan',
  sources: [
    { title: 'Mechanical Engineering requirements and graduation plan, updated Fall 2026 (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/mechanical_fall_2026_gradplan.pdf' },
    { title: 'B.S. in Mechanical Engineering, Department of Mechanical Engineering', url: 'https://me.umd.edu/academics/degrees/bs-in-mechanical-engineering' },
    { title: 'Concentration areas (technical elective ideas), Department of Mechanical Engineering', url: 'https://me.umd.edu/undergraduate/current-students/advising-support/concentration-areas' },
  ],
  totalCredits: 120,

  groups: [
    {
      id: 'me-basic-science', title: 'Basic sciences and math', kind: 'all',
      items: ['CHEM135|CHEM131+CHEM134', 'PHYS161', 'PHYS260+PHYS261', 'PHYS270+PHYS271', 'MATH140', 'MATH141', 'MATH241', 'MATH246'],
    },
    { id: 'me-eng-science', title: 'Engineering sciences', kind: 'all', items: ['ENES100', 'ENES102', 'ENES220', 'ENES221', 'ENES232'] },
    {
      id: 'me-core', title: 'Mechanical Engineering courses', kind: 'all',
      items: ['ENES200|ENEE200', 'ENME202', 'ENME272', 'ENME331', 'ENME332', 'ENME350', 'ENME351', 'ENME361', 'ENME371', 'ENME382', 'ENME392', 'ENME400', 'ENME462', 'ENME472'],
      note: 'ENES200 or ENEE200 also counts as a Humanities and a Big Question Gen Ed course.',
    },
    {
      id: 'me-tech', title: 'Three ENME 400-level technical electives', kind: 'pick', count: 3,
      from: ['ENME4xx'], exclude: ['ENME400', 'ENME462', 'ENME472'],
      concentrations: {
        'Design and Manufacturing': ['ENME406', 'ENME410', 'ENME416', 'ENME421', 'ENME465'],
        'Energy and the Environment': ['ENME423', 'ENME424', 'ENME430', 'ENME431', 'ENME432', 'ENME436'],
        'Robotics and Mechatronics': ['ENME444', 'ENME461', 'ENME476', 'ENME481'],
        'Automotive Design': ['ENME408', 'ENME454'],
        'Mechanics and Materials': ['ENME461', 'ENME476', 'ENME481'],
        'Thermal Fluid Science': ['ENME423', 'ENME424', 'ENME430', 'ENME431', 'ENME432', 'ENME436', 'ENME483', 'ENME484'],
        'Design and Reliability': ['ENME408', 'ENME410', 'ENME416', 'ENME421', 'ENME426', 'ENME440', 'ENME442', 'ENME444', 'ENME445', 'ENME467', 'ENME470', 'ENRE447'],
        'Electronic Product Design': ['ENME427', 'ENME464', 'ENME473'],
      },
      note: 'The department lists concentration areas as ideas, not requirements. ENME489 special topics change by semester.',
    },
    {
      id: 'me-tech-any', title: 'Two more technical electives (ENME 400-level, or another technical 400-level course your advisor approves)', kind: 'pick', count: 2,
      from: ['ENME4xx', '****4xx'], exclude: ['ENME400', 'ENME462', 'ENME472'], needsApproval: ['****4xx'],
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Your final 30 credits at UMD: 15 of them at the 300-400 level and 12 of them upper-level major courses.' },
    { type: 'note', text: '2.0 GPA in all degree requirements (major courses, basic sciences, engineering sciences, technical electives and Professional Writing).' },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules.' },
  ],

  // The Clark School's graduation plan (16 + 15 + 17 + 16 + 15 + 15 + 15 + 15 = 124 credits).
  // The plan's note says two Distributive Studies courses must be Big Question courses (ENES200/ENEE200 is one);
  // the +SCIS and +DV tags show one way to place the rest.
  sample: [
    { label: 'Year 1 Fall', items: ['ENES102|ENES100', 'MATH140', 'CHEM135', 'ENGL101', '@DSHS+SCIS'] },
    { label: 'Year 1 Spring', items: ['ENES100|ENES102', 'MATH141', 'PHYS161', 'ENME272', '@FSOC'] },
    { label: 'Year 2 Fall', items: ['ENES221', 'ENME202', 'MATH241', 'PHYS260+PHYS261', 'ENES200|ENEE200'] },
    { label: 'Year 2 Spring', items: ['ENES220', 'ENES232', 'MATH246', 'PHYS270+PHYS271', '@DSSP'] },
    { label: 'Year 3 Fall', items: ['ENME331', 'ENME350', 'ENME382', 'ENME392', '@any'] },
    { label: 'Year 3 Spring', items: ['ENME332|ENME400', 'ENME351', 'ENME361', 'ENME371', '@FSPW'] },
    { label: 'Year 4 Fall', items: ['ENME400|ENME332', 'ENME472', '#me-tech', '#me-tech', '@DSHS+DVUP'] },
    { label: 'Year 4 Spring', items: ['ENME462', '#me-tech', '#me-tech-any', '#me-tech-any', '@DSHU+DVUP|DVCC'] },
  ],
};
