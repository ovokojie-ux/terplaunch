// Electrical Engineering, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the Clark School's
// graduation plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The 22 credits of EE electives (for students entering Fall 2024 or later) need Category A, B and C courses from
// the department's lists, which the catalog doesn't print, so those slots stay open; the rest are ENEE 4xx courses
// in the plan. Gen Ed: ENES100 counts as Scholarship in Practice and ENEE200 as Humanities and Big Question.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/electrical-and-computer/electrical-engineering-major/';
const ECE = 'the ECE department’s list for this category (see your advisor)';
const F_SUBJECTS = ['AMSC', 'BCHM', 'BIOE', 'BSCI', 'CHEM', 'CMSC', 'ENAE', 'ENCE', 'ENCH', 'ENEE', 'ENES', 'ENFP', 'ENMA', 'ENME', 'ENNU', 'ENRE', 'MATH', 'PHYS', 'STAT'];

export default {
  id: 'electrical-engineering',
  name: 'Electrical Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['ENEE'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Electrical Engineering Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Electrical Engineering graduation plan (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/electrical_fall_2026_gradplan.pdf' },
  ],
  totalCredits: 122,
  sampleCredits: 122,

  groups: [
    { id: 'ee-science', title: 'Math and science', kind: 'all', minGrade: 'C-', items: ['MATH140', 'MATH141', 'MATH241', 'CHEM135', 'PHYS161', 'PHYS260+PHYS261', 'PHYS270+PHYS271'] },
    {
      id: 'ee-core', title: 'Electrical Engineering courses', kind: 'all', minGrade: 'C-',
      items: ['ENEE101', 'ENEE140', 'ENEE150', 'ENES100', 'ENEE200', 'ENEE205', 'ENEE222', 'ENEE244', 'ENEE245', 'ENEE290', 'ENEE304', 'ENEE305', 'ENEE323', 'ENEE324', 'ENEE350', 'ENEE382'],
      note: 'ENEE101 and ENES100 go in different first-year semesters. ENEE140 (or its exemption exam or AP Computer Science) before ENEE150.',
    },
    { id: 'ee-a', title: 'EE elective, Category A: advanced theory and applications (3+ credits)', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: ECE },
    { id: 'ee-b', title: 'EE elective, Category B: an advanced laboratory (2+ credits)', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: ECE },
    { id: 'ee-c', title: 'EE elective, Category C: capstone design (3+ credits)', kind: 'pick', count: 1, minGrade: 'C-', chooseFrom: ECE },
    {
      id: 'ee-electives', title: 'More EE electives (14 credits, for 22 in all)', kind: 'pick', credits: 14, minGrade: 'C-', from: ['ENEE4xx'],
      note: 'From the department’s approved EE elective list. Up to 7 of the 22 credits can be approved non-ENEE courses that fit your area of interest. ENEE499 counts for Category A or B with approval, at most 5 credits (6 in the honors program).',
    },
    {
      id: 'ee-gentech', title: 'A general technical elective (3 credits)', kind: 'pick', count: 1, minGrade: 'C-',
      from: F_SUBJECTS.flatMap(s => [`${s}3xx`, `${s}4xx`]),
      note: 'Any 300-400 level course in these subjects that isn’t on the unacceptable list. A course in another subject can count with an application and the Associate Chair’s approval.',
    },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 122 },
    { type: 'note', text: 'C- or higher in every engineering, math and science course, and in their prerequisites.' },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules.' },
  ],

  // The Clark School's plan (15 + 16 + 15 + 17 + 16 + 15 + 14 + 14 = 122 credits). Its ENGL39x is the Professional
  // Writing course.
  sample: [
    { label: 'Year 1 Fall', items: ['CHEM135', 'ENEE140', 'ENEE101', 'MATH140', 'ENGL101'] },
    { label: 'Year 1 Spring', items: ['ENEE150', 'ENES100', 'MATH141', 'PHYS161', '@FSOC'] },
    { label: 'Year 2 Fall', items: ['ENEE290', 'ENEE244', 'MATH241', 'PHYS260+PHYS261'] },
    { label: 'Year 2 Spring', items: ['ENEE205', 'ENEE222', 'ENEE245', 'PHYS270+PHYS271', '@DSHS+SCIS'] },
    { label: 'Year 3 Fall', items: ['ENEE304', 'ENEE323', 'ENEE350', '#ee-gentech', '@DSHS+DVUP'] },
    { label: 'Year 3 Spring', items: ['ENEE200', 'ENEE305', 'ENEE324', 'ENEE382', '@DSHU+DVUP|DVCC'] },
    { label: 'Year 4 Fall', items: ['#ee-a', '#ee-b:2', '#ee-electives', '#ee-electives', '@DSSP'] },
    { label: 'Year 4 Spring', items: ['#ee-c', '#ee-electives', '#ee-electives', '#ee-electives:2', '@FSPW'] },
  ],
};
