// Every planned feature, grouped by section, with the build round it arrives in.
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
        { id: 'E7', title: 'Your first year at UMD', blurb: 'Your first two semesters and programs worth applying to.', now: true, fresh: true, href: '/find/first-year' },
      ]],
      ['Extras', [
        { id: 'E5', title: 'AP/IB credit', blurb: 'See what your scores could count for, from UMD’s official charts.', round: 4 },
        { id: 'E6', title: 'What to take next in high school', blurb: 'Senior-year classes that set you up for the majors you like.', round: 4 },
        { id: 'E8', title: 'A week at UMD', blurb: 'A sample class schedule plus clubs, so you can picture it.', round: 4 },
        { id: 'E9', title: 'Transfer path', blurb: 'For community college students heading to UMD.', round: 4 },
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
        { id: 'P1', title: 'Pick a dream job', blurb: 'From real job listings or 1,016 career titles. It steers the rest of Plan it.', now: true, fresh: true, href: '/plan/dream-job' },
        { id: 'P2', title: 'How ready am I?', blurb: 'Your readiness score and the skills you’re missing.', round: 2 },
        { id: 'P3', title: 'Four-year plan', blurb: 'Your department’s plan, filled in with classes that fit you. Every requirement checked, ready for your advisor.', now: true, fresh: true, href: '/plan/four-year' },
        { id: 'P11', title: 'Semester schedule', blurb: 'Every section on a week calendar, with live Testudo seats and PlanetTerp ratings. Or let it make schedules with no conflicts.', now: true, fresh: true, href: '/plan/schedule' },
        { id: 'P4', title: 'Course finder', blurb: 'UMD classes that teach your missing skills, with open seats and prerequisites.', round: 2 },
        { id: 'P10', title: 'This week', blurb: 'Your checklist and progress.', round: 2 },
      ]],
      ['Also ready', [
        { id: 'resume', title: 'Resume check', blurb: 'A score out of 100, fixes, and missing keywords.', now: true, href: '/plan/resume' },
        { id: 'events', title: 'Campus calendar', blurb: 'Club, department, and career events with reminders.', now: true, href: '/plan/calendar' },
        { id: 'clubs', title: 'Clubs & offices', blurb: 'UMD clubs and offices matched to your goals.', now: true, href: '/plan/clubs' },
      ]],
      ['Extras', [
        { id: 'P5', title: 'Recruiting calendar', blurb: 'When your target industries hire.', round: 5 },
        { id: 'P6', title: 'Internship ladder', blurb: 'What to aim for each year.', round: 5 },
        { id: 'P7', title: 'Compare two dream jobs', blurb: 'See which steps they share.', round: 5 },
        { id: 'P8', title: 'Plan B paths', blurb: 'Related roles that use the same skills.', round: 5 },
        { id: 'P9', title: 'Project ideas', blurb: 'Portfolio projects tied to your target employers.', round: 5 },
      ]],
    ],
  },
  launch: {
    name: 'Launch',
    title: 'Land the job',
    lede: 'For seniors and new grads. Entry-level jobs from many sites, checked to make sure they’re real and still open, plus tools to apply and compare offers.',
    note: 'the jobs board already works',
    groups: [
      ['Core tools', [
        { id: 'jobs', title: 'Jobs board', blurb: 'Entry-level jobs, de-duplicated and verified, ranked for you.', now: true, href: '/launch/jobs' },
        { id: 'tracker', title: 'Application tracker', blurb: 'Saved → Applied → Interviewing → Offer.', now: true, href: '/launch/tracker' },
        { id: 'resume-link', title: 'Resume check', blurb: 'A score out of 100, fixes, and missing keywords.', now: true, href: '/plan/resume' },
      ]],
      ['Coming next', [
        { id: 'L1', title: '90-day job search plan', blurb: 'Weekly targets tied to your tracker.', round: 6 },
        { id: 'L2', title: 'Application kit', blurb: 'A tailored resume, cover letter draft, and likely interview questions.', round: 6 },
        { id: 'L3', title: 'Offer comparison', blurb: 'Take-home pay, rent, and commute side by side.', round: 6 },
        { id: 'L4', title: 'Am I on track?', blurb: 'A check-in that adjusts your plan.', round: 6 },
      ]],
    ],
  },
};
