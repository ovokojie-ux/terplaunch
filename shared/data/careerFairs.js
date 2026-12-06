// UMD career fairs and recruiting events, copied by hand from the University Career Center's
// "Spring Career Fairs & Recruiting Events" page (read Dec 6, 2026). The page changes each semester;
// `npm run data:fairs` re-reads it and lists anything that differs from this file.
// Each event: who it's for in the page's own words, and which kinds of jobs (role families) or majors it fits,
// so the recruiting calendar can mark the ones that fit you. Times are College Park time.

export const FAIRS_SOURCE = {
  name: 'University Career Center, Spring Career Fairs & Recruiting Events',
  url: 'https://careers.umd.edu/events/spring-career-fairs-recruiting-events',
  read: '2026-12-06',
  term: 'Spring 2027',
};

export const CAREER_FAIRS = [
  { id: 'spring-fair', name: 'Spring Career & Internship Fair', start: '2027-02-25', end: '2027-02-26', from: '11:00', to: '16:00',
    place: null, who: 'All UMD undergraduates, graduates and alumni', all: true,
    note: 'The largest recruiting event of the semester; typically over 300 employers. Sign up in Handshake; pre-registration isn’t required. Bring your UMD ID and resumes.' },
  { id: 'spring-fair-virtual', name: 'Virtual Spring Career & Internship Fair', start: '2027-03-09', from: '13:00', to: '16:00',
    place: 'Online, on Handshake', who: 'All UMD students and alumni', all: true },
  { id: 'performing-arts', name: 'Performing Arts Career & Internship Fair', start: '2027-02-10', from: '13:00', to: '16:00',
    place: 'Grand Pavilion, The Clarice Smith Performing Arts Center', who: 'Students in the performing arts',
    families: ['arts'], majors: /\b(dance|theatre|theater|music)\b/i },
  { id: 'smith-undergrad', name: 'Smith Undergraduate Business Career Fair', start: '2027-02-12', from: '10:00', to: '14:00',
    place: 'Riggs Alumni Center', who: 'Smith School undergraduates and undergraduate alumni only', only: true,
    families: ['finance', 'accounting', 'marketing', 'operations', 'consulting'],
    majors: /\b(accounting|finance|marketing|supply chain|operations management|information systems|management|international business)\b/i },
  { id: 'education-expo', name: 'Maryland Metropolitan Education Expo', start: '2027-02-17', from: '09:30', to: '17:00',
    place: 'Stamp Student Union, Grand Ballroom', who: 'UMD students and alumni, and others interested in education',
    note: 'Career fair 9:30 a.m. to 5 p.m.; on-site interviews 2 to 5 p.m.', families: ['education'], majors: /\beducation\b/i },
  { id: 'computer-science', name: 'Computer Science Career & Internship Fair', start: '2027-02-18', from: '12:00', to: '18:00',
    place: 'Adele H. Stamp Student Union', who: 'Computer science undergraduate, graduate and PhD students', only: true,
    note: 'Register on Handshake. Student registration opens Wednesday, January 27, 2027.',
    families: ['swe', 'data', 'cyber', 'it'], majors: /\bcomputer science\b/i },
  { id: 'architecture', name: 'Architecture, Planning, Preservation, and Real Estate Development Career & Internship Fair', start: '2027-02-19', from: '13:00', to: '17:00',
    place: 'Stamp Student Union, Colony Ballroom', who: 'Undergraduate and graduate students',
    note: 'Register on Handshake.', families: ['architecture'], majors: /\b(architecture|planning|preservation|real estate)\b/i },
  { id: 'psychology-night', name: 'Psychology Career Exploration Night', start: '2027-03-02', from: '18:00', to: '20:00',
    place: 'Stamp Student Union, Colony Ballroom', who: 'Students exploring psychology careers', majors: /\bpsychology\b/i },
  { id: 'health-professions', name: 'Health Professions Recruitment Fair', start: '2027-04-27', from: '14:30', to: '17:30',
    place: 'Stamp Student Union, Colony Ballroom', who: 'Public health undergraduate and graduate students',
    families: ['health'], majors: /\b(public health|community health|family science|kinesiology)\b/i,
    // UMD's page says "Thursday, April 27, 2027", but April 27, 2027 is a Tuesday.
    pageSays: 'Thursday, April 27' },
  { id: 'visual-arts-reverse', name: 'Visual Arts Reverse Hiring Fair', start: null,
    place: 'Stamp Student Union, Atrium Room', who: 'About 40 students in graphic design, video production and immersive media show their work; employers walk around',
    families: ['arts', 'product'], majors: /\b(art|design|immersive media|cinema)\b/i },
  { id: 'just-in-time', name: 'Just in Time Meetup', start: null,
    place: 'Stamp Student Union, Atrium', who: 'All students: paid full-time jobs and internships, and summer and fall 2027 on-campus jobs', all: true },
];

/** Does this event fit you? Your kinds of jobs (role families) or your major's name. */
export function fairFits(f, { families = [], majorName = '' } = {}) {
  if (f.all) return true;
  const major = !!majorName && !!f.majors?.test(majorName);
  // Fairs only for one department's students fit by major when we know yours.
  if (f.only && majorName) return major;
  return major || (f.families || []).some(x => families.includes(x));
}

/** The weekday a date really falls on, e.g. "Tuesday". */
export const weekdayOf = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long' });
