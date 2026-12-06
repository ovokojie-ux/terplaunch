// About: what TerpLaunch is, who it's for (with the tools that help each kind of visitor most), the promises
// it keeps, and where every piece of data comes from. Rewritten Dec 6 for the tools-first menus (D6).
import { escapeHtml as esc } from '/shared/text.js';
import { TOOL_BY_ID, toolGroups } from '../features.js';

const WHO = [
  { head: 'In high school, or transferring', text: 'Find out which fields and UMD majors fit you, compare them, see your first year, or plan your transfer.', tools: ['E1', 'E3', 'E4', 'E7', 'E9'] },
  { head: 'At UMD now', text: 'Build this semester’s schedule with live seats, map out four years, and aim at a dream job.', tools: ['P11', 'P3', 'P1', 'events'] },
  { head: 'Graduating, or already graduated', text: 'Find real, still-open entry-level jobs, check your resume, and track applications.', tools: ['jobs', 'resume', 'tracker', 'clubs'] },
  { head: 'Parents, counselors and advisors', text: 'See what a major leads to, what graduates earn, and what each year looks like, with sources.', tools: ['E2', 'E4', 'P3', 'E7'] },
];

const PROMISES = [
  ['Free, and no account needed', 'Every tool works without signing in. Signing in only keeps your profile and look on every device.'],
  ['Your answers stay with you', 'They’re saved in this browser unless you sign in. You can erase them anytime from the Me page.'],
  ['Real data, never made up', 'Every job, number and class comes from a named source. When a source doesn’t have something, we say so instead of guessing.'],
  ['Unofficial', 'A student project, not run, approved or endorsed by the University of Maryland. Your advisor, Testudo and the UMD catalog have the final word.'],
];

const SOURCES = [
  ['Classes, sections and seats', 'Testudo Schedule of Classes', 'https://app.testudo.umd.edu/soc/', 'Whole semester every 3 hours, and your own classes whenever you open the schedule builder.'],
  ['Grades and professor ratings', 'PlanetTerp (student-run)', 'https://planetterp.com', 'Monthly; a class’s grade breakdown the first time someone opens it.'],
  ['Semester dates and deadlines', 'Office of the Registrar', 'https://registrar.umd.edu/calendars/standard-registration-dates-deadlines', 'Monthly.'],
  ['Majors, minors and certificates', 'UMD Admissions “All programs”', 'https://admissions.umd.edu/explore/majors', 'When programs change.'],
  ['Degree requirements and sample plans', 'Each department’s own checklist and 4-year plan', 'https://www.4yearplans.umd.edu/', 'Read by hand; each major lists its sources.'],
  ['AP and IB credit', 'Registrar’s AP and IB charts', 'https://registrar.umd.edu/', 'Checked against the charts each year.'],
  ['High school classes UMD expects', 'UMD Admissions “Freshman Applicants”', 'https://admissions.umd.edu/apply/freshman-applicants', 'Read by hand; last checked December 6, 2026.'],
  ['Transferring to UMD', 'UMD Admissions “Transfer Applicants” and MTAP pages', 'https://admissions.umd.edu/apply/transfer-applicants', 'Read by hand; last checked December 6, 2026.'],
  ['Careers, tasks and skills', 'O*NET 31.0, U.S. Department of Labor', 'https://www.onetonline.org/', 'Yearly. Used under CC BY 4.0.'],
  ['Pay and how many people do a job', 'U.S. Bureau of Labor Statistics (OEWS)', 'https://www.bls.gov/oes/', 'Yearly (May 2025 survey).'],
  ['Job outlook (projected jobs and openings)', 'Projections Central: BLS Employment Projections for the U.S., Maryland Department of Labor for Maryland', 'https://projectionscentral.org/', 'Yearly (2024 to 2034).'],
  ['Career fairs', 'University Career Center fair page', 'https://careers.umd.edu/events/spring-career-fairs-recruiting-events', 'Each semester, copied by hand.'],
  ['How long clearances take', 'Trusted Workforce 2.0 progress reports (Performance.gov)', 'https://www.performance.gov/trusted-workforce/', 'Each quarter, copied by hand.'],
  ['Income taxes', 'IRS, Comptroller of Maryland, DC Office of Tax and Revenue, Virginia Tax', 'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts', 'Each year, copied by hand; the offer comparison lists every source.'],
  ['Typical rent', 'U.S. Census Bureau, American Community Survey (1-year), table B25031', 'https://data.census.gov/table/ACSDT1Y2025.B25031', 'Yearly (2025 survey).'],
  ['Where graduates work', 'U.S. Census Bureau, American Community Survey', 'https://www.census.gov/programs-surveys/acs', 'Yearly.'],
  ['UMD graduates’ earnings', 'U.S. Department of Education, College Scorecard', 'https://collegescorecard.ed.gov/school/?163286', 'Yearly.'],
  ['Jobs', 'Employers’ own career sites and public job boards', '/launch/jobs', 'New jobs every 6 hours, re-checked every 2 hours; each job lists every site it’s on and when we last saw it open.'],
  ['Campus events', 'TerpLink, plus events clubs send us (checked by a moderator)', 'https://terplink.umd.edu/events', 'Every 3 hours.'],
];

export function renderAbout(main) {
  const tool = id => TOOL_BY_ID[id];
  const count = toolGroups().reduce((n, g) => n + g.ready.length, 0);
  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">About TerpLaunch</h1><span class="label">Unofficial · made by students</span></div>
    <div class="about-grid">
      <section class="about-main">
        <p class="t-body about-lead">TerpLaunch is ${count} free tools for the whole trip through the University of Maryland: choosing a major, planning classes, finding a career direction, and landing a job. Use any of them, in any order, wherever you are.</p>
      </section>
      <aside class="sticky about-note" style="--r:1.4deg"><span class="tape"></span><p class="t-note">Majors · Classes · Jobs</p><p>Spotted something wrong? Every number links to where it came from, so you can check it.</p></aside>
    </div>

    <h2 class="t-head2 about-h" id="who">Who it’s for</h2>
    <div class="about-who">${WHO.map((w, i) => `<article class="card about-who-card" style="--r:${['-.3deg', '.25deg', '-.2deg', '.3deg'][i]}"><div class="body">
      <h3 class="t-head3">${esc(w.head)}</h3>
      <p>${esc(w.text)}</p>
      <ul class="about-tools">${w.tools.map(tool).filter(f => f?.now).map(f => `<li><a href="${esc(f.href)}" data-link>${esc(f.title)}</a></li>`).join('')}</ul>
    </div></article>`).join('')}</div>
    <p class="about-all"><a class="btn line" href="/tools" data-link>See all ${count} tools</a></p>

    <h2 class="t-head2 about-h" id="promises">What we promise</h2>
    <div class="about-promises">${PROMISES.map(([h, t], i) => `<div class="sticky${i % 2 ? ' alt' : ''}" style="--r:${['-1deg', '.8deg', '-.6deg', '1deg'][i]}"><span class="label">${esc(h)}</span><p>${esc(t)}</p></div>`).join('')}</div>

    <h2 class="t-head2 about-h" id="data">Where the data comes from</h2>
    <div class="card about-sources" style="--r:-.2deg"><div class="body"><ul>
      ${SOURCES.map(([what, who, url, when]) => `<li><span class="label">${esc(what)}</span>${url.startsWith('/') ? `<a href="${esc(url)}" data-link>${esc(who)}</a>` : `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(who)} ↗</a>`}<small>${esc(when)}</small></li>`).join('')}
    </ul></div></div>
    <p class="muted about-fine">For official help, visit the <a href="https://careers.umd.edu" target="_blank" rel="noopener">University Career Center</a> or your academic advisor.</p>`;
}
