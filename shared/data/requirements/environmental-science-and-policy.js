// Environmental Science and Policy, B.S. Copied by hand from the 2026-2027 Undergraduate Catalog, the program's
// concentration pages and requirement sheets at ensp.umd.edu, and the sample graduation plans, read Dec 27, 2026.
// Format: see shared/data/requirements/index.js.
//
// Each concentration is an option. The sample plans come from two places: the four-year plans the College of
// Agriculture and Natural Resources posts (Google Sheets and PDFs; six concentrations), and the "Sample graduation
// plan" files on each concentration page at ensp.umd.edu (the other six, written for the Fall 2016 Gen Ed program).
// Where a plan and the 2026-2027 catalog disagree, the catalog wins, and the option's note says what changed. The
// credits are Testudo's; BSCI161 and BSCI171 are gone (the ENSP sheets say BSCI180 now serves as the lab for both
// BSCI160 and BSCI170), so a plan's "BSCI160/161" is BSCI160 + BSCI180 here.
//
// The restricted-elective lists are on each concentration's requirement sheet. Those sheets are old and name many
// renumbered courses, so TerpLaunch doesn't copy them: each restricted-elective slot is left for you to fill, and
// the note says where the list is.
const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/agriculture-natural-resources/environmental-science-policy/environmental-science-policy-major/';
const PAGE = s => `https://ensp.umd.edu/specializations/${s}`;
const AGNR_DOC = f => `https://agnr.umd.edu/sites/agnr.umd.edu/files/files/documents/${f}`;
const sheet = id => `https://docs.google.com/spreadsheets/d/${id}/edit?usp=sharing`;
const list = s => `the approved list on the concentration’s requirement sheet (${PAGE(s)})`;
const CORE_OVERLAP = ['ensp-sciences', 'ensp-calc', 'ensp-stats', 'ensp-stats-econ'];

const ECON = ['econ', 'econ-t1'];
const ALL = ['ag', 'econ', 'econ-t1', 'soil', 'wild', 'cult', 'pol', 'gec', 'lu', 'mar', 'bio', 'geo', 'ej'];
const NOT_ECON = ALL.filter(o => !ECON.includes(o));

// One group that is a list of required courses for one option.
const req = (id, option, title, items, note) => ({ id, title, kind: 'all', option, minGrade: 'C-', items, overlap: CORE_OVERLAP, ...(note ? { note } : {}) });
const one = (id, option, title, from, note) => ({ id, title, kind: 'pick', count: 1, option, minGrade: 'C-', from, overlap: CORE_OVERLAP, ...(note ? { note } : {}) });
const open = (id, option, title, credits, what, note) => ({ id, title, kind: 'pick', credits, option, minGrade: 'C-', chooseFrom: what, ...(note ? { note } : {}) });

// ---- Sample plans ----

// Environment and Agriculture: the AGNR sheet. The sheet lists PLSC101; the catalog requires PLSC112 + PLSC113,
// which take its place. It has no Applied Science and Policy course, which takes a Gen Ed slot (Year 3 Fall).
// 126 credits.
const AG = [
  { label: 'Year 1 Fall', items: ['ENSP101', 'MATH120', 'BSCI160', '@DSHU+SCIS', 'UNIV100'] },
  { label: 'Year 1 Spring', items: ['ENSP102', 'AREC240', 'BSCI170+BSCI180', 'ENGL101', '@DSHU+SCIS'] },
  { label: 'Year 2 Fall', items: ['ANSC101+ANSC103', 'CHEM131+CHEM132', 'PLSC112+PLSC113', '@FSOC', '@DVUP'] },
  { label: 'Year 2 Spring', items: ['#ag-rest', 'CHEM231+CHEM232', '@DSSP', '~3', '@DVUP|DVCC'] },
  { label: 'Year 3 Fall', items: ['BSCI222', 'GEOG373', 'ENST200', '@FSPW', '#ensp-applied'] },
  { label: 'Year 3 Spring', items: ['BIOM301', '#ag-rest', '#ag-rest', 'GEOG473|GEOG272', '~3'] },
  { label: 'Year 4 Fall', items: ['~3', 'ENSP386', '#ag-rest', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['ENSP400', '~3', '#ag-rest', '~3', '~3'] },
];

// Environmental Economics, Track 2: the ENSP sample plan (updated May 2020). Its "ENSP Core Statistics" slot is
// filled by ECON230, which counts for both, so that slot is a free elective. It totals 119 credits with Testudo's
// credits; TerpLaunch adds a 3-credit elective in Year 4 Spring. 122 credits.
const ECON_T2 = [
  { label: 'Year 1 Fall', items: ['MATH140', 'ENSP101', '@FSOC', 'GEOG201+GEOG211', 'UNIV100'] },
  { label: 'Year 1 Spring', items: ['MATH141', 'ENSP102', 'ENGL101', 'ECON200', '@DSHU'] },
  { label: 'Year 2 Fall', items: ['~3', '@DSHU+SCIS', 'CHEM131+CHEM132', 'ECON201', '@DVUP'] },
  { label: 'Year 2 Spring', items: ['@SCIS', 'GEOG202', '~3', 'ECON230', '@DSSP'] },
  { label: 'Year 3 Fall', items: ['AREC326', '#econ-outside', '@DVUP|DVCC', '~3', '~3'] },
  { label: 'Year 3 Spring', items: ['#econ-inside', '~3', '#econ-outside', '#econ-outside', '#ensp-applied'] },
  { label: 'Year 4 Fall', items: ['#econ-inside', '#econ-inside', '@FSPW', 'ENSP386', '~3'] },
  { label: 'Year 4 Spring', items: ['ENSP400', '#econ-inside', '#econ-outside', '#econ-inside', '~3'] },
];

// Environmental Economics, Track 1: no plan is posted. TerpLaunch laid it out like the Track 2 plan, with ECON300
// (ECON326's prerequisite), STAT400 and ECON326 in place of ECON230 and AREC326.
// 123 credits.
const ECON_T1 = [
  ...ECON_T2.slice(0, 2),
  { label: 'Year 2 Fall', items: ['ECON300', '@DSHU+SCIS', 'CHEM131+CHEM132', 'ECON201', '@DVUP'] },
  { label: 'Year 2 Spring', items: ['@SCIS', 'GEOG202', '~3', 'STAT400', '@DSSP'] },
  { label: 'Year 3 Fall', items: ['ECON326', '#econ-outside', '@DVUP|DVCC', '~3', '~3'] },
  ...ECON_T2.slice(5),
];

// Soil, Water, and Land Resources: the AGNR sheet. It has no fourth science group; ECON200 takes a Gen Ed slot
// (Year 2 Spring). TerpLaunch uses Testudo’s 4 credits for ENST414 and ENST421
// and a 2-credit elective in Year 3 Spring. 121 credits.
const SOIL = [
  { label: 'Year 1 Fall', items: ['ENSP101', 'MATH120', 'BSCI160', 'ENGL101', '@DSHU+SCIS'] },
  { label: 'Year 1 Spring', items: ['ENSP102', 'CHEM131+CHEM132', '@FSOC', '@DSHU+SCIS', '@DVUP'] },
  { label: 'Year 2 Fall', items: ['ENST200', 'AREC241', 'GEOL100+GEOL110', '@DSSP', 'BSCI180'] },
  { label: 'Year 2 Spring', items: ['ENST415', 'BIOM301', 'ECON200', '@DVUP|DVCC', '~3'] },
  { label: 'Year 3 Fall', items: ['#ensp-applied', 'GEOL451|GEOL452', '~3', 'ENST414', 'GEOG272'] },
  { label: 'Year 3 Spring', items: ['ENST423', 'GEOL340', '#soil-rest', '@FSPW', '~2'] },
  { label: 'Year 4 Fall', items: ['~3', 'ENSP400', '#soil-rest', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['#soil-rest', 'ENST421', '~3', '~3'] },
];

// Wildlife Ecology and Management: the AGNR sheet. It has no fourth science group; ECON200 takes a Gen Ed slot
// (Year 2 Fall). BSCI170 is 3 credits (the sheet counts BSCI170/171 as 4). 124 credits.
const WILD = [
  { label: 'Year 1 Fall', items: ['ENSP101', 'MATH120', 'BSCI160+BSCI180', '@DSHU+SCIS', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['ENSP102', 'CHEM131+CHEM132', 'BSCI170', 'ENGL101', '@DSHU+SCIS'] },
  { label: 'Year 2 Fall', items: ['~3', 'CHEM231+CHEM232', 'ECON200', '@DVUP', '@DSSP'] },
  { label: 'Year 2 Spring', items: ['@DVUP|DVCC', 'PHYS121', '@FSPW', '#wild-rest', 'ENST214'] },
  { label: 'Year 3 Fall', items: ['BSCI222', '~3', 'ENST200', '#wild-rest', '~3'] },
  { label: 'Year 3 Spring', items: ['GEOG306', 'BSCI361', '#wild-rest', '~3', '#wild-rest'] },
  { label: 'Year 4 Fall', items: ['~3', 'ENSP386', 'ENSP305', 'ENST460', '~3'] },
  { label: 'Year 4 Spring', items: ['ENSP400', '#wild-rest', '#wild-rest', '#ensp-applied'] },
];

// Culture and the Environment: the ENSP sample plan (Fall 2016 Gen Ed program), with GEOG140 for its GEOG130 (not
// offered now). It comes to 118 credits with Testudo's credits; TerpLaunch adds an elective in Year 4 Spring. 121 credits.
const CULT = [
  { label: 'Year 1 Fall', items: ['ENGL101', 'ENSP101', 'ANTH222', 'MATH120', 'GEOG140'] },
  { label: 'Year 1 Spring', items: ['COMM107', 'ENSP102', 'GEOG201+GEOG211', '@DSHU', 'AREC241'] },
  { label: 'Year 2 Fall', items: ['ANTH240', 'BSCI160', '@DSHU', '#cult-outside', '@DSSP'] },
  { label: 'Year 2 Spring', items: ['ANTH340', 'PSYC200', 'BSCI180', '#cult-outside', '@SCIS'] },
  { label: 'Year 3 Fall', items: ['ANTH322', '#cult-anth', '#cult-outside', '~3', '~3'] },
  { label: 'Year 3 Spring', items: ['#ensp-applied', '#cult-anth', '#cult-outside', '~3', '~3'] },
  { label: 'Year 4 Fall', items: ['ENSP400', '#cult-anth', '#cult-outside', '~3', '#cult-field'] },
  { label: 'Year 4 Spring', items: ['@FSPW', '#cult-anth', '~3', '~3', '~3'] },
];

// Environmental Politics and Policy: the ENSP sample plan (Fall 2016 Gen Ed program). It has no fourth science
// group; GEOG140 takes an elective's place (Year 2 Fall). It comes to 119 credits with Testudo's credits; TerpLaunch
// adds an elective in Year 1 Spring. The plan names ENSP386 as one restricted elective. 122 credits.
const POL = [
  { label: 'Year 1 Fall', items: ['MATH120', 'BSCI160+BSCI180', 'ENSP101', 'GVPT170', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['GEOG201+GEOG211', 'ENSP102', 'ECON200', 'ENGL101', '~3'] },
  { label: 'Year 2 Fall', items: ['GVPT200', '@DSHU', 'GEOG140', 'ECON201', '@DSSP'] },
  { label: 'Year 2 Spring', items: ['PSYC200', '~3', '#pol-gvpt', '~3', '@DSHU+SCIS'] },
  { label: 'Year 3 Fall', items: ['GVPT280', 'GVPT306', 'ENSP330', '@DVUP|DVCC', '~3'] },
  { label: 'Year 3 Spring', items: ['#pol-rest', '#pol-rest', '#pol-rest', '~3', '~3'] },
  { label: 'Year 4 Fall', items: ['GVPT417', '#pol-rest', 'ENSP400', '@FSPW', '#pol-rest'] },
  { label: 'Year 4 Spring', items: ['~3', '#pol-rest', '#ensp-applied', '@SCIS', '~3'] },
];

// Global Environmental Change: the AGNR PDF. It predates the Applied Science and Policy requirement, which takes a
// free elective's place (Year 4 Spring). 125 credits.
const GEC = [
  { label: 'Year 1 Fall', items: ['ENSP101', 'MATH120', 'GEOG201+GEOG211', 'ENGL101', '@DSHU'] },
  { label: 'Year 1 Spring', items: ['ENSP102', 'MATH121', 'BSCI160+BSCI180', '@SCIS', '@FSOC'] },
  { label: 'Year 2 Fall', items: ['AREC240', 'GEOL100', 'CHEM131+CHEM132', '@DSHU', '@SCIS'] },
  { label: 'Year 2 Spring', items: ['PHYS121', 'GEOL102', 'CHEM231+CHEM232', '@DVUP'] },
  { label: 'Year 3 Fall', items: ['GEOG306', '#gec-tech', 'BSCI361|GEOG342', 'GEOG331', '@DSSP'] },
  { label: 'Year 3 Spring', items: ['#gec-rest', '#gec-tech', 'GEOG301', 'GVPT306', '@DVUP|DVCC'] },
  { label: 'Year 4 Fall', items: ['#gec-rest', '#gec-tech', 'GEOG442|AOSC400', 'ENSP386', 'ENSP400'] },
  { label: 'Year 4 Spring', items: ['#gec-rest', '@FSPW', '#ensp-applied', '~3', '~3'] },
];

// Land Use: the AGNR PDF. 123 credits.
const LU = [
  { label: 'Year 1 Fall', items: ['ENSP101', 'GEOG201+GEOG211', 'MATH120', 'ENGL101', '@DSHU'] },
  { label: 'Year 1 Spring', items: ['ENSP102', 'GEOG202', 'BSCI160+BSCI180', 'GEOG140', '@FSOC'] },
  { label: 'Year 2 Fall', items: ['AREC240', '@SCIS', '@DSSP', '@DVUP', '~3'] },
  { label: 'Year 2 Spring', items: ['GEOG306', '@DSHU', '@SCIS', '#lu-rest', '~3'] },
  { label: 'Year 3 Fall', items: ['#lu-rest', '#lu-rest', 'ENSP330|ENSP340', 'GEOG373', '~3'] },
  { label: 'Year 3 Spring', items: ['#lu-rest', '#lu-rest', '#lu-rest', 'GEOG272', '~3'] },
  { label: 'Year 4 Fall', items: ['@FSPW', 'ENSP386', 'GEOG431', '~3', '~3'] },
  { label: 'Year 4 Spring', items: ['ENSP400', '~3', '~3', '#lu-rest', '#lu-rest'] },
];

// Marine and Coastal Management: the ENSP sample plan (Fall 2016 Gen Ed program), taking MATH141 for its
// "Calc II or Elective" and electives for its other "or Elective" choices. 120 credits.
const MAR = [
  { label: 'Year 1 Fall', items: ['ENSP101', 'GEOG140', 'MATH140', '@FSOC', 'BSCI160'] },
  { label: 'Year 1 Spring', items: ['ENSP102', 'BSCI180', 'GEOG201+GEOG211', 'ENGL101', '@DSSP'] },
  { label: 'Year 2 Fall', items: ['CHEM131+CHEM132', 'AOSC200+AOSC201', '@DSHU', 'MATH141'] },
  { label: 'Year 2 Spring', items: ['~3', 'ECON200', '@DVUP', 'GEOG306', '@DSHU+SCIS'] },
  { label: 'Year 3 Fall', items: ['ENST450', '#mar-rest', '~3', 'GEOG373', '#ensp-applied'] },
  { label: 'Year 3 Spring', items: ['AOSC375', 'GEOG441', 'ENSP342', 'GEOG272', '@DVUP|DVCC'] },
  { label: 'Year 4 Fall', items: ['#mar-rest', '#mar-rest', 'ENSP386', '@FSPW', '~3'] },
  { label: 'Year 4 Spring', items: ['ENSP400', '#mar-rest', '#mar-rest', '~3', '~3'] },
];

// Biodiversity and Conservation Biology: the ENSP sample plan (Fall 2016 Gen Ed program).
// 121 credits.
const BIO = [
  { label: 'Year 1 Fall', items: ['MATH140', 'ENGL101', 'BSCI160', 'ENSP101', '@SCIS'] },
  { label: 'Year 1 Spring', items: ['MATH141', 'CHEM131+CHEM132', 'BSCI170', 'ENSP102', 'BSCI180'] },
  { label: 'Year 2 Fall', items: ['GEOG201+GEOG211', 'CHEM231+CHEM232', 'BSCI207', '@DSHU', '@FSOC'] },
  { label: 'Year 2 Spring', items: ['#bio-rest', 'CHEM241+CHEM242', '@DVUP', 'AREC240'] },
  { label: 'Year 3 Fall', items: ['#bio-rest', 'BSCI222', '@DSHU', '@DSSP', 'BSCI361'] },
  { label: 'Year 3 Spring', items: ['BIOM301', 'BSCI363', '~3', '@DVUP|DVCC', '@SCIS'] },
  { label: 'Year 4 Fall', items: ['BSCI370', '#bio-rest', '#bio-rest', '@FSPW', '#ensp-applied'] },
  { label: 'Year 4 Spring', items: ['#bio-rest', 'ENSP400', '~3', '~3'] },
];

// Environmental Geosciences and Restoration: the AGNR PDF, with BIOM301 for its "Statistics (AR)" slot.
// 125 credits.
const GEO = [
  { label: 'Year 1 Fall', items: ['ENSP101', 'MATH140', 'GEOL100+GEOL110', 'BSCI160+BSCI180'] },
  { label: 'Year 1 Spring', items: ['ENSP102', 'MATH141', 'ENGL101', '@FSOC', '@DSSP'] },
  { label: 'Year 2 Fall', items: ['CHEM131+CHEM132', 'AREC240', '@DVUP', '@SCIS', 'BIOM301'] },
  { label: 'Year 2 Spring', items: ['CHEM231+CHEM232', 'PHYS161+PHYS174', '@DSHU', 'BSCI361'] },
  { label: 'Year 3 Fall', items: ['ENST200', '#geo-depth', '#geo-depth', '@DVUP|DVCC', '~3'] },
  { label: 'Year 3 Spring', items: ['GEOL340', '@DSHU', '#geo-depth', 'ENSP330|ENSP340', '~3'] },
  { label: 'Year 4 Fall', items: ['GEOL452', 'GEOL453', '@SCIS', 'ENSP386', '~3'] },
  { label: 'Year 4 Spring', items: ['ENSP400', '#geo-depth', '#geo-depth', '@FSPW', '~3'] },
];

// Environmental Justice: the ENSP sample plan (Fall 2016 Gen Ed program). It lists AASP101, now AAAS101.
// 122 credits.
const EJ = [
  { label: 'Year 1 Fall', items: ['MATH120', 'CHEM131+CHEM132', 'ENSP101', 'AAAS101', '@FSOC'] },
  { label: 'Year 1 Spring', items: ['GEOG140', 'BSCI160', 'ENSP102', 'ECON200', 'ENGL101'] },
  { label: 'Year 2 Fall', items: ['SPHL100', 'URSP250', '~3', '@DVUP', '@SCIS', 'BSCI180'] },
  { label: 'Year 2 Spring', items: ['PSYC200', '~3', 'EPIB301', '@DVUP|DVCC', '@DSHU'] },
  { label: 'Year 3 Fall', items: ['@DSHU', '#ej-rest', 'ENSP330', '#ej-rest', '~3'] },
  { label: 'Year 3 Spring', items: ['ENSP370', '~3', 'MIEH300', '#ej-rest', '~3'] },
  { label: 'Year 4 Fall', items: ['GEOG373', '#ej-rest', 'ENSP400', '@FSPW', 'GBHL200'] },
  { label: 'Year 4 Spring', items: ['MIEH330', 'ENSP386', '#ensp-applied', 'MIEH331', '~3'] },
];

export default {
  id: 'environmental-science-and-policy',
  name: 'Environmental Science and Policy',
  degree: 'B.S.',
  college: 'AGNR',
  subjects: ['ENSP'],
  read: '2026-12-27',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Environmental Science and Policy Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    { title: 'ENSP areas of concentration (each page links its requirement sheet and sample plan)', url: 'https://ensp.umd.edu/areas-concentration' },
    { title: 'Environment and Agriculture graduation plan (Google Sheet)', url: sheet('1aF1mmsFg-QiO6WuTY05Wrr9tKUPVXh2V0ph6sjt4mHc') },
    { title: 'Soil, Water, and Land Resources graduation plan (Google Sheet)', url: sheet('1I3lrBWQOknVAwrDk-bFiJxo8Rn0LCMfoqgbwh6UWKFs') },
    { title: 'Wildlife Ecology and Management graduation plan (Google Sheet)', url: sheet('1X-CC_-LJtOpmaWp2OLlnvJc0ClDDG0ZsLZbOnm4tFqg') },
    { title: 'Global Environmental Change four-year plan (PDF)', url: AGNR_DOC('ENSP%20FourYrPlan_BSOS%20GlobalEnvChange.pdf') },
    { title: 'Land Use four-year plan (PDF)', url: AGNR_DOC('ENSP%20FourYrPlan_BSOS%20LandUse.pdf') },
    { title: 'Environmental Geosciences and Restoration four-year plan (PDF)', url: AGNR_DOC('ENSPFourYrPlan_CMNS%20EnvGeoscience.pdf') },
    { title: 'Environmental Economics sample graduation plan (PDF)', url: 'https://ensp.umd.edu/sites/ensp.umd.edu/files/files/documents/4yr_GenEd_EnvEcon_1608.pdf' },
  ],
  totalCredits: 120,
  sampleCredits: 126,
  options: [
    { id: 'ag', name: 'Environment and Agriculture (AGNR)', default: true, note: 'The college’s sheet, with PLSC112 + PLSC113 (the catalog’s crop science course) in place of the sheet’s PLSC101, and an Applied Science and Policy course in a Gen Ed slot.' },
    { id: 'econ', name: 'Environmental Economics, Track 2 (AGNR)', sample: ECON_T2, sampleCredits: 122, note: 'The program’s 2020 sample plan. It comes to 119 credits, so TerpLaunch adds an elective in Year 4 Spring.' },
    { id: 'econ-t1', name: 'Environmental Economics, Track 1 (AGNR)', sample: ECON_T1, sampleCredits: 123, note: 'No Track 1 plan is posted. TerpLaunch laid it out like the Track 2 plan, with ECON300, STAT400 and ECON326 in place of ECON230 and AREC326.' },
    { id: 'soil', name: 'Soil, Water, and Land Resources (AGNR)', sample: SOIL, sampleCredits: 121, note: 'The college’s sheet, with ECON200 in a Gen Ed slot for the fourth science group.' },
    { id: 'wild', name: 'Wildlife Ecology and Management (AGNR)', sample: WILD, sampleCredits: 124, note: 'The college’s sheet, with ECON200 in a Gen Ed slot for the fourth science group.' },
    { id: 'cult', name: 'Culture and the Environment (BSOS)', sample: CULT, sampleCredits: 121, note: 'The program’s sample plan (Fall 2016), with GEOG140 for its GEOG130, which isn’t offered now. It comes to 118 credits, so TerpLaunch adds an elective in Year 4 Spring.' },
    { id: 'pol', name: 'Environmental Politics and Policy (BSOS)', sample: POL, sampleCredits: 122, note: 'The program’s sample plan (Fall 2016), with GEOG140 for the fourth science group. It comes to 119 credits, so TerpLaunch adds an elective in Year 1 Spring.' },
    { id: 'gec', name: 'Global Environmental Change (BSOS)', sample: GEC, sampleCredits: 125, note: 'The college’s PDF, with an Applied Science and Policy course in place of a free elective.' },
    { id: 'lu', name: 'Land Use (BSOS)', sample: LU, sampleCredits: 123, note: 'The college’s PDF.' },
    { id: 'mar', name: 'Marine and Coastal Management (BSOS)', sample: MAR, sampleCredits: 120, note: 'The program’s sample plan (Fall 2016).' },
    { id: 'bio', name: 'Biodiversity and Conservation Biology (CMNS)', sample: BIO, sampleCredits: 121, note: 'The program’s sample plan (Fall 2016).' },
    { id: 'geo', name: 'Environmental Geosciences and Restoration (CMNS)', sample: GEO, sampleCredits: 125, note: 'The college’s PDF.' },
    { id: 'ej', name: 'Environmental Justice (SPHL)', sample: EJ, sampleCredits: 122, note: 'The program’s sample plan (Fall 2016), with AAAS101 (formerly AASP101).' },
  ],

  groups: [
    // ENSP core, for every concentration
    { id: 'ensp-core', title: 'ENSP101, ENSP102 and the senior capstone', kind: 'all', minGrade: 'C-', items: ['ENSP101', 'ENSP102', 'ENSP400'], note: 'ENSP400 needs senior standing. A 2.0 average across the major.' },
    { id: 'ensp-calc', title: 'Calculus', kind: 'pick', count: 1, minGrade: 'C-', from: ['MATH120', 'MATH136', 'MATH140'] },
    { id: 'ensp-stats', title: 'Statistics', kind: 'pick', count: 1, option: NOT_ECON, minGrade: 'C-', from: ['BIOM301', 'SOCY201', 'PSYC200', 'GEOG306', 'ECON321'] },
    {
      id: 'ensp-stats-econ', title: 'Statistics', kind: 'pick', count: 1, option: ECON, minGrade: 'C-',
      from: ['BIOM301', 'SOCY201', 'PSYC200', 'GEOG306', 'ECON321', 'STAT400', 'ECON230', 'BMGT230'],
      note: 'In Environmental Economics, the track’s statistics course (ECON321 or STAT400; ECON230 or BMGT230) counts here too.',
    },
    {
      id: 'ensp-sciences', title: 'One course from each of four of the five groups', kind: 'pick', count: 4, minGrade: 'C-',
      areas: {
        bio: ['BSCI160+BSCI180', 'BSCI160+BSCI161'],
        chem: ['CHEM131+CHEM132'],
        earth: ['AOSC200+AOSC201', 'ENST200', 'GEOG201+GEOG211', 'GEOL100+GEOL110', 'GEOL120+GEOL110'],
        econ: ['AREC240', 'AREC241', 'ECON200'],
        geog: ['GEOG130', 'GEOG140', 'GEOG170', 'GEOG202'],
      },
      areaTitles: { bio: 'Biology', chem: 'Chemistry', earth: 'Earth Sciences', econ: 'Economics', geog: 'Geography' },
      areaRule: { minAreas: 4, maxPerArea: 1 },
      note: 'Some concentrations name which of these to take; their requirements below say so.',
    },

    // Environment and Agriculture
    req('ag-fund', 'ag', 'Environment and Agriculture: fundamentals and background', ['ANSC101+ANSC103', 'BSCI170', 'BSCI180|BSCI171', 'BSCI222|PLSC203', 'CHEM231+CHEM232', 'PLSC112+PLSC113'],
      'The catalog prints CHEM131 & CHEM232 here; the concentration sheet says CHEM231/232 (Organic Chemistry I), which TerpLaunch follows.'),
    { id: 'ag-gis', title: 'Environment and Agriculture: two cartography, remote sensing and GIS courses (6 credits)', kind: 'pick', count: 2, credits: 6, option: 'ag', minGrade: 'C-', from: ['GEOG272', 'GEOG475', 'GEOG472', 'GEOG373|ENST415', 'GEOG473'] },
    req('ag-intern', 'ag', 'Environment and Agriculture: internship', ['ENSP386']),
    open('ag-rest', 'ag', 'Environment and Agriculture: five restricted electives in one area (15-19 credits)', 15, list('environment-and-agriculture'),
      'Area 1 is crop production and plant protection; Area 2 is human dimensions. All five come from one area.'),

    // Environmental Economics
    req('econ-macro', ECON, 'Environmental Economics: ECON201', ['ECON201']),
    req('econ-t1-req', 'econ-t1', 'Environmental Economics, Track 1 (for Ph.D. programs and quantitative careers)', ['MATH141', 'ECON321|STAT400', 'ECON326'],
      'ECON326 and ECON321 need ECON300 (the sheet says MATH241 plus a statistics course can stand in). The program suggests Area 4 electives or a math minor.'),
    req('econ-t2-req', 'econ', 'Environmental Economics, Track 2 (for policy and law programs and careers)', ['ECON230|BMGT230', 'AREC326|ECON326']),
    one('econ-t2-more', 'econ', 'Environmental Economics, Track 2: one more course', ['MATH121', 'MATH141', 'ECON424', 'AREC422', 'AREC380', 'AREC382', 'ENSP305', 'ENSP306'],
      'ENSP305 or ENSP306 here can’t also be your Applied Science and Policy course.'),
    open('econ-inside', ECON, 'Environmental Economics: five restricted electives inside economics (15 credits)', 15, list('environmental-economics'),
      'Four from the sheet’s first list and one from its second. None can double-count with another concentration requirement.'),
    open('econ-outside', ECON, 'Environmental Economics: four restricted electives outside economics, in one supporting area (12 credits)', 12, list('environmental-economics'),
      'Area 1 social science or Area 3 life science: at least 9 credits at the 300-400 level. Area 2 is earth science; Area 4 prepares for graduate work in environmental economics.'),

    // Soil, Water, and Land Resources
    req('soil-req', 'soil', 'Soil, Water, and Land Resources: GEOG272 and geomorphology', ['GEOG272', 'GEOL340|GEOG340']),
    one('soil-hydro', 'soil', 'Soil, Water, and Land Resources: one hydrology course', ['GEOL451', 'GEOL452', 'ENST417']),
    { id: 'soil-skills', title: 'Soil, Water, and Land Resources: two skill-development courses', kind: 'pick', count: 2, option: 'soil', minGrade: 'C-', from: ['ENST301+ENST302+ENST303', 'ENST415', 'ENST423'], note: 'The three 1-credit field soil morphology courses count as one choice.' },
    { id: 'soil-depth', title: 'Soil, Water, and Land Resources: two depth courses', kind: 'pick', count: 2, option: 'soil', minGrade: 'C-', from: ['ENST411', 'ENST414', 'ENST417', 'ENST421', 'ENST422'] },
    open('soil-rest', 'soil', 'Soil, Water, and Land Resources: restricted electives (at least 3 courses, 9 credits)', 9, list('soil-water-and-land-resources')),

    // Wildlife Ecology and Management
    req('wild-req', 'wild', 'Wildlife Ecology and Management: required courses', ['BSCI170', 'BSCI180|BSCI171', 'ENST214', 'BSCI222', 'CHEM231+CHEM232', 'ENST460', 'BSCI361', 'PHYS121', 'ENSP305'],
      'ENSP305 here can’t also be your Applied Science and Policy course.'),
    one('wild-intern', 'wild', 'Wildlife Ecology and Management: internship or research (3-6 credits)', ['ENSP386', 'ENSP499']),
    open('wild-rest', 'wild', 'Wildlife Ecology and Management: six restricted electives, three in each area (18 credits)', 18, list('wildlife-ecology-and-management'),
      'Area 1 is ecological and taxonomic dimensions; Area 2 is management.'),

    // Culture and the Environment
    req('cult-req', 'cult', 'Culture and the Environment: ANTH222 and ANTH322', ['ANTH222', 'ANTH322']),
    one('cult-pair', 'cult', 'Culture and the Environment: one anthropology pair', ['ANTH240+ANTH340', 'ANTH260+ANTH360']),
    open('cult-anth', 'cult', 'Culture and the Environment: restricted electives in anthropology (at least 4 courses, 12 credits)', 12, list('culture-environment'), 'At least 6 credits at the 300-400 level.'),
    open('cult-outside', 'cult', 'Culture and the Environment: restricted electives outside anthropology (15 credits)', 15, list('culture-environment'), 'Including 9 credits from one department.'),
    open('cult-field', 'cult', 'Culture and the Environment: applied field methods (3-6 credits)', 3, list('culture-environment')),

    // Environmental Politics and Policy
    req('pol-req', 'pol', 'Environmental Politics and Policy: required courses', ['ECON201', 'GVPT170', 'GVPT200', 'GVPT280', 'GVPT306', 'GVPT417', 'ENSP330'],
      'ENSP330 here can’t also be your Applied Science and Policy course.'),
    {
      id: 'pol-gvpt', title: 'Environmental Politics and Policy: one GVPT course of your choice', kind: 'pick', count: 1, option: 'pol', minGrade: 'C-',
      from: ['GVPT2xx', 'GVPT3xx', 'GVPT4xx'], exclude: ['GVPT200', 'GVPT280', 'GVPT306', 'GVPT417'], note: '200-, 300- or 400-level, with your advisor’s approval.',
    },
    open('pol-rest', 'pol', 'Environmental Politics and Policy: six restricted electives (18 credits)', 18, list('environmental-politics-and-policy'), 'The sample plan counts ENSP386 as one.'),

    // Global Environmental Change
    req('gec-lower', 'gec', 'Global Environmental Change: lower-level requirements', ['GEOL100', 'MATH141|MATH121', 'PHYS161+PHYS174|PHYS121', 'CHEM231+CHEM232', 'ENST200|GEOL102']),
    req('gec-upper', 'gec', 'Global Environmental Change: upper-level requirements', ['BSCI361|GEOG342', 'GEOG331', 'GEOG301|GEOG345', 'GVPT306|ENSP340|ENSP342|ENSP350', 'GEOG442|AOSC400|GEOL437', 'ENSP386'],
      'An ENSP course here can’t also be your Applied Science and Policy course.'),
    open('gec-tech', 'gec', 'Global Environmental Change: techniques and methods (9 credits)', 9, list('global-environmental-change'), 'The sample plan takes GEOG373 and GEOG272.'),
    open('gec-rest', 'gec', 'Global Environmental Change: restricted electives (9 credits)', 9, list('global-environmental-change'),
      '6 credits from one area and 3 from the other: Area 1 is physical and biological components; Area 2 is human dimensions.'),

    // Land Use
    one('lu-focus', 'lu', 'Land Use: one lower-level focus course', ['GEOG130', 'GEOG140', 'ENST200']),
    req('lu-req', 'lu', 'Land Use: techniques and methods, application and synthesis', ['GEOG272', 'GEOG373', 'ENSP386', 'GEOG431']),
    open('lu-rest', 'lu', 'Land Use: eight restricted electives (22-24 credits)', 24, list('land-use'),
      'At least one course (3 credits) from each of the five areas: social and cultural, technical skills, regional, ecological, and international dimensions.'),

    // Marine and Coastal Management
    req('mar-req', 'mar', 'Marine and Coastal Management: required courses', ['AOSC375|GEOL375', 'ENSP342', 'GEOG441', 'ENST450', 'GEOG272', 'GEOG373', 'ENSP386'],
      'ENSP342 here can’t also be your Applied Science and Policy course. The concentration sheet says ENST450 is no longer required and an advisor-approved course can take its place. The catalog lists the synthesis requirement (ENSP386) as 6 credits; the sheet says 3.'),
    open('mar-rest', 'mar', 'Marine and Coastal Management: five restricted electives (15 credits)', 15, list('marine-and-coastal-management'),
      'At least two from Area 1 (coastal science, 300-400 level) and at least one from Area 2 (management).'),

    // Biodiversity and Conservation Biology
    req('bio-req', 'bio', 'Biodiversity and Conservation Biology: required courses', ['BSCI170', 'BSCI180|BSCI171', 'BSCI207', 'BSCI222', 'BSCI361', 'BSCI363', 'BSCI370', 'CHEM231+CHEM232', 'CHEM241+CHEM242', 'MATH141|MATH121|MATH135']),
    open('bio-rest', 'bio', 'Biodiversity and Conservation Biology: five restricted electives (15 credits)', 15, list('biodiversity-and-conservation-biology')),

    // Environmental Geosciences and Restoration
    req('geo-req', 'geo', 'Environmental Geosciences and Restoration: basic sciences and upper-level requirements', ['CHEM231+CHEM232', 'MATH141', 'PHYS161+PHYS174|PHYS141', 'BSCI361', 'GEOL340', 'GEOL451|GEOL452', 'GEOL453', 'ENSP386']),
    open('geo-depth', 'geo', 'Environmental Geosciences and Restoration: areas of depth (at least 5 classes, 15 credits)', 15, list('environmental-geosciences-and-restoration'),
      'At least 6 credits in each of two areas, or 9 credits in one: techniques and application, environmental restoration, surficial geology, deep-earth geology.'),

    // Environmental Justice
    req('ej-req', 'ej', 'Environmental Justice: required courses', ['AAAS101', 'EPIB301', 'ENSP330', 'ENSP386|MIEH309', 'ENSP370', 'GBHL200', 'GEOG373|ENSP305', 'MIEH300', 'MIEH330', 'MIEH331', 'SPHL100', 'URSP250'],
      'ENSP courses here can’t also be your Applied Science and Policy course.'),
    open('ej-rest', 'ej', 'Environmental Justice: restricted electives (12 credits)', 12, list('environmental-justice')),

    // Last, so it takes a course no concentration requirement used
    {
      id: 'ensp-applied', title: 'Applied Science and Policy (junior or senior year)', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['ENSP305', 'ENSP306', 'ENSP330', 'ENSP340', 'ENSP342', 'ENSP350', 'ENSP370'],
      note: 'It can’t double-count with another requirement of your concentration.',
    },
  ],

  benchmarks: [
    { by: 30, items: ['ENSP101|ENSP102', 'MATH120|MATH136|MATH140'], minGrade: 'C-', note: 'By the end of two semesters in ENSP (TerpLaunch counts that as 30 credits), plus two of: an ENSP economics course, BSCI160 with its lab, CHEM131/132, or an ENSP earth science with lab.' },
    { by: 60, items: ['ENSP101', 'ENSP102'], minGrade: 'C-', note: 'By the end of four semesters (60 credits): calculus, two ENSP core lab sciences, and the courses your concentration’s sheet lists for this point; declare a concentration.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'note', text: 'C- or better in every course used for the ENSP core and your concentration, and a 2.0 average across them.' },
  ],

  sample: AG,
};
