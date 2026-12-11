// Programs that change your class schedule (asked Dec 11: "include Freshman Connection and Letters and
// Sciences and other programs that might affect schedule"). The schedule maker uses them three ways:
//  - Freshmen Connection: only its FC sections for FC students, and never for anyone else (Testudo marks
//    them by section number, FC01, FCW1…).
//  - Classes Testudo restricts to a program (its "Restriction" line, or the program's own course codes)
//    are suggested to people in that program and left out for everyone else.
//  - A few facts per program, each from the program's own page (checked Dec 11, 2026).
// Nothing here is a guess: a program with no sourced fact only says what Testudo's data shows.

export const SCHEDULE_PROGRAMS_CHECKED = '2026-12-11';

const FC_PAGE = 'https://exst.umd.edu/current-incoming-and-former-umd-students/freshmen-connection/program-overview';
const FC_REGISTER = 'https://exst.umd.edu/current-incoming-and-former-umd-students/freshmen-connection/how-enroll-and-register';

export const SCHEDULE_PROGRAMS = [
  {
    id: 'fc', name: 'Freshmen Connection', sections: /^FC/,
    notes: [
      { text: 'A fall program for students admitted for spring: up to 17 credits of UMD classes in the fall.', source: FC_PAGE },
      { text: 'You can register only for Freshmen Connection sections (numbered like FC01 or FCW1), so those are the only sections we use for you. Everyone else never gets them.', source: FC_REGISTER },
      { text: 'Its classes meet 3 to 9 p.m. Monday to Thursday, and 8 a.m. to 5 p.m. on Fridays.', source: FC_REGISTER },
      { text: 'Every Freshmen Connection student registers for UNIV100.', source: FC_REGISTER, add: 'UNIV100' },
    ],
  },
  {
    id: 'ltsc', name: 'Letters & Sciences', restriction: /letters (and|&) sciences/i,
    notes: [
      { text: 'Letters & Sciences is the home for students exploring majors. You can pick classes that count both for majors you’re considering and for Gen Eds.', source: 'https://ltsc.umd.edu/' },
      { text: 'Declare a major by the time you reach 60 credits. AP and IB credits don’t count toward the 60.', source: 'https://ltsc.umd.edu/advising-faqs' },
      { text: 'Testudo lists UNIV100 sections for first-semester Letters & Sciences students who are choosing a major.', source: 'https://app.testudo.umd.edu/soc/202608/UNIV/UNIV100', add: 'UNIV100' },
    ],
  },
  {
    id: 'honors', name: 'Honors College', codes: /^(HONR|HNUH)/, restriction: /honors college|university honors program|interdisciplinary business honors|honors humanities/i, // not departmental honors
    notes: [{ text: 'Smaller honors classes and a living-learning program.', source: 'https://honors.umd.edu/prospective-students/admissions-process/first-year/' }],
  },
  {
    id: 'scholars', name: 'College Park Scholars', codes: /^CP[A-Z]{2}\d/, restriction: /college park scholars/i,
    notes: [{ text: 'A two-year living-learning program built around a theme. Students who finish earn a citation on their transcript.', source: 'https://scholars-d8.umd.edu/scholars/invited-students' }],
  },
  {
    id: 'fire', name: 'FIRE', codes: /^FIRE/, restriction: /\bFIRE program|first-year innovation/i,
    notes: [
      { text: 'Real research starting your first year, in a research stream led by a faculty member.', source: 'https://www.fire.umd.edu/join-info' },
      { text: 'Freshmen Connection students join through a FIRE section set aside for them (FIRE120, section FC01).', source: 'https://www.fire.umd.edu/join-info' },
    ],
  },
  {
    id: 'gemstone', name: 'Gemstone', codes: /^GEMS/, restriction: /gemstone/i,
    notes: [{ text: 'In the spring of your first year (GEMS102) you pitch research ideas, vote, and join a team of 10 to 15 students with a faculty mentor.', source: 'https://gemstone.umd.edu/admissions/faq' }],
  },
  { id: 'rotc', name: 'ROTC', codes: /^(ARMY|ARSC|NAVY)/, restriction: /ROTC/, notes: [] },
  { id: 'quest', name: 'QUEST', restriction: /QUEST program/i, notes: [] },
];

export const PROGRAM_BY_ID = Object.fromEntries(SCHEDULE_PROGRAMS.map(p => [p.id, p]));

/** The programs (ids) a class is only for, from its course code or Testudo's Restriction line. */
export function programsOf(course) {
  const r = course?.reqs?.Restriction || '';
  return SCHEDULE_PROGRAMS.filter(p => (p.codes && p.codes.test(course?.id || '')) || (p.restriction && p.restriction.test(r))).map(p => p.id);
}

/** Is this section only for Freshmen Connection students? */
export const fcSection = section => /^FC/.test(String(section?.section || ''));

// College Park Scholars has a dozen programs, each with its own course code (CPSA = Arts, CPDJ = Data Justice…).
// You're in one, so only its classes and the all-Scholars ones (CPSP) count as yours.
export const scholarsCode = id => { const m = /^(CP[A-Z]{2})\d/.exec(id || ''); return m && m[1] !== 'CPSP' ? m[1] : null; };
/** The Scholars programs in a list of classes: [{ code, name }], names from Testudo's own Restriction lines. */
export function scholarsPrograms(courses) {
  const out = new Map();
  for (const c of courses) {
    const code = scholarsCode(c.id);
    if (!code) continue;
    const m = /College Park Scholars[:\s-]*([^()]+?)\s*\((CP[A-Z]{2})\)/i.exec(c.reqs?.Restriction || '');
    const name = m && m[2].toUpperCase() === code ? m[1].replace(/\s+program$/i, '').trim() : null;
    if (!out.has(code) || (name && !out.get(code))) out.set(code, name);
  }
  return [...out].map(([code, name]) => ({ code, name: name || code })).sort((a, b) => a.name.localeCompare(b.name));
}
