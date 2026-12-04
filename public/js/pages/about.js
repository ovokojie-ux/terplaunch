// About: what TerpLaunch is, who it's for, and where every piece of data comes from.
import { escapeHtml as esc } from '/shared/text.js';

const SOURCES = [
  ['Classes, sections and seats', 'Testudo Schedule of Classes', 'https://app.testudo.umd.edu/soc/', 'Whole semester weekly, seats every 3 hours, and your own classes whenever you open the schedule builder.'],
  ['Grades and professor ratings', 'PlanetTerp (student-run)', 'https://planetterp.com', 'Monthly; a class’s grade breakdown the first time someone opens it.'],
  ['Semester dates and deadlines', 'Office of the Registrar', 'https://registrar.umd.edu/calendars/standard-registration-dates-deadlines', 'Monthly.'],
  ['Majors, minors and certificates', 'UMD Admissions “All programs”', 'https://admissions.umd.edu/explore/majors', 'When programs change.'],
  ['Degree requirements and sample plans', 'Each department’s own checklist and 4-year plan', 'https://www.4yearplans.umd.edu/', 'Read by hand; each major lists its sources.'],
  ['AP and IB credit', 'Registrar’s AP and IB charts', 'https://registrar.umd.edu/', 'Checked against the charts each year.'],
  ['Careers and pay', 'O*NET 31.0 (U.S. Department of Labor) and the College Scorecard', 'https://www.onetonline.org/', 'Yearly. O*NET is used under CC BY 4.0.'],
];

export function renderAbout(main) {
  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">About TerpLaunch</h1><span class="label">Unofficial · student-made</span></div>
    <div class="about-grid">
      <section class="about-main">
        <p class="t-body">TerpLaunch is one route through UMD. <b>Find it</b> helps high schoolers find a field and a major that fit. <b>Plan it</b> turns a major into four years of classes and a semester schedule. <b>Launch</b> helps seniors land the job.</p>
        <p class="t-body">It is a student project. It is not run, approved or endorsed by the University of Maryland. Your advisor, Testudo and the UMD catalog always have the final word.</p>
        <p class="t-body">Your answers stay in this browser unless you sign in. Signing in only saves your profile and look, so they follow you to other devices.</p>
      </section>
      <aside class="sticky about-note" style="--r:1.4deg"><span class="tape"></span><p class="t-note">Find it. Plan it. Launch.</p><p>Spotted something wrong? Every number links to where it came from, so you can check it.</p></aside>
    </div>
    <h2 class="t-head2 about-h" id="data">Where the data comes from</h2>
    <div class="card about-sources" style="--r:-.2deg"><div class="body"><ul>
      ${SOURCES.map(([what, who, url, when]) => `<li><span class="label">${esc(what)}</span><a href="${esc(url)}" target="_blank" rel="noopener">${esc(who)} ↗</a><small>${esc(when)}</small></li>`).join('')}
    </ul></div></div>
    <p class="muted about-fine">We never make up listings or numbers. If a source doesn’t have something, we say so instead of guessing.</p>`;
}
