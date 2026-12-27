// Elementary Education, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the College of
// Education's four-year plan (PDF), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog names the field experiences TLPL479B and TLPL479C; in Testudo those sections are secondary social
// studies and English. The plan's sections, TLPL479G (tutoring, fall) and TLPL479V (elementary internship, spring),
// match Testudo, so TerpLaunch follows the plan. TLPL478G and TLPL489G are each taken in two semesters, with
// different credits each time (478G: 1 in fall, 2 in spring; 489G: 2 in fall, 9 in spring). TerpLaunch counts a
// course once per plan, so the sample lists both in Year 4 Spring with the spring credits; the fall sections
// (3 credits) are in the internship note. The plan's starred slots (both lab sciences and the non-major Scholarship
// in Practice) also count for Big Question and diversity, as its footnote says. The plan schedules five of the six
// area-of-emphasis courses and only one diversity course; TerpLaunch puts the sixth emphasis course and a second
// diversity course in the summer after Year 2. It takes PSYC100 for the social science, since PSYC221 needs it.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/teaching-learning-policy-leadership/elementary-education-major/';
const PLAN = 'https://education.umd.edu/sites/default/files/uploads/inline-files/Elementary%20Education.pdf'; // version 04/13/2026

export default {
  id: 'elementary-education',
  name: 'Elementary Education',
  degree: 'B.S.',
  college: 'EDUC',
  subjects: ['TLPL'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Elementary Education Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Elementary Education four-year plan (PDF)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 126,

  groups: [
    { id: 'elem-gateway', title: 'Gateway: math for teachers', kind: 'all', minGrade: 'C-', items: ['MATH212', 'MATH213'], note: 'With the two lab sciences (see the notes), these must average a 2.7 GPA, with C- or better in each.' },
    { id: 'elem-gateway-251', title: 'Gateway: TLPL251 (B- or better)', kind: 'all', minGrade: 'B-', items: ['TLPL251'] },
    { id: 'elem-history', title: 'HIST200 (also counts for Gen Ed)', kind: 'all', minGrade: 'C-', items: ['HIST200'] },
    {
      id: 'elem-prepro', title: 'Other pre-professional requirements', kind: 'all', minGrade: 'C-',
      items: ['MATH214', 'TLPL340', 'SOCY230|PSYC221', 'TLPL250|TLPL360', 'EDHD411'],
    },
    {
      id: 'elem-socsci', title: 'One social science course (GVPT, GEOG, SOCY or PSYC)', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['GVPTxxx', 'GEOGxxx', 'SOCYxxx', 'PSYCxxx'], note: 'The catalog suggests GEOG100, GVPT170, PSYC100 or SOCY100.',
    },
    {
      id: 'elem-emphasis', title: 'Area of emphasis (18 credits)', kind: 'pick', credits: 18, minGrade: 'C-',
      chooseFrom: 'one area of emphasis: world language, literature, mathematics, science or social studies. The college’s Student Services Advising Office has each area’s course list',
    },
    {
      id: 'elem-prof', title: 'Professional education courses', kind: 'all', minGrade: 'C-',
      items: ['EDSP401', 'TLPL332', 'TLPL341', 'TLPL342', 'TLPL361', 'TLPL362', 'TLPL479G', 'TLPL479V'],
      note: 'Professional Semesters I and II, in order (fall, then spring). Admission to the program comes first.',
    },
    {
      id: 'elem-intern', title: 'Year-long internship', kind: 'all', minGrade: 'C-',
      items: ['TLPL300', 'TLPL312', 'TLPL321', 'TLPL343', 'TLPL344', 'TLPL446', 'TLPL478G', 'TLPL478I', 'TLPL489G'],
      note: 'Professional Semesters III (fall) and IV (spring). TLPL478G and TLPL489G are taken in both: 1 and 2 credits in the fall, 2 and 9 in the spring. TerpLaunch shows them once, in the spring, so add the fall sections (3 credits) in Professional Semester III. A passing Praxis II score comes before the internship.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['ENGL101'], minGrade: 'C-', note: 'Benchmark 1, by 30 credits: ENGL101 and MATH107 or a higher math (FSMA), with C- or better.' },
    { by: 60, items: ['MATH212', 'MATH213', 'TLPL251'], minGrade: 'C-', note: 'Gateway, by 60 credits: these and a physical and a biological science with lab, with a 2.70 GPA across the math and science, and B- or better in TLPL251. At 45 credits the college also checks for a 2.75 GPA and the FC/MCEE self-assessment.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'A biological science with lab and a physical science with lab (4 credits each) are gateway requirements, and also count for Gen Ed.' },
    { type: 'note', text: 'C- or better in every pre-professional and professional course, and a 2.75 GPA after admission to teacher education.' },
  ],

  // The college's plan, with the changes above: 126 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', 'MATH107', '@DSNL+SCIS:4', 'HIST200', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['@FSOC', 'MATH212', '@DSNL+SCIS:4', 'TLPL250|TLPL360', 'PSYC100'] },
    { label: 'Year 2 Fall', items: ['MATH213', 'PSYC221', '@FSAR', '#elem-emphasis', '#elem-emphasis'] },
    { label: 'Year 2 Spring', items: ['MATH214', 'TLPL251', 'TLPL340', '#elem-emphasis', '@DSSP+DVUP'] },
    { label: 'Summer after Year 2', items: ['#elem-emphasis', '@DVUP|DVCC'] },
    { label: 'Year 3 Fall', items: ['TLPL341', 'EDSP401', 'TLPL479G', 'EDHD411', '#elem-emphasis', '#elem-emphasis'] },
    { label: 'Year 3 Spring', items: ['TLPL332', 'TLPL361', 'TLPL362', 'TLPL342', 'TLPL479V', '@FSPW'] },
    { label: 'Year 4 Fall', items: ['TLPL312', 'TLPL321', 'TLPL446', 'TLPL343'] },
    { label: 'Year 4 Spring', items: ['TLPL300', 'TLPL478G', 'TLPL344', 'TLPL489G', 'TLPL478I'] },
  ],
};
