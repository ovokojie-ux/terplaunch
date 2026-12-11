// What each tour says. Every new feature adds its own steps here (see /js/ui/tour.js for the format).
// "site" is the welcome tour; the others run the first time each page is opened.
export const TOURS = {
  site: [
    { target: null, title: 'Welcome to TerpLaunch', text: 'Free tools for majors, classes, careers and jobs at UMD, for anyone. This quick tour shows you around.' },
    { target: '.menus', title: 'The popular tools', text: 'Jobs, your class schedule, the four-year plan, majors and events each have a tab. A tab’s arrow lists the tools that go with it, numbered in the order you’d use them. <b>Other features</b> has the rest.' },
    { target: '.logo', title: 'Home', text: 'Click the rocket to get back home: the popular tools, and your next step if you’ve told us where you are.' },
    { target: '[data-settings]', title: 'Settings', text: 'Your profile (Me), Appearance (colors, cursor, holiday looks), Help, and Sign in all live here.' },
  ],
  home: [
    { target: '.hero-then', title: 'Your next step', text: 'One thing to do next, picked for where you are, and what comes after.' },
    { target: '.home-popular', title: 'Popular tools', text: 'Jump straight into any of them. “See all tools” lists everything.' },
    { target: '[data-about-you]', title: 'What you told us', text: 'Your answers open in a side panel. Change them on the Me page.' },
  ],
  me: [
    { target: '.me-grid > form .card', title: 'Saved as you go', text: 'Change anything here and it saves right away. No save button.' },
    { target: '[data-account-card]', title: 'Your account', text: 'Optional. Sign in to keep this profile on all your devices.' },
    { target: '.me-data', title: 'Your data', text: 'Download a copy, load it in another browser, or erase everything.' },
  ],
  fourYear: [
    { target: '.fy-term', title: 'Your plan', text: 'Your department’s own sample plan, filled in for you. Click any class to see why it’s there and swap it. Highlighted codes are our suggestions; required classes stay put.' },
    { target: '[data-checklist]', title: 'The checklist', text: 'Every requirement, re-checked after each change. It opens in a side panel next to your plan.' },
    { target: '[data-print]', title: 'For your advisor', text: 'UMD asks for an advisor-approved plan. Print it (or save it as a PDF), or use “Share or save” to send a link, a spreadsheet or text.' },
    { target: '[data-edit-setup]', title: 'Change your answers', text: 'Your major, interests, dream job, and the AP/IB scores and college classes you’re coming in with. Change them and the plan rebuilds.' },
  ],
  schedule: [
    { target: '.sc-plans-wrap', title: 'As many plans as you like', text: 'Try different schedules side by side. + makes a new plan; ⋯ copies, renames or deletes this one.' },
    { target: '#sc-search', title: 'Add your classes', text: 'Type a course code or a few words from the title. Sections, seats, and times come from Testudo’s Schedule of Classes.' },
    { target: '.sc-week', title: 'Your week', text: 'Your classes land here. Click a class (above, or on the calendar) to read about it, see student reviews, and see every section with seats and PlanetTerp ratings. Full section? Tap Alert me for an email when a seat opens.' },
    { target: '[data-make-open]', title: 'Or let us make them', text: 'Arrange your classes, or let it fill your semester with classes that fit your Gen Eds and interests. Pick professors, days off and hours; compare the results as little week previews.' },
    { target: '[data-register-open]', title: 'Ready to register', text: 'The section numbers to type into Testudo, and a calendar file that skips breaks and holidays.' },
    { target: '[data-pop="more"]', title: 'More', text: 'Check seats again, see key dates and your seat alerts, add to your calendar, or print.' },
  ],
  jobs: [
    { target: '.lj-q', title: 'Search', text: 'A job title, a skill, or a company. With your major on the Me page, the best fits come first.' },
    { target: '[data-filters]', title: 'Filters', text: 'Places, kinds of jobs, remote or on-site, and how sure we are a job is real. They open in a side panel.' },
    { target: '[data-pop="more"]', title: 'More', text: 'Check a job you found somewhere else, add one by link, or open a ready-made search on Handshake, LinkedIn and others.' },
  ],
  aboutYou: [
    { target: '.ay-pair', title: 'This or that', text: 'Pick the one you’d rather do. Like both, or neither? There are buttons for that. Go with your gut.' },
    { target: '.ay-steps', title: 'Four short steps', text: 'Then your favorite subjects, your classes, and what matters to you. Answers save as you go, so you can stop and come back.' },
    { target: '[data-pop="ay-more"]', title: 'More', text: 'How we rank fields, or start over.' },
  ],
  courses: [
    { target: '.cf-skills', title: 'Your missing skills', text: 'From your dream job or resume check. Tap one to add or remove its classes.' },
    { target: '.cf-q', title: 'Or type anything', text: 'A skill or a topic. Results update as you type.' },
    { target: '.cf-results', title: 'The classes', text: 'Each one quotes where its description names the skill, with open seats, prerequisites and any major limits.' },
  ],
  routemap: [
    { target: '.rm-svg', title: 'Lines and stations', text: 'Each major is a line; its stations are the jobs it leads to. Where lines meet, the majors share that job.' },
    { target: '.rm-controls', title: 'Your lines', text: 'Add or remove majors, up to three.' },
    { target: '.rm-next, .rm-list', title: 'Where to go next', text: 'Majors that share the most jobs with your first line, and every station in a list.' },
  ],
  apCredit: [
    { target: '.ac-year', title: 'When you took it', text: 'UMD’s chart depends on the exam year. For exams after May 2026 we use the newest chart and say so.' },
    { target: '.ac-mine', title: 'Your exams', text: 'Pick each exam and score to see what UMD gives for it. Your scores are saved with your four-year plan.' },
    { target: '.ac-all', title: 'Every exam', text: 'The whole chart, searchable. Add any exam to your list from here.' },
  ],
  nextClasses: [
    { target: '.nx-min', title: 'UMD’s minimum', text: 'Count the years you’ve done of each subject, this year included. It shows what’s left before you graduate.' },
    { target: '.nx-exams', title: 'For the majors you like', text: 'AP and IB exams whose scores cover classes those majors require. The same majors as Compare majors.' },
    { target: '.nx-side', title: 'Your next year', text: 'A short list you can copy for your school counselor.' },
  ],
  weekAtUmd: [
    { target: '.wa-pick', title: 'Pick a major', text: 'Its first-semester classes come from the department’s own plan.' },
    { target: '.wa-main', title: 'Your week', text: 'Real sections from the newest Testudo schedule, with no overlaps. Dashed boxes are real campus events that week.' },
    { target: '.wa-side', title: 'In numbers', text: 'Hours in class, days on campus, and a button to try it in the schedule maker.' },
  ],
  transfer: [
    { target: '.tr-form', title: 'About you', text: 'Your college, your credits and the semester you want. Saved in this browser only.' },
    { target: '.tr-check', title: 'Your checklist', text: 'What UMD needs from you, from UMD Admissions’ own pages, checked against your answers.' },
    { target: '.tr-side', title: 'Your dates', text: 'The deadlines for your semester. Add them to your calendar so you don’t miss one.' },
  ],
  routes: [
    { target: '.rt-now', title: 'The route you’re on', text: 'Your four-year plan’s major and your dream job. Save it to keep it.' },
    { target: '.rt-saved', title: 'Saved routes', text: 'Switch to any of them: your four-year plan and dream job follow. The one you leave is saved first, so nothing is lost.' },
  ],
  week: [
    { target: '.wk-list, .wk-card', title: 'Your week', text: 'UMD deadlines, jobs you saved, campus events and next steps, each with where it came from. Tick them off as you go.' },
    { target: '.wk-add', title: 'Add your own', text: 'Anything else you need to do, with a date if it has one.' },
    { target: '.wk-side', title: 'Your progress', text: 'How much of this week is done, your readiness score over time, and your applications.' },
  ],
  readiness: [
    { target: '.rd-score', title: 'Your score', text: 'The share of your dream job’s skills you have, counted by how often real listings ask for each. Skills only.' },
    { target: '.rd-bars', title: 'The skill gap', text: 'Longest bars matter most. Skills from your resume check are ticked for you; tick any others you have.' },
    { target: '.rd-side', title: 'Close the gap', text: 'Clubs and ideas at UMD for your top missing skills.' },
  ],
  dreamJob: [
    { target: '.dj-modes', title: 'Two ways to pick', text: 'Search 1,016 career titles, or find a real listing on our jobs board. A listing is matched to the career it is, and its skills are kept.' },
    { target: '[data-results]', title: 'Ideas for you', text: 'Common jobs for your major and your top field from About you. “Details” shows a typical day and pay.' },
  ],
  compareJobs: [
    { target: '.cj-picks', title: 'Two jobs', text: 'Your dream job is the first. Search for a second as you type, or try one O*NET calls related.' },
    { target: '.cj-main', title: 'Side by side', text: 'Pay, preparation and listings near campus, then the skills, tools and majors they share.' },
    { target: '.cj-side', title: 'Steps they share', text: 'The short version. Torn between two jobs? Start with these.' },
  ],
  planB: [
    { target: '.pb-main', title: 'Plan B paths', text: 'O*NET’s related jobs first, then jobs that use the most of the same tools and skills. Rare ones count more.' },
    { target: '.pb-side', title: 'How they were picked', text: '✓ marks tools you already have, from your resume check or How ready am I?' },
  ],
  ladder: [
    { target: '.il-ladder', title: 'Year by year', text: 'Internships on our board open to each class year, then entry-level jobs. The skills under each are what those listings ask for.' },
    { target: '.il-side', title: 'Your year', text: 'What’s open to you now, and what next year looks like.' },
  ],
  recruiting: [
    { target: '.rc-for', title: 'What it’s for', text: 'Your dream job and the kinds of jobs you want. Add or remove kinds here.' },
    { target: '.rc-main', title: 'Month by month', text: 'Deadlines from real listings, and career events and fairs from the campus calendar. Add them to your calendar.' },
    { target: '.rc-side', title: 'From the listings', text: 'When those jobs start, and how many need a security clearance.' },
  ],
  projects: [
    { target: '.pj-main', title: 'Project ideas', text: 'Each one does a real task of the job (O*NET) with skills real listings ask for. Ones you don’t have yet come first.' },
    { target: '.pj-side', title: 'Who’s hiring', text: 'Employers near campus with listings for this job, and what they ask for.' },
  ],
  firstYear: [
    { target: '.fy1-pick', title: 'Pick a major', text: 'Your profile’s major or your top match is filled in. Change it anytime.' },
    { target: '[data-terms]', title: 'Your first two semesters', text: 'From the department’s own sample plan, with your AP, IB and college credit. “See all four years” opens the full plan.' },
    { target: '.fy1-programs', title: 'Programs worth applying to', text: 'Honors, Scholars, FIRE and more, with how to get in. The ones that match your fields come first.' },
  ],
  compare: [
    { target: '.cmp-pick', title: 'Pick up to three', text: 'Choose any UMD majors, or tap one of your top matches.' },
    { target: '.cmp-grid', title: 'Side by side', text: 'Math, sample classes, earnings, where graduates work, and careers. Click a name or a career for more.' },
    { target: '.cmp-shared', title: 'What they share', text: 'Fields, classes that count for both, and careers in common. Shared classes keep both doors open.' },
  ],
  majors: [
    { target: '.mj-card', title: 'Your best match', text: 'Majors are ranked from your About you answers. The reasons say why each one is here. Click a name to see where its graduates work.' },
    { target: '[data-filters]', title: 'Filters', text: 'Hide Limited Enrollment majors, or show one college at a time.' },
    { target: '[data-pop="mj-more"]', title: 'More', text: 'How we rank majors, change your answers, or explore every field.' },
  ],
  fields: [
    { target: '.fx-grid', title: 'Every field', text: 'All of UMD’s majors, grouped into fields. Played “About you”? The ones that fit you come first.' },
  ],
  field: [
    { target: '.fx-subs, .fx-sub-card', title: 'Subfields', text: 'Pick a subfield to see its UMD majors and the careers it leads to.' },
    { target: '.fx-cols', title: 'Majors and careers', text: 'Click a career to see a typical day, pay, and who’s hiring near campus. Click a major to see where its graduates work.' },
  ],
  resume: [
    { target: '.rs-drop', title: 'Your resume stays here', text: 'It’s read and scored in this browser. Only the skills we find are used, to rank jobs for you.' },
  ],
  calendar: [
    { target: '.ev-tags', title: 'Filter the calendar', text: 'Career fairs, workshops, free food and more. “Picked for me” uses your major and interests.' },
    { target: '[data-remind]', title: 'Never miss it', text: 'Get an email before an event, or add it to your own calendar.' },
  ],
  checkIn: [
    { target: '.ci-sum', title: 'Your check-in', text: 'How many of these are done, and what changed since the check-in you saved last time.' },
    { target: '.ci-list', title: 'What to look at', text: 'Each line says Done, Update it or Not started, why, and where to go to fix it.' },
    { target: '.ci-side .sticky', title: 'For your year', text: 'Listings for your dream job that are open to your class year.' },
  ],
  reminders: [
    { target: '.rm-list', title: 'Your dates', text: 'Deadlines of jobs you saved, UMD career fairs that fit you, registrar dates and your plan. Pick Email me on any of them.' },
    { target: '.rm-own', title: 'Your own dates', text: 'An interview, an offer deadline, anything. We email you before it.' },
    { target: '.rm-side .sticky', title: 'What’s scheduled', text: 'Every email you set up, with Cancel. Each email also has a one-click unsubscribe.' },
  ],
  searchPlan: [
    { target: '.sp-status', title: 'Where you are', text: 'The week you’re in, and your applications against the weekly number you set. Applications count when you mark a job Applied in your tracker.' },
    { target: '.sp-now', title: 'This week', text: 'Deadlines, UMD career fairs that fit you, career events and UMD dates, with a few things to do first. Other weeks open with a click.' },
    { target: '.sp-side .sticky', title: 'Your tracker', text: 'Your saved jobs by stage. You can get an email before any of these dates.' },
  ],
  offers: [
    { target: '.of-card', title: 'One card per offer', text: 'Salary, signing bonus and 401(k), where you’d live and how you’d get to work. Type a city or county and typical rent fills in.' },
    { target: '.of-results', title: 'What each one leaves you', text: 'Taxes, rent and commuting come out, month by month. The top line says which offer leaves you more, and what you’d trade for it.' },
    { target: '.of-side .sticky', title: 'Next to typical pay', text: 'What your dream job typically pays, and offers from your tracker to add.' },
  ],
  ask: [
    { target: '.ask-q', title: 'Ask in your own words', text: 'A class code, a UMD date, an AP score, a major, a career fair or a job. Answers show as you type.' },
    { target: '.ask-side .sticky', title: 'Only what it knows', text: 'Every answer comes from the data listed here and links its source. If the data doesn’t have it, it says so.' },
  ],
  kit: [
    { target: '.kt-step', title: 'Pick the job', text: 'One from your tracker, or search our jobs board. A job’s page also has an Application kit button.' },
    { target: '.kt-step:nth-child(2)', title: 'Add your resume', text: 'It’s read in this browser and not sent anywhere. Then you get changes to tick, a cover letter draft and likely interview questions.' },
  ],
  tracker: [
    { target: '.lj-bar', title: 'Your applications', text: 'Every job you save lands here. Move it along as you apply, interview, and hear back.' },
  ],
  tools: [
    { target: '.tools-group', title: 'Every tool', text: 'Grouped by what you’re doing, not your year. Use whatever helps.' },
    { target: '.tools-soon', title: 'Coming soon', text: 'The tools on the way.' },
  ],
};

/** The tour for a page address, or null. */
export function pageTour(path) {
  if (path === '/') return { id: 'home', steps: TOURS.home };
  if (path === '/me') return { id: 'me', steps: TOURS.me };
  if (path === '/plan/courses') return { id: 'courses', steps: TOURS.courses, waitFor: '.cf-group, .cf-none, .cf-results .empty' };
  if (path === '/find/route-map') return { id: 'routemap', steps: TOURS.routemap, waitFor: '.rm-svg, .form-error' };
  if (path === '/find/ap-credit') return { id: 'apCredit', steps: TOURS.apCredit };
  if (path === '/find/next-classes') return { id: 'nextClasses', steps: TOURS.nextClasses };
  if (path === '/find/week') return { id: 'weekAtUmd', steps: TOURS.weekAtUmd, waitFor: '.wa-main, .wa-none, .empty' };
  if (path === '/find/transfer') return { id: 'transfer', steps: TOURS.transfer };
  if (path === '/me/routes') return { id: 'routes', steps: TOURS.routes };
  if (path === '/plan/week') return { id: 'week', steps: TOURS.week, waitFor: '.wk-layout' };
  if (path === '/plan/readiness') return { id: 'readiness', steps: TOURS.readiness, waitFor: '.rd-score, .rd-empty' };
  if (path === '/plan/compare-jobs') return { id: 'compareJobs', steps: TOURS.compareJobs, waitFor: '.cj-main' };
  if (path === '/plan/plan-b') return { id: 'planB', steps: TOURS.planB, waitFor: '.pb-main, .empty, .form-error' };
  if (path === '/plan/ladder') return { id: 'ladder', steps: TOURS.ladder, waitFor: '.il-ladder, .empty, .form-error' };
  if (path === '/plan/recruiting') return { id: 'recruiting', steps: TOURS.recruiting, waitFor: '.rc-side .sticky' };
  if (path === '/launch/check-in') return { id: 'checkIn', steps: TOURS.checkIn, waitFor: '.ci-list' };
  if (path === '/me/reminders') return { id: 'reminders', steps: TOURS.reminders, waitFor: '.rm-list, .rm-main .empty' };
  if (path === '/launch/plan') return { id: 'searchPlan', steps: TOURS.searchPlan, waitFor: '.sp-now, .sp-setup' };
  if (path === '/ask') return { id: 'ask', steps: TOURS.ask, waitFor: '.ask-q' };
  if (path === '/launch/kit') return { id: 'kit', steps: TOURS.kit, waitFor: '.kt-step' };
  if (path === '/launch/offers') return { id: 'offers', steps: TOURS.offers, waitFor: '.of-side .sticky' };
  if (path === '/plan/projects') return { id: 'projects', steps: TOURS.projects, waitFor: '.pj-main, .empty, .form-error' };
  if (path === '/plan/dream-job') return { id: 'dreamJob', steps: TOURS.dreamJob, waitFor: '.dj-modes' };
  if (path === '/find/first-year') return { id: 'firstYear', steps: TOURS.firstYear, waitFor: '.fy1-prog' };
  if (path === '/find/compare') return { id: 'compare', steps: TOURS.compare, waitFor: '.cmp-grid, .cmp-empty' };
  if (path === '/find/majors') return { id: 'majors', steps: TOURS.majors, waitFor: '.mj-card' };
  if (path === '/find/fields') return { id: 'fields', steps: TOURS.fields, waitFor: '.fx-grid' };
  if (/^\/find\/fields\/[a-z-]+$/.test(path)) return { id: 'field', steps: TOURS.field, waitFor: '.fx-cols' };
  if (path === '/find/about-you') return { id: 'aboutYou', steps: TOURS.aboutYou, waitFor: '.ay-pair' };
  if (path === '/plan/four-year') return { id: 'fourYear', steps: TOURS.fourYear, waitFor: '.fy-term' };
  if (path === '/plan/schedule') return { id: 'schedule', steps: TOURS.schedule, waitFor: '.sc-dayname' };
  if (path === '/launch/jobs') return { id: 'jobs', steps: TOURS.jobs, waitFor: '.lj-card, .lj-list .empty' };
  if (path === '/plan/resume') return document.querySelector('.rs-drop') ? { id: 'resume', steps: TOURS.resume } : null;
  if (path === '/plan/calendar') return { id: 'calendar', steps: TOURS.calendar, waitFor: '.ev-card, [data-list] .empty' };
  if (path === '/launch/tracker') return { id: 'tracker', steps: TOURS.tracker };
  return /^\/(tools|find|plan|launch)$/.test(path) ? { id: 'tools', steps: TOURS.tools } : null;
}
