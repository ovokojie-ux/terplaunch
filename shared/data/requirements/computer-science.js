// Computer Science, B.S. (General Track). Copied by hand from the department's own pages, read Dec 4, 2026.
// Format: see shared/data/requirements/index.js.
export default {
  id: 'computer-science',
  name: 'Computer Science',
  degree: 'B.S.',
  college: 'CMNS',
  subjects: ['CMSC'],
  track: 'General Track',
  effective: 'Students who started at UMD in Fall 2024 or later',
  sources: [
    { title: 'Degree Requirements for the CS Major (Department of Computer Science)', url: 'https://undergrad.cs.umd.edu/degree-requirements-cs-major' },
    { title: 'CS track checklists and sample General Track plan (department Google Sheet)', url: 'https://docs.google.com/spreadsheets/d/18U7bde-gPG_Bzu-EUTZAZl4PTGI8GQkcPbJRAKRKX5I/edit' },
  ],
  totalCredits: 120,

  groups: [
    {
      id: 'cs-lower', title: 'Lower-level math and computer science', kind: 'all', minGrade: 'C-',
      items: ['MATH140', 'MATH141', 'CMSC131|CMSC133|CMSC141', 'CMSC132|CMSC142', 'CMSC216', 'CMSC250', 'CMSC330', 'CMSC351'],
      note: 'CMSC141 and CMSC142 (Programming with Purpose) are listed on the department checklist as alternatives to CMSC131 and CMSC132.',
    },
    {
      id: 'cs-stat', title: 'One STAT 400-level course with a MATH141 prerequisite', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['STAT4xx'], where: { prereq: 'MATH141', notCrossListed: 'CMSC' },
      note: 'Cannot be cross-listed with CMSC.',
    },
    {
      id: 'cs-math', title: 'One more MATH, AMSC, or STAT course with a MATH141 prerequisite', kind: 'pick', count: 1, minGrade: 'C-',
      from: ['MATHxxx', 'AMSCxxx', 'STATxxx'], where: { prereq: 'MATH141', notCrossListed: 'CMSC' },
      note: 'The sample plan uses a MATH 240-level course here (for example MATH240, MATH241 or MATH246).',
    },
    {
      id: 'cs-areas', title: '5 upper-level CS courses from at least 3 areas (no more than 3 from one area)', kind: 'pick', count: 5, minGrade: 'C-',
      areas: {
        1: ['CMSC411', 'CMSC412', 'CMSC414', 'CMSC416', 'CMSC417'],
        2: ['CMSC420', 'CMSC421', 'CMSC422', 'CMSC423', 'CMSC424', 'CMSC426', 'CMSC427', 'CMSC470', 'CMSC471', 'CMSC472'],
        3: ['CMSC430', 'CMSC431', 'CMSC433', 'CMSC434', 'CMSC435', 'CMSC436', 'CMSC471'],
        4: ['CMSC451', 'CMSC452', 'CMSC454', 'CMSC456', 'CMSC457', 'CMSC474'],
        5: ['CMSC460|CMSC466'],
      },
      areaTitles: { 1: 'Area 1: Systems', 2: 'Area 2: Information Processing', 3: 'Area 3: Software Engineering and Programming Languages', 4: 'Area 4: Theory', 5: 'Area 5: Numerical Analysis' },
      areaRule: { minAreas: 3, maxPerArea: 3 },
      note: 'Some CMSC498 Selected Topics courses also count, but only in the semesters the department names, so they are not planned ahead here. CMSC471 counts for Area 2 or Area 3.',
    },
    {
      id: 'cs-electives', title: '6 credits of CMSC 300- or 400-level electives', kind: 'pick', credits: 6, minGrade: 'C-',
      from: ['CMSC3xx', 'CMSC4xx'], exclude: ['CMSC330', 'CMSC351'],
      note: 'Three 1-credit STICs (CMSC388, 389, 398) equal one 3-credit elective. Only one capstone (CMSC473 or CMSC476) counts.',
    },
    {
      id: 'cs-ulc', title: 'Upper-level concentration: 12 credits of 300- or 400-level courses in one subject outside CS', kind: 'pick', credits: 12,
      from: ['****3xx', '****4xx'], excludeDept: ['CMSC'], sameDept: true, where: { notCrossListed: 'CMSC' },
      note: 'Needs a 1.7 average in these courses. A minor or second major can count here, except a few (for example Information Science). Check with your advisor.',
    },
  ],

  benchmarks: [
    { by: 45, items: ['MATH140', 'CMSC131|CMSC133|CMSC141', 'CMSC132|CMSC142'], minGrade: 'B-', note: 'Gateway courses. B- or higher for students who started in Fall 2024 or later (C- before that). AP credit does not count toward the 45.' },
    { by: 75, items: ['CMSC330', 'CMSC351', '#cs-stat'], minGrade: 'C-', note: 'The third item can be the STAT 400-level course or the extra MATH/AMSC/STAT course.' },
  ],

  rules: [
    { type: 'totalCredits', min: 120 },
    { type: 'maxCreditsPerTerm', title: 'CMNS limit: 17 credits per semester', max: 17 },
    { type: 'note', text: '2.0 GPA in all courses taken at UMD and elsewhere at each benchmark.' },
  ],

  // The department's sample General Track plan (14 + 17 + 15 + 15 + 16 + 15 + 15 + 13 = 120 credits).
  sample: [
    { label: 'Year 1 Fall', items: ['CMSC131', 'MATH140', 'ENGL101', '@FSOC'] },
    { label: 'Year 1 Spring', items: ['CMSC132', 'MATH141', '@DSHU', '@SCIS', '@DSHS'] },
    { label: 'Year 2 Fall', items: ['CMSC216', 'CMSC250', '#cs-math:4', '@DSHU'] },
    { label: 'Year 2 Spring', items: ['CMSC330', 'CMSC351', '#cs-stat', '@SCIS', '@DSHS'] },
    { label: 'Year 3 Fall', items: ['#cs-areas', '#cs-electives', '#cs-ulc', '@DVUP', '@DSNL:4'] },
    { label: 'Year 3 Spring', items: ['#cs-areas', '#cs-electives', '#cs-ulc', '@FSPW', '@DSNS'] },
    { label: 'Year 4 Fall', items: ['#cs-areas', '#cs-areas', '#cs-ulc', '@DSSP', '~3'] },
    { label: 'Year 4 Spring', items: ['#cs-areas', '#cs-ulc', '@DVCC', '@DSSP', '~1'] },
  ],
};
