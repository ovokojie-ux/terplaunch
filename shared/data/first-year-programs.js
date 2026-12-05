// Find it → Your first year (E7): special programs for first-year students at UMD, and how you get in.
// Written Dec 5, 2026 from each program's own pages (linked in `sources`). Deadlines move every year and
// some pages disagree, so we give the steps and point to the program for the dates.
// `fits`: fields (shared/data/fields.js) a program is especially about. Our judgment, only used to show a
// program first; every program is open to students in any major unless its text says otherwise.

export const PROGRAMS_CHECKED = '2026-12-05';

// From FIRE's join page: "Students can participate in only one special program for first-year students."
export const ONLY_ONE = { text: 'You can be in only one special first-year program (for example Honors College, College Park Scholars, or FIRE), so pick the one you want most.', source: 'https://www.fire.umd.edu/join-info' };

export const FIRST_YEAR_PROGRAMS = [
  {
    id: 'honors', name: 'Honors College', kind: 'By invitation, with your UMD application',
    what: 'Smaller honors classes and a living-learning program: you live with and take classes alongside students in the same program.',
    how: [
      'There’s no separate application. Apply to UMD by the November 1 early action deadline and, if you’re admitted, you’re automatically considered for an Honors invitation (and merit scholarships).',
      'If you’re invited, you rank the Honors living-learning programs you want on a Program Preference Form in the Terps Application Portal.',
      'Missed it? Current UMD and transfer students can apply after a full year (two full-time semesters) with at least a 3.5 GPA.',
    ],
    fits: [],
    sources: [{ label: 'Honors College: first-year admissions', url: 'https://honors.umd.edu/prospective-students/admissions-process/first-year/' }, { label: 'Honors College FAQs', url: 'https://honors.umd.edu/faqs/' }],
    parts: [
      { id: 'gemstone', name: 'Gemstone', what: 'A four-year team research program. In the spring of your first year (GEMS102) you pitch research ideas, vote, and join a team of 10 to 15 students that works with a faculty mentor.', fits: ['engineering', 'life', 'society-policy', 'computing', 'health', 'environment'], url: 'https://gemstone.umd.edu/admissions/faq' },
      { id: 'ils', name: 'Integrated Life Sciences', what: 'For students headed into the life sciences. Admission is competitive and looks for strong high school STEM work.', fits: ['life', 'health'], url: 'https://www.ils.umd.edu/admissions' },
      { id: 'dcc', name: 'Design Cultures & Creativity', what: 'Creativity, design and technology. About 60 to 70 first-year Honors students each year.', fits: ['arts', 'media', 'computing'], url: 'https://dcc.umd.edu/about/admissions/' },
      { id: 'honors-humanities', name: 'Honors Humanities', what: 'The humanities: literature, history, philosophy, art and more.', fits: ['humanities', 'languages', 'arts'], url: 'https://arhu.umd.edu/academics/undergraduate-studies/living-and-learning-programs/honors-humanities/prospective-students' },
      { id: 'aces', name: 'ACES (cybersecurity)', what: 'Cybersecurity. You need an Honors invitation first, then a separate preference.', fits: ['computing'], url: 'https://aces.umd.edu/prospective-students-0' },
      { id: 'global-challenges', name: 'Honors Global Challenges & Solutions', what: 'Big global problems and how to work on them.', fits: ['society-policy', 'environment'], url: 'https://honors.umd.edu/living-learning-programs/honors-living-learning-programs-at-a-glance-1/' },
      { id: 'business-honors', name: 'Interdisciplinary Business Honors', what: 'Business, mixed with other fields.', fits: ['business'], url: 'https://honors.umd.edu/living-learning-programs/honors-living-learning-programs-at-a-glance-1/' },
    ],
  },
  {
    id: 'scholars', name: 'College Park Scholars', kind: 'By invitation, or nominate yourself',
    what: 'A two-year living-learning program built around a theme. Students who finish earn a citation on their transcript.',
    how: [
      'Invitations come with UMD admission. Invited students reserve a spot on a Program Preference Form by the deadline in their invitation.',
      'Not invited? Scholars says its process “is not perfect”: you can nominate yourself to be considered.',
      'Missed the form? You can ask to go on the waitlist.',
    ],
    fits: [],
    sources: [{ label: 'College Park Scholars: invited students', url: 'https://scholars-d8.umd.edu/scholars/invited-students' }, { label: 'UMD catalog: Undergraduate Studies', url: 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/undergraduate-studies/' }],
  },
  {
    id: 'fire', name: 'FIRE: First-Year Innovation & Research Experience', kind: 'By invitation, or a short application',
    what: 'Real research starting your first year, in a research “stream” led by a faculty member.',
    how: [
      'If your admission letter includes a FIRE invitation, confirm it in the Terps Application Portal by the date in the letter. That’s separate from confirming you’re coming to UMD; do both.',
      'Not invited? Apply anyway: the form asks only for your name, UID and email, no essays. Applying earlier helps.',
      'Freshmen Connection students join through a FIRE section set aside for them instead.',
    ],
    fits: ['life', 'math-physical', 'computing', 'engineering', 'environment', 'health', 'mind-development', 'society-policy'],
    sources: [{ label: 'FIRE: how to join', url: 'https://www.fire.umd.edu/join-info' }],
  },
  {
    id: 'carillon', name: 'Carillon Communities', kind: 'By invitation, or an interest form',
    what: 'A first-year living-learning community.',
    how: ['Invitations come with your acceptance letter.', 'Not invited? You can fill out an interest form for any spots left.'],
    fits: [],
    sources: [{ label: 'Carillon: invited students FAQ', url: 'https://carillon.umd.edu/invited-students/frequently-asked-questions' }],
  },
  {
    id: 'civicus', name: 'CIVICUS', kind: 'By invitation, or nominate yourself',
    what: 'A living-learning program about civic engagement, leadership and community.',
    how: ['Students who weren’t invited can send a self-nomination form.'],
    fits: ['society-policy'],
    sources: [{ label: 'CIVICUS FAQs', url: 'https://civicus.umd.edu/about-us/faqs' }],
  },
  {
    id: 'engineering-llp', name: 'Flexus and Virtus (engineering)', kind: 'For admitted engineering first-years',
    what: 'Engineering living-learning communities in the Clark School of Engineering.',
    how: ['For students admitted to engineering. You can’t combine them with another residential program.'],
    fits: ['engineering'],
    sources: [{ label: 'Virtus', url: 'https://eng.umd.edu/wie/current-students/communities/virtus' }],
  },
];

export const HOUSING_NOTE = { text: 'Every first-year student who wants to live on campus, including students in living-learning programs, signs the housing agreement by the deadline Residence Life sets (May 1 for 2026–27). Programs place you in the hall where they live.', source: 'https://reslife.umd.edu/terp-housing/apply/new-students' };
