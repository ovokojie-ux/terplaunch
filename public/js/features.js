// Every planned feature, with the build round it arrives in. SECTIONS is the build plan's grouping;
// the site's menus and home page use TOOL_GROUPS below, which list each tool once, by what you're doing.
// "now" features link to pages that already work.
export const SECTIONS = {
  find: {
    name: 'Find it',
    title: 'Find your field and your UMD major',
    lede: 'For high schoolers and transfer students. Tell us what you like and the classes you’re taking, and see which fields, subfields, and UMD majors fit, plus a plan to get there.',
    note: 'start with the “About you” game',
    groups: [
      ['Core tools', [
        { id: 'E1', title: 'About you', blurb: 'A quick this-or-that game, plus the classes you’ve taken and what matters to you.', now: true, fresh: true, href: '/find/about-you' },
        { id: 'E2', title: 'Fields → subfields → careers', blurb: 'Click through every field, see what people actually do, and where it leads.', now: true, fresh: true, href: '/find/fields' },
        { id: 'E3', title: 'Majors that fit you', blurb: 'UMD majors ranked for you, with the reasons why.', now: true, fresh: true, href: '/find/majors' },
        { id: 'E4', title: 'Compare majors', blurb: 'Side by side: math load, sample classes, earnings, careers, and what they share.', now: true, fresh: true, href: '/find/compare' },
        { id: 'S1', title: 'Route map', blurb: 'Majors as subway lines, the jobs they lead to as stations. See where majors meet.', now: true, fresh: true, href: '/find/route-map' },
        { id: 'E7', title: 'Your first year at UMD', blurb: 'Your first two semesters and programs worth applying to.', now: true, fresh: true, href: '/find/first-year' },
      ]],
      ['Extras', [
        { id: 'E5', title: 'AP/IB credit', blurb: 'What each score earns at UMD: credits, the class it counts as, and the Gen Ed it covers. From the official charts.', now: true, fresh: true, href: '/find/ap-credit' },
        { id: 'E6', title: 'What to take next', blurb: 'High school classes: what UMD expects by graduation, and the AP and IB exams that count for the majors you like.', now: true, fresh: true, href: '/find/next-classes' },
        { id: 'E8', title: 'A week at UMD', blurb: 'Your first semester on a real week: class times from Testudo and campus events that fit around them.', now: true, fresh: true, href: '/find/week' },
        { id: 'S2', title: 'Ask a question', blurb: 'Class facts, UMD dates, AP credit, majors, career fairs and pay, answered from the site’s data with the source. No guesses.', now: true, fresh: true, href: '/ask' },
        { id: 'E9', title: 'Transfer path', blurb: 'Coming from another college: what UMD needs from you, your deadlines, and whether MTAP’s guaranteed admission still fits.', now: true, fresh: true, href: '/find/transfer' },
      ]],
    ],
  },
  plan: {
    name: 'Plan it',
    title: 'Plan your route to a dream job',
    lede: 'For current UMD students. Pick a dream job and get a semester-by-semester route: classes, clubs, projects, and internships, with progress you can check off.',
    note: 'pick a dream job to begin',
    groups: [
      ['Core tools', [
        { id: 'P1', title: 'Pick a dream job', blurb: 'From real job listings or 1,016 career titles. Your four-year plan aims at it.', now: true, fresh: true, href: '/plan/dream-job' },
        { id: 'P2', title: 'How ready am I?', blurb: 'A readiness score for your dream job, and the skills you’re missing, from real listings.', now: true, fresh: true, href: '/plan/readiness' },
        { id: 'P3', title: 'Four-year plan', blurb: 'Your department’s plan, filled in with classes that fit you. Every requirement checked, ready for your advisor.', now: true, fresh: true, href: '/plan/four-year' },
        { id: 'P11', title: 'Semester schedule', blurb: 'Every section on a week calendar, with live Testudo seats and PlanetTerp ratings. Or let it make schedules with no conflicts.', now: true, fresh: true, href: '/plan/schedule' },
        { id: 'P4', title: 'Course finder', blurb: 'UMD classes that teach the skills you’re missing, with open seats, prerequisites and major limits.', now: true, fresh: true, href: '/plan/courses' },
        { id: 'S4', title: 'Reminders', blurb: 'An email before the dates that matter: your job deadlines, UMD career fairs, registrar dates and dates of your own.', now: true, fresh: true, href: '/me/reminders' },
        { id: 'S6', title: 'My routes', blurb: 'Save more than one major + dream job, each with its four-year plan, and switch between them.', now: true, fresh: true, href: '/me/routes' },
        { id: 'P10', title: 'This week', blurb: 'One checklist for the next 7 days: UMD deadlines, jobs you saved, campus events and next steps, plus your progress.', now: true, fresh: true, href: '/plan/week' },
      ]],
      ['Also ready', [
        { id: 'resume', title: 'Resume check', blurb: 'A score out of 100, fixes, and missing keywords.', now: true, href: '/plan/resume' },
        { id: 'events', title: 'Campus calendar', blurb: 'Club, department, and career events with reminders.', now: true, href: '/plan/calendar' },
        { id: 'clubs', title: 'Clubs & offices', blurb: 'UMD clubs and offices matched to your goals.', now: true, href: '/plan/clubs' },
      ]],
      ['Extras', [
        { id: 'P5', title: 'Recruiting calendar', blurb: 'The next four months: application deadlines from real listings for the jobs you want, and career events and fairs on campus.', now: true, fresh: true, href: '/plan/recruiting' },
        { id: 'P6', title: 'Internship ladder', blurb: 'What to aim for each year: internships open to each class year for your dream job, and the skills they ask for.', now: true, fresh: true, href: '/plan/ladder' },
        { id: 'P7', title: 'Compare two dream jobs', blurb: 'Two jobs side by side: pay, preparation, and the skills, tools and majors they share.', now: true, fresh: true, href: '/plan/compare-jobs' },
        { id: 'P8', title: 'Plan B paths', blurb: 'Jobs that use much of what your dream job does, with pay and what’s new to learn.', now: true, fresh: true, href: '/plan/plan-b' },
        { id: 'P9', title: 'Project ideas', blurb: 'Portfolio projects that do a real part of your dream job, with the skills employers near campus ask for.', now: true, fresh: true, href: '/plan/projects' },
      ]],
    ],
  },
  launch: {
    name: 'Launch',
    title: 'Land the job',
    lede: 'Internships and entry-level jobs from many sites, checked to make sure they’re real and still open, plus tools to apply and compare offers.',
    note: 'the jobs board already works',
    groups: [
      ['Core tools', [
        { id: 'jobs', title: 'Jobs board', blurb: 'Internships and entry-level jobs, verified, ranked for you, with who can apply.', now: true, href: '/launch/jobs' },
        { id: 'tracker', title: 'Application tracker', blurb: 'Saved → Applied → Interviewing → Offer.', now: true, href: '/launch/tracker' },
        { id: 'L1', title: '90-day job search plan', blurb: 'Your next 13 weeks: the deadlines, fairs and events in each, and your applications against the number you set.', now: true, fresh: true, href: '/launch/plan' },
        { id: 'L4', title: 'Am I on track?', blurb: 'A check-in from what you’ve done here: resume, readiness, applications and your plan, with what changed since last time. It adjusts your weekly number to what you actually keep.', now: true, fresh: true, href: '/launch/check-in' },
        { id: 'L2', title: 'Application kit', blurb: 'Fit your resume to one job (you approve every change), a cover letter draft from your own resume, and the interview questions to expect.', now: true, fresh: true, href: '/launch/kit' },
        { id: 'L3', title: 'Compare job offers', blurb: 'What each offer leaves you every month after taxes, rent and getting to work. Maryland, DC and Virginia taxes built in.', now: true, fresh: true, href: '/launch/offers' },
      ]],
    ],
  },
};

// ------------------------------------------------------------------ how the site shows the tools (D6)
// Grouped by what you're trying to do, not by year in school, so nobody has to guess a section first.
// Each tool appears once. Ids point into SECTIONS above.
export const TOOL_GROUPS = [
  { id: 'jobs', name: 'Jobs and internships', ids: ['jobs', 'tracker', 'resume', 'L1', 'L2', 'L3', 'L4'] },
  { id: 'classes', name: 'Classes and your degree', ids: ['S2', 'P11', 'P3', 'E7', 'P4', 'E5', 'E9'] },
  { id: 'majors', name: 'Choosing a major', ids: ['E1', 'E3', 'E4', 'E2', 'S1', 'E6', 'E8'] },
  { id: 'career', name: 'Planning a career', ids: ['P1', 'P2', 'P10', 'S6', 'S4', 'P5', 'P6', 'P7', 'P8', 'P9'] },
  { id: 'campus', name: 'Campus life and experience', ids: ['events', 'clubs'] },
];
// The most-used tools: their own tabs in the header (in this order) and the big cards on the home page.
export const HEADER_TABS = [
  { id: 'jobs', label: 'Jobs', tab: 'tab3' },
  { id: 'P11', label: 'Schedule', tab: 'tab2' },
  { id: 'P3', label: 'Four-year plan', short: '4-year plan', tab: 'tab2', extra: true },
  { id: 'E3', label: 'Majors', tab: 'tab1' },
  { id: 'events', label: 'Events', tab: 'tab3', extra: true },
];
export const POPULAR = ['jobs', 'P11', 'P3', 'E3', 'resume', 'events', 'P1', 'clubs'];

const ALL = Object.values(SECTIONS).flatMap(s => s.groups.flatMap(([, list]) => list));
export const TOOL_BY_ID = Object.fromEntries(ALL.map(f => [f.id, f]));
// ------------------------------------------------------------------ the header's tab menus
// Each header tab drops down the tools that belong with it, in the order you'd use them (asked Dec 11:
// "arrange the features into the categories already there in order of when they should be completed").
// Steps are numbered across the whole menu. A heading splits a long menu into stages; null means none.
// Tools in no tab land in "Other features", so a new tool is never lost from the header.
export const TAB_MENUS = {
  jobs: [['Pick a direction', ['P1', 'P7', 'P8']], ['Get ready', ['P2', 'resume', 'P6', 'P9']], ['Apply', ['P5', 'jobs', 'L2', 'tracker', 'L1', 'L4']], ['Decide', ['L3']]],
  P11: [[null, ['E8', 'P4', 'P11']]],
  P3: [[null, ['E5', 'E7', 'P3', 'S6']]],
  E3: [['Explore', ['E1', 'E2']], ['Choose', ['E3', 'E4', 'S1']], ['Get in', ['E6', 'E9']]],
  events: [[null, ['events', 'clubs']]],
};
/** A tab's menu with the ready tools filled in: [{ name, tools: [...] }]. */
export function tabMenu(tabId) {
  return (TAB_MENUS[tabId] || []).map(([name, ids]) => ({ name, tools: ids.map(id => TOOL_BY_ID[id]).filter(f => f?.now && f.href) })).filter(g => g.tools.length);
}
/** Ready tools that aren't in any tab's menu, in the order of TOOL_GROUPS. */
export function otherTools() {
  const inTabs = new Set(Object.values(TAB_MENUS).flatMap(gs => gs.flatMap(([, ids]) => ids)));
  return TOOL_GROUPS.flatMap(g => g.ids).map(id => TOOL_BY_ID[id]).filter(f => f?.now && f.href && !inTabs.has(f.id));
}
/** The header tab a tool lives under ('all' for Other features), or null. */
export function tabForTool(id) {
  if (!id) return null;
  if (TAB_MENUS[id]) return id;
  for (const [tab, gs] of Object.entries(TAB_MENUS)) if (gs.some(([, ids]) => ids.includes(id))) return tab;
  return 'all';
}

/** The groups with their tools filled in: [{ id, name, ready: [...], soon: [...] }]. */
export function toolGroups() {
  return TOOL_GROUPS.map(g => {
    const list = g.ids.map(id => TOOL_BY_ID[id]).filter(Boolean);
    return { ...g, ready: list.filter(f => f.now), soon: list.filter(f => !f.now) };
  });
}
/** The ready tool a page address belongs to (for the header's "you are here"). */
export function toolForPath(path) {
  return ALL.filter(f => f.now && f.href).sort((a, b) => b.href.length - a.href.length).find(f => path === f.href || path.startsWith(`${f.href}/`)) || null;
}
