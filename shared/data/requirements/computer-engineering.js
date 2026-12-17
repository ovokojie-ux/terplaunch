// Computer Engineering, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the Clark School's
// graduation plan, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// The 26 credits of technical electives come in six categories. The catalog describes them but lists courses only for
// Category F's subjects; the department's lists (ECE website, Undergraduate Studies Office) fill the rest, so those
// slots stay open. Gen Ed: ENES100 counts as Scholarship in Practice and ENEE200 as Humanities and Big Question.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/engineering/electrical-and-computer/computer-engineering-major/';
const ECE = 'the ECE department’s list for this category (see your advisor)';
const FOUNDATION = ['CMSC412', 'ENEE447', 'CMSC330', 'CMSC351', 'ENEE303', 'ENEE322', 'ENEE350', 'ENEE446'];
const F_SUBJECTS = ['AMSC', 'BCHM', 'BIOE', 'BSCI', 'CHEM', 'CMSC', 'ENAE', 'ENCE', 'ENCH', 'ENEE', 'ENES', 'ENFP', 'ENMA', 'ENME', 'ENNU', 'ENRE', 'MATH', 'PHYS', 'STAT'];

export default {
  id: 'computer-engineering',
  name: 'Computer Engineering',
  degree: 'B.S.',
  college: 'ENGR',
  subjects: ['ENEE', 'CMSC'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Computer Engineering Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Computer Engineering graduation plan (Clark School PDF)', url: 'https://eng.umd.edu/sites/clark.umd.edu/files/resource_documents/computer_fall_2026_gradglan.pdf' },
  ],
  totalCredits: 129,
  sampleCredits: 129,

  groups: [
    { id: 'cpe-science', title: 'Math and science', kind: 'all', items: ['MATH140', 'MATH141', 'CHEM135', 'PHYS161', 'PHYS260+PHYS261'] },
    {
      id: 'cpe-core', title: 'Computer Engineering courses', kind: 'all',
      items: ['ENEE101', 'ENES100', 'CMSC131', 'CMSC132', 'CMSC216', 'CMSC250', 'CMSC330', 'CMSC351', 'ENEE200', 'ENEE205', 'ENEE222', 'ENEE244', 'ENEE245', 'ENEE290', 'ENEE350', 'ENEE446', 'ENEE304|ENEE322', 'ENEE324|STAT400', 'CMSC412|ENEE447'],
      note: 'ENEE101 and ENES100 go in different first-year semesters. CMSC131 before CMSC132 unless you have AP credit or pass the department’s exemption exam. Some Category C, D and E courses need ENEE324.',
    },
    { id: 'cpe-a', title: 'Category A: math and basic science electives (6 credits)', kind: 'pick', count: 2, credits: 6, chooseFrom: ECE },
    { id: 'cpe-b', title: 'Category B: computer science theory and applications (3 credits)', kind: 'pick', count: 1, from: ['CMSC4xx'], exclude: FOUNDATION, note: 'The plan takes a CMSC 4xx course.' },
    { id: 'cpe-c', title: 'Category C: electrical engineering theory and applications (6 credits)', kind: 'pick', count: 2, credits: 6, from: ['ENEE4xx'], exclude: FOUNDATION, note: 'Up to five credits of ENEE499 or ENEE499L can count here (six in the honors program).' },
    { id: 'cpe-d', title: 'Category D: an advanced laboratory (2 credits)', kind: 'pick', count: 1, chooseFrom: ECE, note: 'Two credits of ENEE499 can count, with approval.' },
    { id: 'cpe-e', title: 'Category E: capstone design (3 credits)', kind: 'pick', count: 1, chooseFrom: ECE },
    {
      id: 'cpe-f', title: 'Category F: a general technical elective (3 credits)', kind: 'pick', count: 1,
      from: F_SUBJECTS.flatMap(s => [`${s}3xx`, `${s}4xx`]), exclude: FOUNDATION,
      note: 'Any 300-400 level course in these subjects that isn’t on the unacceptable list. A course in another subject can count with an application and the Associate Chair’s approval.',
    },
    { id: 'cpe-extra', title: 'One more technical elective (3 credits)', kind: 'pick', count: 1, chooseFrom: 'any of Categories A-F (not a course you used for another category)' },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 129 },
    { type: 'note', text: 'A course counts for one technical elective category only, and the foundation courses (CMSC412, ENEE447, CMSC330, CMSC351, ENEE303, ENEE322, ENEE350, ENEE446) never count as technical electives.' },
    { type: 'note', text: 'Engineering is a Limited Enrollment Program; see lep.umd.edu and eng.umd.edu/services/academic-policies for the gateway rules.' },
  ],

  // The Clark School's plan (17 + 17 + 18 + 17 + 15 + 15 + 15 + 15 = 129 credits).
  sample: [
    { label: 'Year 1 Fall', items: ['CHEM135', 'CMSC131', 'ENEE101', 'MATH140', 'ENGL101'] },
    { label: 'Year 1 Spring', items: ['ENES100', 'CMSC132', 'PHYS161', 'MATH141', '@FSOC'] },
    { label: 'Year 2 Fall', items: ['ENEE244', 'ENEE290', 'PHYS260+PHYS261', 'CMSC250', '@DSHU+DVUP'] },
    { label: 'Year 2 Spring', items: ['ENEE222', 'ENEE205', 'CMSC216', 'ENEE245', '@DSHS+SCIS'] },
    { label: 'Year 3 Fall', items: ['ENEE200', 'ENEE304|ENEE322', 'ENEE350', 'CMSC330', '#cpe-a'] },
    { label: 'Year 3 Spring', items: ['ENEE324|STAT400', 'ENEE446', 'CMSC351', '#cpe-a', '@DSHS+DVUP|DVCC'] },
    { label: 'Year 4 Fall', items: ['#cpe-b', '#cpe-c', '#cpe-c', '#cpe-f', '@DSSP'] },
    { label: 'Year 4 Spring', items: ['#cpe-d:2', '#cpe-e', 'CMSC412|ENEE447', '#cpe-extra', '@FSPW'] },
  ],
};
