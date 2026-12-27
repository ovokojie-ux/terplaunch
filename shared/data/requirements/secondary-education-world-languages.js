// Secondary Education: World Languages, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog and the College
// of Education's six four-year plans (PDFs: Chinese, French, Latin and Russian from January 2024, German from 2023,
// Spanish from January 2023), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The catalog describes the language courses by kind (intermediate, grammar and composition, literature and so on),
// not by number, and says each language department sets them. So TerpLaunch checks the credits in your language at the
// 200 level and above (6 intermediate plus 30 at the 300-400 level, 36 in all) and lists the kinds in a note. The
// Latin plan has 31 Latin credits (LATN201 and then 300-400 level courses) plus three supporting courses chosen with
// the Latin advisor, so the Latin option asks for 30. Where the plans and the catalog differ:
//   - The plans have TLPL462, the catalog TLPL442 (Foundations of Literacy and Biliteracy Development); the samples
//     use TLPL442, which Testudo lists. Either counts.
//   - The plans use TLPL489J or TLPL489K for the internship; Testudo lists TLPL489K now.
//   - The applied linguistics course and the three supporting courses aren't checked (see the notes); the plans'
//     "RUSS Linguistics" slot and Latin's supporting courses show where they go.
//   - Testudo's credits are used where they differ from a plan's (FREN204 3, LATN201 4, RUSS102 6, CHIN207 4).
//   - The Latin plan's ARHU158 seminar is shown as an elective; the French plan's UNIV101 is kept at 2 credits.
// Many language courses aren't in Testudo for 2026-2027 but were taught recently (PlanetTerp); they're kept at the
// plans' credits.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/education/teaching-learning-policy-leadership/world-language-education-major/';
const PDF = 'https://education.umd.edu/sites/default/files/uploads/';
const LANGS = [
  { id: 'chin', subj: 'CHIN', name: 'Chinese', plan: PDF + 'inline-files/Chinese%204%20Year%20Major%20Bench_2401_0.pdf' },
  { id: 'fren', subj: 'FREN', name: 'French', plan: PDF + 'inline-files/French%204%20Year%20Major%20Bench%20_%202401_0.pdf' },
  { id: 'germ', subj: 'GERM', name: 'German', plan: PDF + 'inline-files/German%204%20Year%20Major%20Bench%20_23401.pdf' },
  { id: 'latn', subj: 'LATN', name: 'Latin', plan: PDF + 'inline-files/Latin%204%20Year%20and%20Major_2401_0.pdf', credits: 30 },
  { id: 'russ', subj: 'RUSS', name: 'Russian', plan: PDF + '2025/09/Russian%204%20Year%20Major%20Bench_2401_ud.pdf' },
  { id: 'span', subj: 'SPAN', name: 'Spanish', plan: PDF + '2025/09/Spanish%204%20Year%20Major%20Bench_%202301_update_ud.pdf' },
];
const END = { label: 'Year 4 Spring', items: ['TLPL478K:1', 'TLPL489K', 'TLPL477'] };

const SAMPLES = {
  // 124 credits
  chin: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA+FSAR', 'CHIN101:6', 'UNIV100', 'TLPL250'] },
    { label: 'Year 1 Spring', items: ['CHIN102:3', 'CHIN103:3', '@DSNL:4', 'HIST284|HIST285', '@SCIS+DVUP'] },
    { label: 'Year 2 Fall', items: ['CHIN201', 'CHIN202', '@DSNS', '@FSOC', '@DVUP'] },
    { label: 'Year 2 Spring', items: ['CHIN203', 'CHIN204|CHIN205', 'CHIN207', '@DSSP', '@SCIS'] },
    { label: 'Year 3 Fall', items: ['CHIN301|CHIN305', '@DSHU+DVUP', 'CHIN314', '@FSPW', 'TLPL445'] },
    { label: 'Year 3 Spring', items: ['CHIN302|CHIN306', 'CHIN316', 'CHIN418B|CHIN442', 'EDHD413', 'EDHD426'] },
    { label: 'Year 4 Fall', items: ['CHIN423|CHIN424', 'CHIN401', 'HIST480|HIST481', 'TLPL450', 'TLPL479J', 'TLPL442'] },
    END,
  ],
  // 121 credits
  fren: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'FREN204', '@DSSP', 'UNIV101:2'] },
    { label: 'Year 1 Spring', items: ['@FSOC', '@DSNL:4', '@FSAR', 'TLPL250|TLPL360', 'FREN250'] },
    { label: 'Year 2 Fall', items: ['FREN301', '@DSNS', '@SCIS+DVUP', 'FREN351', 'FREN311|FREN312|FREN404'] },
    { label: 'Year 2 Spring', items: ['@DSHS', 'FREN352', '@SCIS', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['TLPL445', '@DVUP|DVCC', 'FREN302|FREN303', '@FSPW', 'FREN471|FREN472|FREN473|FREN474'] },
    { label: 'Year 3 Spring', items: ['EDHD426', 'EDHD413', 'FREN401', '#wl-fren', '@DSSP'] },
    { label: 'Year 4 Fall', items: ['#wl-fren', 'TLPL442', 'TLPL450', 'TLPL479J', '#wl-fren', '#wl-fren'] },
    END,
  ],
  // 120 credits
  germ: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS', 'GERM103', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS', 'GERM203', '@DSSP'] },
    { label: 'Year 2 Fall', items: ['@DSHU', 'GERM204', 'TLPL250|TLPL360', '@DSNL:4', '@DVUP'] },
    { label: 'Year 2 Spring', items: ['@FSOC', '~3', 'GERM301', 'GERM320', 'EDHD413'] },
    { label: 'Year 3 Fall', items: ['TLPL445', 'GERM302', 'EDHD426', '@FSPW', 'GERM321'] },
    { label: 'Year 3 Spring', items: ['GERM403', '#wl-germ', '#wl-germ', 'GERM401', '@SCIS+DVUP|DVCC'] },
    { label: 'Year 4 Fall', items: ['TLPL442', 'TLPL450', 'TLPL479J', '#wl-germ', '#wl-germ', '#wl-germ'] },
    END,
  ],
  // 123 credits
  latn: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', 'LATN201', '@DSSP+SCIS', '~3'] },
    { label: 'Year 1 Spring', items: ['TLPL250|TLPL360', '@DSNL+SCIS:4', '#wl-latn', '@FSOC', '@DSHS'] },
    { label: 'Year 2 Fall', items: ['@DVUP', '#wl-latn', '@DSNS', '@DVUP|DVCC', '~3'] },
    { label: 'Year 2 Spring', items: ['#wl-latn', '@FSAR', '@DSHU', '~3', '~3'] },
    { label: 'Year 3 Fall', items: ['TLPL445', '#wl-latn', '#wl-latn', '@FSPW', '~3'] },
    { label: 'Year 3 Spring', items: ['EDHD413', 'EDHD426', '#wl-latn', '#wl-latn', '~3'] },
    { label: 'Year 4 Fall', items: ['TLPL442', 'TLPL450', 'TLPL479J', '#wl-latn', '#wl-latn', '~3'] },
    END,
  ],
  // 127 credits
  russ: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS', 'RUSS102', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['@DSNS', '@FSAR', '@DSHU+SCIS', 'RUSS201', '@DVUP|DVCC'] },
    { label: 'Year 2 Fall', items: ['@DSNL:4', '@DSHU+DVUP', 'RUSS202', 'TLPL250|TLPL360'] },
    { label: 'Year 2 Spring', items: ['EDHD413', '@FSOC', '@DSSP+SCIS', 'RUSS301', '~3'] },
    { label: 'Year 3 Fall', items: ['TLPL445', 'RUSS302', 'RUSS321', 'RUSS401', 'RUSS381|RUSS382', '@FSPW'] },
    { label: 'Year 3 Spring', items: ['#wl-russ', '#wl-russ', 'RUSS303', 'RUSS402', 'EDHD426'] },
    { label: 'Year 4 Fall', items: ['TLPL442', 'TLPL450', 'TLPL479J', 'RUSS322', '#wl-russ', '#wl-russ'] },
    END,
  ],
};

export default {
  id: 'secondary-education-world-languages',
  name: 'Secondary Education: World Languages',
  degree: 'B.A.',
  college: 'EDUC',
  subjects: ['TLPL'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Secondary Education: World Languages Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ...LANGS.map(l => ({ title: `World Language Education four-year plan: ${l.name} (PDF)`, url: l.plan })),
  ],
  totalCredits: 120,
  sampleCredits: 121,
  options: LANGS.map(l => (l.id === 'span'
    ? { id: l.id, name: l.name, default: true, note: 'The college’s Spanish plan.' }
    : { id: l.id, name: l.name, sample: SAMPLES[l.id], sampleCredits: { chin: 124, fren: 121, germ: 120, latn: 123, russ: 127 }[l.id], note: `The college’s ${l.name} plan.` })),

  groups: [
    ...LANGS.map(l => ({
      id: `wl-${l.id}`, title: `${l.name} courses at the 200 level and above (${l.credits || 36} credits)`, kind: 'pick', credits: l.credits || 36,
      option: l.id, minGrade: 'C-', from: [`${l.subj}2xx`, `${l.subj}3xx`, `${l.subj}4xx`],
      note: 'The catalog asks for 6 credits of intermediate (200-level) courses first, then at least 30 at the 300-400 level: reading strategies (3), grammar and composition (6), survey of literature (6), conversation (3), 400-level literature (6) and culture and civilization (6). Your language department says which courses fit.',
    })),
    {
      id: 'wl-prepro', title: 'Pre-professional education courses', kind: 'all', minGrade: 'C-',
      items: ['EDHD413', 'EDHD426', 'TLPL442|TLPL462', 'TLPL360|TLPL250'],
    },
    {
      id: 'wl-prof', title: 'Professional education courses', kind: 'all', minGrade: 'C-',
      items: ['TLPL445', 'TLPL450', 'TLPL479J', 'TLPL478K', 'TLPL489K|TLPL489J', 'TLPL477'],
      note: 'TLPL445, TLPL450 and TLPL479J are fall only; the internship and TLPL478K follow in the spring. Admission to teacher education comes first, and your language courses should be done before the internship.',
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'Also one applied linguistics course in your language (or LING200 if there isn’t one) and three supporting or language-related electives; check both with your advisor.' },
    { type: 'note', text: 'Before certification: an ACTFL Oral Proficiency Interview at Advanced Low (French, German, Italian, Russian, Spanish) or Intermediate High (other languages), and a passing Praxis II content test or an ACTFL Written Proficiency Test at Intermediate High.' },
    { type: 'note', text: 'A 2.75 GPA after admission to teacher education, and satisfactory evaluations on the College of Education Foundational Competencies.' },
  ],

  // Spanish plan: 121 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '@DSHS', 'SPAN203', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['@DSNL:4', '@FSAR', '@DSHU', 'SPAN207', '@DSSP'] },
    { label: 'Year 2 Fall', items: ['@DVUP', 'TLPL250|TLPL360', 'SPAN301', '@DSNS', '@SCIS'] },
    { label: 'Year 2 Spring', items: ['@SCIS+DVUP|DVCC', '@FSOC', '~3', 'SPAN302', 'SPAN303'] },
    { label: 'Year 3 Fall', items: ['TLPL445', 'EDHD413', '~3', 'SPAN310', 'SPAN425'] },
    { label: 'Year 3 Spring', items: ['EDHD426', 'SPAN426', '@FSPW', '#wl-span', 'SPAN332|SPAN362'] },
    { label: 'Year 4 Fall', items: ['TLPL442', 'TLPL450', 'TLPL479J', 'SPAN333|SPAN363', 'SPAN331|SPAN361', '#wl-span'] },
    END,
  ],
};
