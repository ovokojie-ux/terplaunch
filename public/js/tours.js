// What each tour says. Every new feature adds its own steps here (see /js/ui/tour.js for the format).
// "site" is the welcome tour; the others run the first time each page is opened.
export const TOURS = {
  site: [
    { target: null, title: 'Welcome to TerpLaunch', text: 'One route through UMD: find a major that fits, plan your way to a dream job, then launch your career. This quick tour shows you around.' },
    { target: '.tabs', title: 'Three sections', text: '<b>Find it</b> is for high schoolers and transfers. <b>Plan it</b> is for UMD students. <b>Launch</b> is for grads. Jump between them anytime.' },
    { target: '.logo', title: 'My route', text: 'Click TerpLaunch to get back to My route: your next steps and where to start.' },
    { target: '[data-me]', title: 'Me', text: 'Your major, goals, and where you’d like to work. Every part of the site uses it, and it saves as you go.' },
    { target: '.head-actions [data-open-appearance]', title: 'Make it yours', text: 'Change the paper, colors, handwriting, and text size, or switch to the dark chalkboard.' },
    { target: '[data-sign-in]', title: 'Sign in (optional)', text: 'Sign in with Google or an email code to keep your profile on every device.' },
    { target: '[data-help]', title: 'Help', text: 'Replay this tour or get a tour of the page you’re on.' },
  ],
  home: [
    { target: '.home-side .sticky', title: 'Your next steps', text: 'What to do next, based on where you are. It fills in as each section is built.' },
    { target: '.home-side .card', title: 'About you', text: 'A summary of your profile. Click Edit to change it.' },
    { target: '.section-links', title: 'Where to start', text: '“Start here” marks the section for you, but every section is open to everyone.' },
  ],
  me: [
    { target: '.me-grid > form .card', title: 'Saved as you go', text: 'Change anything here and it saves right away. No save button.' },
    { target: '[data-account-card]', title: 'Your account', text: 'Optional. Sign in to keep this profile on all your devices.' },
    { target: '.me-data', title: 'Your data', text: 'Download a copy, load it in another browser, or erase everything.' },
  ],
  fourYear: [
    { target: '.fy-setup', title: 'Start here', text: 'Pick your major, add a few interests and a dream job if you have one, and any AP or IB scores. It all saves in this browser.' },
    { target: '[data-build]', title: 'Build it', text: 'We start from your department’s own sample plan and fill the open spots with classes that fit you.' },
    { target: '.fy-term', title: 'Swap any class', text: 'Click a class to see why it’s there and pick another. Highlighted codes are our suggestions; required classes stay put.' },
    { target: '.fy-check', title: 'The checklist', text: 'Every requirement, re-checked after each change. A dashed box is an open pick; red means something needs a fix.' },
    { target: '[data-print]', title: 'For your advisor', text: 'UMD asks for an advisor-approved plan. Print this copy or download it as a spreadsheet.' },
  ],
  schedule: [
    { target: '#sc-search', title: 'Add your classes', text: 'Type a course code or a few words from the title. Sections, seats, and times come from Testudo’s Schedule of Classes.' },
    { target: '.sc-classes', title: 'Pick a section', text: 'Click a section to put it on the calendar. Hover to preview it first. Each professor shows a PlanetTerp rating, the average grade they gave in this class, and a RateMyProfessors link.' },
    { target: '.sc-maker', title: 'Or let us make them', text: 'Set your days off and hours, then we try every combination and show the ones with no time conflicts, best first.' },
    { target: '[data-live]', title: 'Fresh seats', text: 'We ask Testudo about your classes each time you open this page. Click here to check again.' },
    { target: '.sc-register', title: 'Ready to register', text: 'The section numbers to type into Testudo, plus a calendar file that skips breaks and holidays.' },
  ],
  section: [
    { target: '.page-lede', title: 'What this section is for', text: 'Each section has a few tools that work together.' },
    { target: '.feature[aria-disabled]', title: 'Coming soon', text: 'Cards like this are tools on the way. The tag says which build round they arrive in.' },
    { target: 'a.feature', title: 'Ready now', text: 'These already work. Click one to use it.' },
  ],
};

/** The tour for a page address, or null. */
export function pageTour(path) {
  if (path === '/') return { id: 'home', steps: TOURS.home };
  if (path === '/me') return { id: 'me', steps: TOURS.me };
  if (path === '/plan/four-year') return { id: 'fourYear', steps: TOURS.fourYear, waitFor: '.fy-term' };
  if (path === '/plan/schedule') return { id: 'schedule', steps: TOURS.schedule, waitFor: '.sc-dayname' };
  const m = path.match(/^\/(find|plan|launch)$/);
  return m ? { id: `section:${m[1]}`, steps: TOURS.section } : null;
}
