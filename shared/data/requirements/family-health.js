// Family Health, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog and the Department of Family Science's
// four-year plan (Box), read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// The plan offers EDMS451 for statistics; the catalog lists QMMS251 or STAT100, and the sample uses STAT100.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/public-health/family-science/family-health-major/';
const PLAN = 'https://umd.box.com/s/ct6ry7x117n405xkrqdvdrgps5egbode';
const CORE = ['FMSC110', 'FMSC260', 'FMSC302', 'FMSC310', 'FMSC330', 'FMSC332', 'FMSC340', 'FMSC374', 'FMSC381', 'FMSC383', 'FMSC432', 'FMSC477', 'FMSC487'];

export default {
  id: 'family-health',
  name: 'Family Health',
  degree: 'B.S.',
  college: 'SPHL',
  subjects: ['FMSC', 'SPHL'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Family Health Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'Family Health four-year plan (Department of Family Science)', url: PLAN },
  ],
  totalCredits: 120,
  sampleCredits: 120,

  groups: [
    {
      id: 'fmhl-core', title: 'Required major courses (45 credits)', kind: 'all', minGrade: 'C-',
      items: ['SPHL100', ...CORE, 'FMSC431|FMSC460'],
      note: 'FMSC477 is the internship.',
    },
    {
      id: 'fmhl-lower', title: 'Two 100-200 level FMSC electives', kind: 'pick', count: 2, minGrade: 'C-',
      from: ['FMSC1xx', 'FMSC2xx'], exclude: ['FMSC110', 'FMSC260', 'FMSC290'],
    },
    {
      id: 'fmhl-upper', title: 'Two 300-400 level FMSC electives', kind: 'pick', count: 2, minGrade: 'C-',
      from: ['FMSC3xx', 'FMSC4xx'], exclude: [...CORE, 'FMSC431', 'FMSC460'],
    },
    {
      id: 'fmhl-support', title: 'Additional courses required of all majors', kind: 'all', minGrade: 'C-',
      items: ['PSYC100|SOCY100|SOCY105', 'QMMS251|STAT100', 'COMM107|COMM200|INAG110', 'FMSC290|ECON200|ECON201'],
    },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course that counts toward the major.' },
  ],

  // The department's plan: 120 credits.
  sample: [
    { label: 'Year 1 Fall', items: ['PSYC100|SOCY100|SOCY105', 'COMM107|INAG110', 'ENGL101', 'FMSC110', '@FSMA', 'UNIV100'] },
    { label: 'Year 1 Spring', items: ['@DSNS', 'SPHL100', 'FMSC260', 'STAT100', '@DSHU'] },
    { label: 'Year 2 Fall', items: ['@DSHU', 'FMSC290|ECON200|ECON201', 'FMSC302', '#fmhl-lower', '~3'] },
    { label: 'Year 2 Spring', items: ['@DSNL:4', 'FMSC310', 'FMSC330', '#fmhl-lower', '~3'] },
    { label: 'Year 3 Fall', items: ['@FSPW', '@DSSP', 'FMSC374', 'FMSC332', '~3'] },
    { label: 'Year 3 Spring', items: ['@SCIS', 'FMSC340', 'FMSC383', '#fmhl-upper', '~3'] },
    { label: 'Year 4 Fall', items: ['@SCIS', 'FMSC381', 'FMSC432', '#fmhl-upper', '~3'] },
    { label: 'Year 4 Spring', items: ['FMSC431|FMSC460', 'FMSC477', 'FMSC487', '~3', '~1'] },
  ],
};
