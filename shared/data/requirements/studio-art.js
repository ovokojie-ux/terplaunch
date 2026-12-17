// Studio Art, B.A. Copied by hand from the 2026-2027 Undergraduate Catalog (the Art major and the College of Arts and
// Humanities pages) and the department's three sample four-year plans, read Dec 17, 2026.
// Format: see shared/data/requirements/index.js.
//
// Everyone starts in Track 1, the open B.A. Track 2 (Advanced Specialization) and Track 3 (Graphic Design) take a
// competitive portfolio review. "Art Theory" electives are ARTT courses the department counts as theory; the catalog
// doesn't print that list, so ask an Art advisor which ones count.
import { arhuGroups, ARHU_SOURCE, ARHU_UPPER_NOTE } from './_colleges.js';

const CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/art/art-major/';
const OPEN_OR_ADVANCED = ['open', 'advanced'];
const [arhu158, arhuGlobal] = arhuGroups();

export default {
  id: 'studio-art',
  name: 'Studio Art',
  degree: 'B.A.',
  college: 'ARHU',
  subjects: ['ARTT'],
  read: '2026-12-17',
  effective: '2026-2027 Undergraduate Catalog',
  sources: [
    { title: 'Art Major, 2026-2027 Undergraduate Catalog', url: CATALOG },
    ARHU_SOURCE,
    { title: 'Studio Art sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1AKJNiU7YmO-IrnINLLeJ0dM-tcs6ygQL/view' },
    { title: 'Studio Art with Advanced Specialization sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1KOTZOsCIo1SGWpzG31tUPuXOK9ZphGaY/view' },
    { title: 'Studio Art, Graphic Design concentration sample four-year plan (ARHU, Google Drive)', url: 'https://drive.google.com/file/d/1nwR3mYqtz0nQqGjc37kDTFbNhe-0LLHe/view' },
  ],
  totalCredits: 120,
  sampleCredits: 121,
  unverified: Object.fromEntries(['ARTT488', 'ARTT499'].map(c => [c, 'In the 2026-2027 catalog; not in Testudo (Fall 2026, Spring 2027) or PlanetTerp.'])),
  options: [
    { id: 'open', name: 'Track 1: Studio Art (open B.A.)', default: true },
    {
      id: 'advanced', name: 'Track 2: Advanced Specialization (portfolio review)',
      note: 'Apply after two 3xx-level ARTT courses, with a 400-level ARTT course done or under way.',
      // The Advanced Specialization plan (3 per course, 4 for the lab science).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '#arhu-158', 'ARTT100', '#studio-arth-diversity@DSHU+DVUP'] },
        { label: 'Year 1 Spring', items: ['@FSAR', '@DSHS+SCIS', '@DSHU', 'ARTT110', 'ARTT150'] },
        { label: 'Year 2 Fall', items: ['@DSHS+SCIS', '#arhu-global', 'ARTT200', '#studio-arth-diversity@DVUP', '~3'] },
        { label: 'Year 2 Spring', items: ['@DSNS', '@FSOC', '#arhu-global', 'ARTT210', 'ARTT255'] },
        { label: 'Year 3 Fall', items: ['@DSNL:4', '#studio-intermediate', '#studio-intermediate', '#studio-arth-upper', '~3'] },
        { label: 'Year 3 Spring', items: ['@FSPW', '#studio-intermediate', '#studio-3xx', '#studio-4xx', '~3'] },
        { label: 'Year 4 Fall', items: ['@DSSP', '#studio-spec-seminar', '#studio-spec', '#studio-arth-upper-2', '~3'] },
        { label: 'Year 4 Spring', items: ['#studio-spec', '#studio-spec', '#studio-4xx-or-theory', '~3', '~3'] },
      ],
    },
    {
      id: 'graphic-design', name: 'Track 3: Graphic Design (portfolio review)',
      note: 'Apply once the Foundation courses are done or under way; the Graphic Design courses are restricted to admitted students.',
      // The Graphic Design plan (3 per course, 4 for the lab science).
      sample: [
        { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '#arhu-158', 'ARTT100', '#studio-arth-diversity@DSHU+DVUP'] },
        { label: 'Year 1 Spring', items: ['@FSAR', '@DSHS+SCIS', '@DSHU', 'ARTT110', 'ARTT150'] },
        { label: 'Year 2 Fall', items: ['@DSHS+SCIS', '#arhu-global', 'ARTT200', '#studio-arth-diversity@DVUP', '~3'] },
        { label: 'Year 2 Spring', items: ['@DSNS', '@FSOC', '#arhu-global', 'ARTT210', 'ARTT255'] },
        { label: 'Year 3 Fall', items: ['@DSNL:4', 'ARTT355', 'ARTT356', '#studio-gd-art', '~3'] },
        { label: 'Year 3 Spring', items: ['@FSPW', 'ARTT357', 'ARTT361', '#studio-gd-art', '~3'] },
        { label: 'Year 4 Fall', items: ['@DSSP', 'ARTT454', '#studio-gd-electives', '#studio-arth-upper', '~3'] },
        { label: 'Year 4 Spring', items: ['ARTT458', 'ARTT455', '#studio-gd-electives', '~3', '~3'] },
      ],
    },
  ],

  groups: [
    arhu158,
    arhuGlobal,
    { id: 'studio-foundation', title: 'Foundation courses', kind: 'all', minGrade: 'C-', items: ['ARTT100', 'ARTT110', 'ARTT150', 'ARTT200', 'ARTT210', 'ARTT255'] },
    {
      id: 'studio-intermediate', title: 'Intermediate courses: three, from at least two areas', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: OPEN_OR_ADVANCED,
      areas: { painting: ['ARTT320'], sculpture: ['ARTT330', 'ARTT331', 'ARTT333'], printmaking: ['ARTT340', 'ARTT341', 'ARTT343'], digital: ['ARTT370'] },
      areaTitles: { painting: 'Painting', sculpture: 'Sculpture', printmaking: 'Printmaking', digital: 'Digital Media' },
      areaRule: { minAreas: 2 },
    },
    // Track 3
    { id: 'studio-gd-core', title: 'Graphic Design required courses', kind: 'all', minGrade: 'C-', option: 'graphic-design', items: ['ARTT355', 'ARTT356', 'ARTT357', 'ARTT361', 'ARTT454', 'ARTT455', 'ARTT458'] },
    {
      id: 'studio-gd-electives', title: 'Graphic Design electives (6 credits)', kind: 'pick', credits: 6, minGrade: 'C-', option: 'graphic-design',
      from: ['ARTT386', 'ARTT456', 'ARTT457', 'ARTT459', 'ARTT488', 'ARTT499'],
      note: 'ARTT386 counts only as a Graphic Design internship. Not every course is offered every semester; some run in summer or winter.',
    },
    { id: 'studio-gd-art', title: 'ARTT 3xx-4xx art electives (6 credits)', kind: 'pick', credits: 6, minGrade: 'C-', option: 'graphic-design', from: ['ARTT3xx', 'ARTT4xx'] },
    // Tracks 1 and 2 (checked before Track 2's studios, which can include a 3xx course)
    { id: 'studio-3xx', title: 'One 3xx-level ARTT elective', kind: 'pick', count: 1, minGrade: 'C-', option: OPEN_OR_ADVANCED, from: ['ARTT3xx'] },
    // Track 2
    {
      id: 'studio-spec-seminar', title: 'Advanced Specialization Seminar', kind: 'all', minGrade: 'C-', option: 'advanced', items: ['ARTT481'],
      note: 'Students in the Department Honors Program may take the Honors Seminar instead.',
    },
    {
      id: 'studio-spec', title: 'Advanced Specialization studios (9 credits)', kind: 'pick', count: 3, credits: 9, minGrade: 'C-', option: 'advanced',
      from: ['ARTT4xx', 'ARTT33x', 'ARTT34x', 'ARTT353'], exclude: ['ARTT481'],
      note: 'By specialization. Digital Media: ARTT479 twice, plus one of ARTT479, ARTT353, ARTT449, an ARTT34x course or ARTT448. Painting: ARTT428 three times. Printmaking: ARTT448 twice, plus an ARTT34x course or ARTT448. Sculpture: ARTT438 twice, plus an ARTT33x course, ARTT418 or ARTT438. Intermedia: three related ARTT 4xx studios. Three credits of ARTT498 can stand in for one studio.',
    },
    // Tracks 1 and 2
    { id: 'studio-4xx', title: 'One 4xx-level ARTT elective', kind: 'pick', count: 1, minGrade: 'C-', option: OPEN_OR_ADVANCED, from: ['ARTT4xx'] },
    { id: 'studio-4xx-or-theory', title: 'One 4xx-level ARTT or Art Theory elective', kind: 'pick', count: 1, minGrade: 'C-', option: OPEN_OR_ADVANCED, from: ['ARTT4xx'] },
    // Supporting area (all tracks)
    {
      id: 'studio-arth-diversity', title: 'Two ARTH courses at the 200 level or above that count for Gen Ed Diversity', kind: 'pick', count: 2, credits: 6, minGrade: 'C-',
      from: ['ARTH2xx', 'ARTH3xx', 'ARTH4xx'],
      note: 'Each must carry a Gen Ed Diversity tag (Understanding Plural Societies or Cultural Competence).',
    },
    {
      id: 'studio-arth-upper', title: 'A 3xx-4xx ARTH or Art Theory elective', kind: 'pick', count: 1, minGrade: 'C-', from: ['ARTH3xx', 'ARTH4xx'],
      note: 'An Art Theory (ARTT) course counts too. The department recommends ARTH351. In Graphic Design, ARTT361 is the second one.',
    },
    { id: 'studio-arth-upper-2', title: 'A second 3xx-4xx ARTH or Art Theory elective', kind: 'pick', count: 1, minGrade: 'C-', option: OPEN_OR_ADVANCED, from: ['ARTH3xx', 'ARTH4xx'], note: 'An Art Theory (ARTT) course counts too.' },
  ],

  benchmarks: [],

  rules: [
    { type: 'totalCredits', min: 120 },
    ARHU_UPPER_NOTE,
    { type: 'note', text: 'C- or higher in every major course, and a 2.0 GPA in the major.' },
  ],

  // The Track 1 plan (3 per course, 4 for the lab science). ARTT110 is the plan's first Scholarship in Practice course;
  // the second has to be outside the major.
  sample: [
    { label: 'Year 1 Fall', items: ['ENGL101', '@FSMA', '#arhu-158', 'ARTT100', '#studio-arth-diversity@DSHU+DVUP'] },
    { label: 'Year 1 Spring', items: ['@FSAR', '@DSHS+SCIS', '~3', 'ARTT110', 'ARTT150'] },
    { label: 'Year 2 Fall', items: ['@DSHS+SCIS', '#arhu-global', 'ARTT200', '#studio-arth-diversity@DVUP', '~3'] },
    { label: 'Year 2 Spring', items: ['@DSNS', '@FSOC', '#arhu-global', 'ARTT210', 'ARTT255'] },
    { label: 'Year 3 Fall', items: ['@DSNL:4', '#studio-intermediate', '#studio-intermediate', '#studio-arth-upper', '~3'] },
    { label: 'Year 3 Spring', items: ['#studio-intermediate', '#studio-3xx', '#studio-4xx', '~3', '~3'] },
    { label: 'Year 4 Fall', items: ['@FSPW', '#studio-arth-upper-2', '#studio-4xx-or-theory', '~3:upper', '~3:upper'] },
    { label: 'Year 4 Spring', items: ['@DSSP', '~3:upper', '~3:upper', '~3', '~3'] },
  ],
};
