// Find it → About you (E1): the this-or-that game, favorite subjects, what matters to you, and the
// high school classes that hint at a field. Each answer points at fields from the fields map
// (shared/data/fields.js); shared/aboutYou.js turns the answers into a ranked list of fields.
//
// DRAFT (written Dec 5, 2026, waiting for review). The links between an activity and a field are
// general judgment calls, not research results; they only decide which fields to show first.
//   fields: [primary field, secondary field?]. The primary counts 1, a secondary 0.5.

export const ABOUT_YOU_STATUS = { draft: true, written: '2026-12-05', reviewedBy: null };

// Every field (except "Design your own") shows up in at least two pairs, so each gets a fair chance.
export const GAME = [
  { id: 'app-bridge', a: { text: 'Build an app people use every day', fields: ['computing'] }, b: { text: 'Design a bridge that lasts 100 years', fields: ['engineering'] } },
  { id: 'medicine-economy', a: { text: 'Figure out why a medicine works', fields: ['life', 'health'] }, b: { text: 'Figure out why an economy crashed', fields: ['business', 'society-policy'] } },
  { id: 'teach-listen', a: { text: 'Teach a kid to read', fields: ['education'] }, b: { text: 'Help a friend through a hard time', fields: ['mind-development'] } },
  { id: 'story-news', a: { text: 'Write a story people can’t put down', fields: ['humanities', 'arts'] }, b: { text: 'Report the news from your town', fields: ['media'] } },
  { id: 'puzzle-deal', a: { text: 'Solve a really hard math puzzle', fields: ['math-physical'] }, b: { text: 'Talk your way into a great deal', fields: ['business'] } },
  { id: 'outdoors-lab', a: { text: 'Spend the day on a farm or in a forest', fields: ['environment'] }, b: { text: 'Spend the day in a lab with a microscope', fields: ['life'] } },
  { id: 'abroad-past', a: { text: 'Live abroad and learn a new language', fields: ['languages'] }, b: { text: 'Dig into what happened 500 years ago', fields: ['humanities'] } },
  { id: 'stage-backstage', a: { text: 'Perform on stage', fields: ['arts'] }, b: { text: 'Run the show from behind the scenes', fields: ['business', 'media'] } },
  { id: 'park-poster', a: { text: 'Design a park or a neighborhood', fields: ['built-environment', 'environment'] }, b: { text: 'Design a poster, a game, or a website', fields: ['arts', 'computing'] } },
  { id: 'court-patient', a: { text: 'Argue a case in court', fields: ['society-policy'] }, b: { text: 'Help a patient feel better', fields: ['health'] } },
  { id: 'startup-law', a: { text: 'Start your own business', fields: ['business'] }, b: { text: 'Change a law to make things fairer', fields: ['society-policy'] } },
  { id: 'robot-stars', a: { text: 'Build a robot', fields: ['engineering', 'computing'] }, b: { text: 'Study the stars and planets', fields: ['math-physical'] } },
  { id: 'coach-building', a: { text: 'Coach a team', fields: ['education', 'health'] }, b: { text: 'Plan a city’s next big building', fields: ['built-environment', 'engineering'] } },
  { id: 'people-cultures', a: { text: 'Understand why people do what they do', fields: ['mind-development'] }, b: { text: 'Understand how cultures around the world differ', fields: ['languages', 'society-policy'] } },
  { id: 'food-video', a: { text: 'Grow food that feeds more people', fields: ['environment', 'life'] }, b: { text: 'Make a video that millions watch', fields: ['media', 'arts'] } },
  { id: 'hackers-community', a: { text: 'Keep a computer network safe from hackers', fields: ['computing'] }, b: { text: 'Keep a whole community healthy', fields: ['health'] } },
];

export const SUBJECTS = [
  { id: 'math', name: 'Math', fields: ['math-physical', 'computing'] },
  { id: 'biology', name: 'Biology', fields: ['life', 'health'] },
  { id: 'chemistry', name: 'Chemistry', fields: ['math-physical', 'life'] },
  { id: 'physics', name: 'Physics', fields: ['math-physical', 'engineering'] },
  { id: 'computer-science', name: 'Computer science', fields: ['computing'] },
  { id: 'engineering', name: 'Engineering or tech ed', fields: ['engineering'] },
  { id: 'environmental', name: 'Environmental science', fields: ['environment'] },
  { id: 'health', name: 'Health or PE', fields: ['health'] },
  { id: 'english', name: 'English', fields: ['humanities', 'media'] },
  { id: 'history', name: 'History', fields: ['humanities', 'society-policy'] },
  { id: 'government', name: 'Government or civics', fields: ['society-policy'] },
  { id: 'economics', name: 'Economics', fields: ['business', 'society-policy'] },
  { id: 'business', name: 'Business or marketing', fields: ['business'] },
  { id: 'psychology', name: 'Psychology', fields: ['mind-development'] },
  { id: 'languages', name: 'A world language', fields: ['languages'] },
  { id: 'art', name: 'Art', fields: ['arts', 'built-environment'] },
  { id: 'music', name: 'Music', fields: ['arts'] },
  { id: 'theater', name: 'Theater or dance', fields: ['arts'] },
  { id: 'journalism', name: 'Journalism or media', fields: ['media'] },
  { id: 'teaching', name: 'Helping in a classroom', fields: ['education'] },
];
export const MAX_SUBJECTS = 4;

// What matters to you in a job. Some point at fields; pay and stability are kept for later steps
// (major matches use them with pay data), so they don't push any field up here.
export const VALUES = [
  { id: 'helping', name: 'Helping people directly', fields: ['health', 'education'] },
  { id: 'creating', name: 'Making creative things', fields: ['arts', 'media'] },
  { id: 'building', name: 'Building things that work', fields: ['engineering', 'computing'] },
  { id: 'puzzles', name: 'Solving puzzles', fields: ['math-physical', 'computing'] },
  { id: 'outdoors', name: 'Working outdoors', fields: ['environment', 'built-environment'] },
  { id: 'leading', name: 'Leading a team', fields: ['business', 'society-policy'] },
  { id: 'fairness', name: 'Making society fairer', fields: ['society-policy', 'mind-development'] },
  { id: 'discovering', name: 'Discovering something new', fields: ['life', 'math-physical'] },
  { id: 'world', name: 'Working with people from around the world', fields: ['languages', 'business'] },
  { id: 'pay', name: 'Earning a high salary', fields: [] },
  { id: 'stable', name: 'A steady, secure job', fields: [] },
  { id: 'flexible', name: 'A flexible schedule', fields: [] },
];
export const MAX_VALUES = 3;

// AP and IB exams (ids from shared/examCredit.js) → fields, by what the exam's name says.
export const EXAM_FIELDS = [
  [/computer-science|cybersecurity|networking|information-technology/, ['computing']],
  [/calculus|precalculus|statistics|analysis-approaches|applications-interpretation/, ['math-physical', 'computing']],
  [/physics/, ['math-physical', 'engineering']],
  [/chemistry/, ['math-physical', 'life']],
  [/biology/, ['life', 'health']],
  [/environmental/, ['environment']],
  [/sports-exercise/, ['health']],
  [/psychology/, ['mind-development']],
  [/economics|business/, ['business', 'society-policy']],
  [/government|politics/, ['society-policy']],
  [/geography/, ['society-policy', 'environment']],
  [/anthropology|african-american/, ['society-policy', 'humanities']],
  [/history|philosophy|religion|latin|greek/, ['humanities']],
  [/english/, ['humanities', 'media']],
  [/film/, ['media', 'arts']],
  [/design-technology/, ['built-environment', 'engineering']],
  [/art|music|dance|theatre/, ['arts']],
  [/language|chinese|french|german|italian|japanese|spanish|arabic|hebrew|hindi|korean|persian|portuguese|russian|swahili|thai/, ['languages']],
];

// Major matches (E3): favorite subjects and values → UMD Admissions' own interest tags for majors
// (shared/data/programs.js INTERESTS). Same draft status as above: judgment calls, waiting for review.
export const SUBJECT_INTERESTS = {
  math: ['Data & Analysis', 'Natural & Physical Sciences'],
  biology: ['Natural & Physical Sciences', 'Health & Wellness', 'Plants & Animals'],
  chemistry: ['Natural & Physical Sciences'],
  physics: ['Natural & Physical Sciences', 'Engineering & Technology'],
  'computer-science': ['Data & Analysis', 'Engineering & Technology'],
  engineering: ['Engineering & Technology', 'Design & Planning'],
  environmental: ['Environment & Natural Resources', 'Plants & Animals'],
  health: ['Health & Wellness'],
  english: ['Communication & Literature'],
  history: ['Cultures & Languages', 'Policy & Social Justice'],
  government: ['Policy & Social Justice'],
  economics: ['Business & Entrepreneurship', 'Data & Analysis'],
  business: ['Business & Entrepreneurship'],
  psychology: ['Human Behavior & Social Thought'],
  languages: ['Cultures & Languages'],
  art: ['Art & Performance', 'Design & Planning'],
  music: ['Art & Performance'],
  theater: ['Art & Performance'],
  journalism: ['Communication & Literature'],
  teaching: ['Education & Human Development'],
};
export const VALUE_INTERESTS = {
  helping: ['Health & Wellness', 'Education & Human Development'],
  creating: ['Art & Performance', 'Design & Planning'],
  building: ['Engineering & Technology', 'Design & Planning'],
  puzzles: ['Data & Analysis'],
  outdoors: ['Environment & Natural Resources', 'Plants & Animals'],
  leading: ['Business & Entrepreneurship'],
  fairness: ['Policy & Social Justice', 'Human Behavior & Social Thought'],
  discovering: ['Natural & Physical Sciences'],
  world: ['Cultures & Languages'],
};
