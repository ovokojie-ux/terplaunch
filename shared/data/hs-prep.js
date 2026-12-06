// UMD's minimum high school coursework for freshman applicants, and what it says about Limited Enrollment
// Programs. Copied by hand from UMD Undergraduate Admissions, read Dec 6, 2026. UMD's pages are the authority.

export const HS_PREP_SOURCE = {
  title: 'Freshman Applicants, UMD Undergraduate Admissions',
  url: 'https://admissions.umd.edu/apply/freshman-applicants',
  lepUrl: 'https://admissions.umd.edu/academics/limited-enrollment-programs',
  checked: '2026-12-06',
};

/** "As prescribed by the Board of Regents, the university expects you, at a minimum, to have completed the following coursework by high school graduation." */
export const HS_MINIMUM = [
  { id: 'english', years: 4, label: 'English' },
  { id: 'language', years: 2, label: 'World language', official: 'foreign language' },
  { id: 'social', years: 3, label: 'History or social science' },
  { id: 'science', years: 3, label: 'Science', detail: 'in at least 2 different areas, with at least 2 lab experiences' },
  { id: 'math', years: 4, label: 'Math', detail: 'including Algebra I, Geometry and Algebra II' },
];

/** The math rule, in UMD's words. */
export const MATH_RULE = 'If you complete Algebra II prior to your final year, you must complete the 4-year math requirement by taking a course that utilizes non-trivial algebra, such as Trigonometry, Precalculus, Calculus, Statistics, College Algebra.';
export const ALGEBRA_COURSES = ['Trigonometry', 'Precalculus', 'Calculus', 'Statistics', 'College Algebra'];

export const COMPETITIVE = 'The most competitive freshman applicants exceed these minimum requirements, earning a strong A-/B+ or better average in their high school coursework while taking several honors and/or Advanced Placement or International Baccalaureate courses and additional academic electives.';

export const LEP_NOTE = 'These programs have limited space and, therefore, have more competitive admission criteria beyond the university’s general requirements.';
export const LEP_NOT_ADMITTED = 'Students who are admitted to UMD but not their preferred LEP major are placed in Letters & Sciences, where they will work with an advisor to meet the gateway requirements to earn admission to that major.';
