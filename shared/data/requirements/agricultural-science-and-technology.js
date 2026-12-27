// Agricultural Science and Technology, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the
// department's graduation plans (Google Sheets, "Sample Graduation Plan" tabs), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// Plans exist for Agronomy, Environmental Horticulture and Agricultural and Extension Education (Extension/Industry).
// Where a plan and the catalog disagree, the catalog wins, and the option's note says what changed:
//   Agronomy: the plan has two AGST/PLSC restricted electives; the catalog asks for three, so one elective becomes
//     the third. AGST400 + AGST401 are 4 credits (the plan counts 3), so the plan's 122 is 123.
//   Environmental Horticulture: the plan counts ENST200 as 1 credit and PLSC433 as 3; they're 4 and 4. TerpLaunch
//     drops one free elective, so the plan's 121 is 122.
//   Extension/Industry: the plan lists two animal management courses and no ANSC255, which the catalog requires;
//     the second becomes ANSC255. It lists BSCI131 where the catalog lists BSCI121 (the catalog's code is used).
//   Teaching Certificate: no plan is posted. TerpLaunch laid it out from the Extension/Industry plan with the
//     teaching courses, and student teaching in the last semester (the option's note says so).
// Course codes the catalog names that aren't in Testudo or PlanetTerp are kept as one-course groups, so the plan
// leaves the slot open with the code shown.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/agriculture-natural-resources/plant-sciences-landscape-architecture/agricultural-science-technology-major/';
const sheet = id => `https://docs.google.com/spreadsheets/d/${id}/edit?usp=sharing`;
const ADVISOR = 'Chosen with your academic advisor.';

const ANIMAL_MGMT = ['ANSC220', 'ANSC232', 'ANSC242', 'ANSC245', 'ANSC255', 'ANSC262', 'ANSC282'];
const AEE = ['teaching', 'extension'];
const one = (id, code, what, option) => ({ id, title: `${code} (${what})`, kind: 'all', items: [code], ...(option ? { option } : {}), minGrade: 'C-' });

// Agronomy plan: 14 + 16 + 15 + 16 + 15 + 16 + 16 + 15 = 123 credits.
const AGRONOMY = [
  { label: 'Year 1 Fall', items: ['ANSC101+ANSC103', 'MATH115', 'PLSC112+PLSC113', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['BSCI160', 'CHEM131+CHEM132', 'ENGL101', '@DSHU+SCIS', '~3'] },
  { label: 'Year 2 Fall', items: ['#agst-animal-mgmt', 'BSCI180', 'PLSC201+PLSC206', 'ENST200', 'PLSC389'] },
  { label: 'Year 2 Spring', items: ['#agst-agr-aps', 'BSCI337', 'AGST275', '@DSHS+DVUP', '@FSAR'] },
  { label: 'Year 3 Fall', items: ['PLSC453', '@FSPW', '#agst-agr-multi', '@DSHU+SCIS', '#agst-agr-ap'] },
  { label: 'Year 3 Spring', items: ['#agst-agr-business', 'AGST400+AGST401', '@DSHS', '@DVCC', '~3'] },
  { label: 'Year 4 Fall', items: ['PLSC420', '~3', '#agst-agr-ap', '#agst-agr-enst', 'AREC306'] },
  { label: 'Year 4 Spring', items: ['PLSC460', '@any', '#agst-agr-ap', '~3', '~3'] },
];

// Environmental Horticulture plan: 15 + 15 + 17 + 15 + 15 + 16 + 17 + 15 = 125, less one free elective = 122.
const HORTICULTURE = [
  { label: 'Year 1 Fall', items: ['MATH115', 'BSCI170', 'ENGL101', '@FSOC', '@DSHU+SCIS'] },
  { label: 'Year 1 Spring', items: ['CHEM131+CHEM132', 'PLSC110+PLSC111', '@DSHU+SCIS', '@FSAR', 'BSCI180'] },
  { label: 'Year 2 Fall', items: ['AREC250', 'PLSC201+PLSC206', 'ENST200', '#agst-hort-intro', '@DSHS+DVUP'] },
  { label: 'Year 2 Spring', items: ['#agst-hort-business', 'PLSC271', '#agst-hort-lower', 'AGST275', '@FSPW'] },
  { label: 'Year 3 Fall', items: ['PLSC389', '#agst-hort-lower', '@DSSP', '@DVCC', '@any'] },
  { label: 'Year 3 Spring', items: ['BSCI337', '#agst-hort-upper', '@any', '@any', '~3'] },
  { label: 'Year 4 Fall', items: ['PLSC420', 'PLSC433', 'PLSC453', '@any', '~3'] },
  { label: 'Year 4 Spring', items: ['PLSC460', '#agst-hort-plsc432:3', '#agst-hort-upper', '@any'] },
];

// Extension/Industry plan: 15 + 15 + 14 + 14 + 15 + 16 + 16 + 17 = 122 credits.
const EXTENSION = [
  { label: 'Year 1 Fall', items: ['ANSC101+ANSC103', 'MATH113', 'PLSC112+PLSC113', 'TLPL101', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['BSCI160', 'CHEM131+CHEM132', 'ENGL101', 'TLPL102', '#agst-ext-animal'] },
  { label: 'Year 2 Fall', items: ['ANSC255', 'PLSC115', 'PLSC201+PLSC206', 'INAG252', 'BSCI180'] },
  { label: 'Year 2 Spring', items: ['#agst-ext-bsci121:2', 'INAG235', 'AGST275', 'TLPL414', '#agst-ext-restricted'] },
  { label: 'Year 3 Fall', items: ['PLSC453', '@FSPW', 'AREC250', 'TLPL401', '@DSHU+SCIS'] },
  { label: 'Year 3 Spring', items: ['@DSHU', 'PLSC471', '#agst-ext-restricted', 'ENST200', '@FSAR'] },
  { label: 'Year 4 Fall', items: ['PLSC420', '#agst-ext-agst489:3', 'AGST440', '@DVUP', '~3'] },
  { label: 'Year 4 Spring', items: ['AGST442', '#agst-ext-second', 'INAG250', 'BSCI337', '~3'] },
];

// Teaching Certificate (TerpLaunch's layout): 15 + 15 + 14 + 16 + 15 + 16 + 17 + 15 = 123 credits.
const TEACHING = [
  { label: 'Year 1 Fall', items: ['ANSC101+ANSC103', 'MATH113', 'PLSC112+PLSC113', 'TLPL101', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['BSCI160', 'CHEM131+CHEM132', 'ENGL101', 'TLPL102', '#agst-teach-animal'] },
  { label: 'Year 2 Fall', items: ['PLSC115', 'PLSC201+PLSC206', 'BSCI180', 'AREC250', '@DSHU+SCIS'] },
  { label: 'Year 2 Spring', items: ['INAG235', 'AGST275', 'TLPL414', 'BSCI337', '@FSAR'] },
  { label: 'Year 3 Fall', items: ['PLSC453', '@FSPW', 'TLPL401', 'EDHD426', '@DSHU'] },
  { label: 'Year 3 Spring', items: ['ENST200', 'PLSC471', 'TLPL415', 'TLPL425', '@DVUP'] },
  { label: 'Year 4 Fall', items: ['PLSC420', 'AGST440', 'AGST442', 'TLPL481', 'INAG250'] },
  { label: 'Year 4 Spring', items: ['#agst-teach-tlpl478:2', '#agst-teach-tlpl479:1', 'TLPL489:12'] },
];

export default {
  id: 'agricultural-science-and-technology',
  name: 'Agricultural Science and Technology',
  degree: 'B.S.',
  college: 'AGNR',
  subjects: ['AGST', 'PLSC'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Agricultural Science and Technology Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'AGST Agronomy graduation plan (department Google Sheet)', url: sheet('1-DbbY_MA-NuVX5GksfmHSLffgGnmI9vAuX4iWsUtkao') },
    { title: 'AGST Environmental Horticulture graduation plan (department Google Sheet)', url: sheet('1bGCgneLv2RcoVZ73gKqK-5F3shgjjPoSf4B46kU_0cY') },
    { title: 'AGST Agricultural and Extension Education, Extension/Industry graduation plan (department Google Sheet)', url: sheet('1nnfcBC-UenupLa2f5LIA8XZ4oxwmjgihYyttvWpEnJU') },
  ],
  totalCredits: 120,
  sampleCredits: 123,
  unverified: Object.fromEntries(['AGST489', 'TLPL478', 'TLPL488'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'agronomy', name: 'Agronomy', default: true, note: 'The department’s plan, with one free elective made the third AGST or PLSC restricted elective the catalog asks for.' },
    { id: 'horticulture', name: 'Environmental Horticulture', sample: HORTICULTURE, sampleCredits: 122, note: 'The department’s plan. It counts ENST200 as 1 credit and PLSC433 as 3 (both are 4), so TerpLaunch dropped one free elective.' },
    { id: 'extension', name: 'Agricultural and Extension Education: Extension/Industry', sample: EXTENSION, sampleCredits: 122, note: 'The department’s plan. It lists two animal management courses and no ANSC255, which the catalog requires, so one became ANSC255.' },
    { id: 'teaching', name: 'Agricultural and Extension Education: Teaching Certificate', sample: TEACHING, note: 'The department posts no plan for this track. TerpLaunch laid it out like the Extension/Industry plan, with the teaching courses and a full semester of student teaching (TLPL489) at the end. Check with your advisor and the College of Education about admission to the teacher-certification sequence.' },
  ],

  groups: [
    {
      id: 'agst-core', title: 'Major core', kind: 'all', minGrade: 'C-',
      items: ['CHEM131+CHEM132', 'CHEM231+CHEM232|AGST275|PLSC275', 'PLSC201', 'PLSC206', 'ENST200', 'BSCI337|BSCI487|BSCI497', 'PLSC420', 'PLSC453'],
      note: 'For organic chemistry, CHEM231 with CHEM232, or the one-semester AGST275 (the catalog lists it as PLSC275).',
    },

    // Agronomy
    {
      id: 'agst-agr-req', title: 'Agronomy: required courses', kind: 'all', option: 'agronomy', minGrade: 'C-',
      items: ['MATH115', 'BSCI160', 'BSCI180|BSCI161', 'PLSC112+PLSC113', 'ANSC101+ANSC103', 'AGST400', 'AGST401', 'AREC306', 'PLSC389', 'PLSC460'],
    },
    { id: 'agst-animal-mgmt', title: 'Agronomy: one animal management course', kind: 'pick', count: 1, credits: 3, option: 'agronomy', minGrade: 'C-', from: ANIMAL_MGMT },
    {
      id: 'agst-agr-aps', title: 'Agronomy: one 300-400 level AGST, PLSC or ANSC restricted elective', kind: 'pick', count: 1, credits: 3, option: 'agronomy', minGrade: 'C-',
      from: ['AGST3xx', 'AGST4xx', 'PLSC3xx', 'PLSC4xx', 'ANSC3xx', 'ANSC4xx'], exclude: ['AGST400', 'AGST401', 'PLSC389', 'PLSC399', 'PLSC420', 'PLSC453', 'PLSC460'],
      note: `${ADVISOR} The ANSC choice is any 300-400 level Animal and Avian Sciences course.`,
    },
    {
      id: 'agst-agr-ap', title: 'Agronomy: three 300-400 level AGST or PLSC restricted electives', kind: 'pick', count: 3, credits: 9, option: 'agronomy', minGrade: 'C-',
      from: ['AGST3xx', 'AGST4xx', 'PLSC3xx', 'PLSC4xx'], exclude: ['AGST400', 'AGST401', 'PLSC389', 'PLSC399', 'PLSC420', 'PLSC453', 'PLSC460'], note: ADVISOR,
    },
    {
      id: 'agst-agr-business', title: 'Agronomy: one 300-400 level AREC or BMGT restricted elective', kind: 'pick', count: 1, credits: 3, option: 'agronomy', minGrade: 'C-',
      from: ['AREC3xx', 'AREC4xx', 'BMGT3xx', 'BMGT4xx'], exclude: ['AREC306'], note: ADVISOR,
    },
    { id: 'agst-agr-enst', title: 'Agronomy: one 300-400 level ENST restricted elective', kind: 'pick', count: 1, credits: 3, option: 'agronomy', minGrade: 'C-', from: ['ENST3xx', 'ENST4xx'], note: ADVISOR },
    {
      id: 'agst-agr-multi', title: 'Agronomy: one multidiscipline restricted elective (education, computer science or policy)', kind: 'pick', count: 1, credits: 3, option: 'agronomy', minGrade: 'C-',
      chooseFrom: 'a 300-400 level education, computer science or policy course your academic advisor approves',
    },

    // Environmental Horticulture
    {
      id: 'agst-hort-req', title: 'Environmental Horticulture: required courses', kind: 'all', option: 'horticulture', minGrade: 'C-',
      items: ['MATH115', 'AREC250|ECON200', 'BSCI170', 'BSCI180|BSCI171', 'PLSC110+PLSC111', 'PLSC271', 'PLSC433', 'PLSC389|PLSC399', 'PLSC460'],
      note: 'PLSC399 counts in place of the PLSC389 internship only with your advisor’s approval.',
    },
    one('agst-hort-plsc432', 'PLSC432', 'Greenhouse Crop Production, required; offered in even years', 'horticulture'),
    {
      id: 'agst-hort-intro', title: 'Environmental Horticulture: one introductory course', kind: 'pick', count: 1, credits: 3, option: 'horticulture', minGrade: 'C-',
      from: ['ANSC101+ANSC103', 'BMGT110', 'BMGT160', 'BSCI126', 'GEOG110|GEOG330', 'GEOL120', 'INAG250', 'LARC151', 'LARC152', 'LARC160', 'LARC162', 'SPAN103'],
    },
    {
      id: 'agst-hort-lower', title: 'Environmental Horticulture: two lower-level restricted electives', kind: 'pick', count: 2, credits: 6, option: 'horticulture', minGrade: 'C-',
      from: ['AGST130', 'PLSC125', 'PLSC203', 'PLSC205', 'PLSC226', 'PLSC253', 'PLSC254', 'AOSC200+AOSC201'],
    },
    {
      id: 'agst-hort-business', title: 'Environmental Horticulture: one agricultural business, economics, management or marketing course', kind: 'pick', count: 1, credits: 3, option: 'horticulture', minGrade: 'C-',
      from: ['AREC306', 'AREC345', 'AREC365', 'PLSC251', 'BMGT2xx', 'BMGT3xx', 'BMGT4xx'], note: `${ADVISOR} A BMGT course must be 200-level or above.`,
    },
    {
      id: 'agst-hort-upper', title: 'Environmental Horticulture: two upper-level restricted electives', kind: 'pick', count: 2, credits: 6, option: 'horticulture', minGrade: 'C-',
      from: ['AGST333', 'AGST401', 'ENST411', 'LARC461', 'PLSC303', 'PLSC400', 'PLSC425', 'PLSC452', 'PLSC461', 'PLSC462', 'PLSC464', 'PLSC471'],
      note: 'Another 300-400 level AGST or PLSC course can count with your advisor’s approval.',
    },

    // Agricultural and Extension Education (both tracks)
    {
      id: 'agst-aee-req', title: 'Agricultural and Extension Education: agriculture, leadership and pre-professional courses', kind: 'all', option: AEE, minGrade: 'C-',
      items: ['ANSC101+ANSC103', 'MATH113', 'AREC250', 'BSCI160', 'BSCI180|BSCI161', 'INAG250', 'INAG235|PLSC235', 'PLSC471', 'PLSC110+PLSC111|PLSC112+PLSC113', 'NFSC112|PLSC115', 'AGST440', 'AGST442', 'TLPL101', 'TLPL102', 'TLPL401|TLPL488', 'TLPL414'],
      note: 'PLSC471 can be replaced by an elective focused on renewable energy. For TLPL488, the topic is TLPL488P, Project Based Instruction.',
    },
    { id: 'agst-teach-animal', title: 'Teaching Certificate: one animal management course', kind: 'pick', count: 1, credits: 3, option: 'teaching', minGrade: 'C-', from: ANIMAL_MGMT },
    {
      id: 'agst-ext-animal', title: 'Extension/Industry: one animal management course', kind: 'pick', count: 1, credits: 3, option: 'extension', minGrade: 'C-',
      from: ANIMAL_MGMT.filter(c => c !== 'ANSC255'), note: 'ANSC255 is required on its own in this track, so the catalog leaves it off this list.',
    },

    // Teaching Certificate
    {
      id: 'agst-teach-req', title: 'Teaching Certificate: education and certification courses', kind: 'all', option: 'teaching', minGrade: 'C-',
      items: ['EDHD426', 'TLPL415', 'TLPL425|AGST425', 'TLPL481', 'TLPL489'],
      note: 'Student teaching is TLPL489F (12 credits), with TLPL478F and TLPL479F, in the same semester.',
    },
    one('agst-teach-tlpl478', 'TLPL478', 'Professional Seminar in Education: Agriculture, 2 credits; required', 'teaching'),
    one('agst-teach-tlpl479', 'TLPL479', 'Field Experience in Science Education, 1 credit; required', 'teaching'),

    // Extension/Industry
    { id: 'agst-ext-req', title: 'Extension/Industry: required courses', kind: 'all', option: 'extension', minGrade: 'C-', items: ['ANSC255', 'INAG252'] },
    one('agst-ext-bsci121', 'BSCI121', '2 credits; required', 'extension'),
    {
      id: 'agst-ext-restricted', title: 'Extension/Industry: two AREC, PLSC or LARC restricted electives (6 credits)', kind: 'pick', count: 2, credits: 6, option: 'extension', minGrade: 'C-',
      chooseFrom: 'AREC, PLSC or LARC courses your academic advisor approves',
    },
    one('agst-ext-agst489', 'AGST489', 'internship, 3 credits; required', 'extension'),
    {
      id: 'agst-ext-second', title: 'Extension/Industry: a second AGST489 internship or another elective (3 credits)', kind: 'pick', count: 1, credits: 3, option: 'extension', minGrade: 'C-',
      chooseFrom: 'a second AGST489 internship, or an elective course your academic advisor approves',
    },
  ],

  benchmarks: [
    { by: 30, option: 'agronomy', items: ['MATH115', 'PLSC112+PLSC113'], minGrade: 'C-', note: 'Benchmark 1, by the end of two semesters (TerpLaunch counts that as 30 credits).' },
    { by: 30, option: 'horticulture', items: ['MATH115', 'PLSC110+PLSC111'], minGrade: 'C-', note: 'Benchmark 1, by the end of two semesters (TerpLaunch counts that as 30 credits).' },
    { by: 30, option: AEE, items: ['MATH113', 'PLSC112+PLSC113|PLSC110+PLSC111', 'TLPL101'], minGrade: 'C-', note: 'Benchmark 1, by the end of two semesters (TerpLaunch counts that as 30 credits).' },
    { by: 60, option: ['agronomy', 'horticulture'], items: ['CHEM131+CHEM132', 'ENST200'], minGrade: 'C-', note: 'Benchmark 2, by the end of four semesters (60 credits).' },
    { by: 60, option: AEE, items: ['CHEM131+CHEM132'], minGrade: 'C-', note: 'Benchmark 2, by the end of four semesters (60 credits).' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every required course, including courses used for electives. A 2.0 average across the major’s courses.' },
  ],

  sample: AGRONOMY,
};
