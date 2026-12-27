// TerpLaunch shell: routing, the header tabs, the first-visit rocket loader, and header actions.
import { launchOnce } from './ui/loader.js';
import { destroySheets } from './ui/sheet.js';
import { closePop } from './ui/popmenu.js';
import { openReport } from './ui/report.js';
import { initMenus, close as closeMenu, markTab } from './ui/menus.js';
import { initSeasonal } from './ui/seasonal.js';
import { openAppearance } from './ui/appearance.js';
import { toast } from './ui/toast.js';
import { openSignIn, openAccount } from './ui/signin.js';
import { loadAccount, signedInUser } from './state/account.js';
import { currentProfile } from './state/profile.js';
import { openModal, closeModal } from './ui/modal.js';
import { startTour, stopTour, tourSeen, tipsOff, setTipsOff, tourActive } from './ui/tour.js';
import { TOURS, pageTour } from './tours.js';
import { renderStart } from './pages/start.js';
import { renderHome } from './pages/home.js';
import { renderTools } from './pages/tools.js';
import { renderMe } from './pages/me.js';
import { renderFourYear } from './pages/fouryear.js';
import { renderSchedule } from './pages/schedule.js';
import { renderAbout } from './pages/about.js';
import { renderJobs, renderJob } from './pages/jobs.js';
import { renderTracker } from './pages/tracker.js';
import { renderAboutYou } from './pages/aboutyou.js';
import { renderFields, renderField } from './pages/fields.js';
import { renderMajors } from './pages/majors.js';
import { renderCompare } from './pages/compare.js';
import { renderFirstYear } from './pages/firstyear.js';
import { renderDreamJob } from './pages/dreamjob.js';
import { renderReadiness } from './pages/readiness.js';
import { renderCourses } from './pages/courses.js';
import { renderWeek } from './pages/week.js';
import { renderRouteMap } from './pages/routemap.js';
import { renderRoutes } from './pages/routes.js';
import { renderApCredit } from './pages/apcredit.js';
import { renderNextClasses } from './pages/nextclasses.js';
import { renderWeekAtUmd } from './pages/weekatumd.js';
import { renderTransfer } from './pages/transfer.js';
import { renderResume } from './pages/resume.js';
import { renderCalendar } from './pages/calendar.js';
import { renderClubs } from './pages/clubs.js';
import { renderCompareJobs } from './pages/comparejobs.js';
import { renderPlanB } from './pages/planb.js';
import { renderLadder } from './pages/ladder.js';
import { renderRecruiting } from './pages/recruiting.js';
import { renderProjects } from './pages/projects.js';
import { renderOffers } from './pages/offers.js';
import { renderKit } from './pages/kit.js';
import { renderAsk } from './pages/ask.js';
import { renderSearchPlan } from './pages/searchplan.js';
import { renderReminders } from './pages/reminders.js';
import { renderCheckIn } from './pages/checkin.js';
import { autoEnhance } from './ui/dropdown.js';

const main = document.getElementById('main');

const ROUTES = [
  // The schedule builder opens first (asked Dec 27); the old home page (next step, events, new jobs) is /home.
  { re: /^\/$/, title: 'Semester schedule', render: m => renderSchedule(m) },
  { re: /^\/home$/, title: 'Home', render: (m, ctx) => renderHome(m, ctx) },
  { re: /^\/start$/, title: 'Where are you right now?', render: (m, ctx) => renderStart(m, ctx) },
  { re: /^\/me$/, title: 'Me', render: (m, ctx) => renderMe(m, ctx) },
  { re: /^\/me\/routes$/, title: 'My routes', render: m => renderRoutes(m) },
  { re: /^\/me\/reminders$/, title: 'Reminders', render: m => renderReminders(m) },
  { re: /^\/about$/, title: 'About', render: m => renderAbout(m) },
  { re: /^\/find\/about-you$/, title: 'About you', render: m => renderAboutYou(m) },
  { re: /^\/find\/first-year$/, title: 'Your first year at UMD', render: m => renderFirstYear(m) },
  { re: /^\/find\/compare$/, title: 'Compare majors', render: m => renderCompare(m) },
  { re: /^\/find\/ap-credit$/, title: 'AP and IB credit', render: m => renderApCredit(m) },
  { re: /^\/find\/next-classes$/, title: 'What to take next', render: m => renderNextClasses(m) },
  { re: /^\/find\/week$/, title: 'A week at UMD', render: m => renderWeekAtUmd(m) },
  { re: /^\/find\/transfer$/, title: 'Transfer path', render: m => renderTransfer(m) },
  { re: /^\/find\/route-map$/, title: 'Route map', render: m => renderRouteMap(m) },
  { re: /^\/find\/majors$/, title: 'Majors that fit you', render: m => renderMajors(m) },
  { re: /^\/find\/fields$/, title: 'Fields and careers', render: m => renderFields(m) },
  { re: /^\/find\/fields\/([a-z-]+)$/, title: 'Field', render: (el, ctx, m) => renderField(el, m[1]) },
  { re: /^\/plan\/readiness$/, title: 'How ready am I?', render: m => renderReadiness(m) },
  { re: /^\/plan\/courses$/, title: 'Course finder', render: m => renderCourses(m) },
  { re: /^\/plan\/week$/, title: 'This week', render: m => renderWeek(m) },
  { re: /^\/plan\/dream-job$/, title: 'Pick a dream job', render: m => renderDreamJob(m) },
  { re: /^\/plan\/four-year$/, title: 'Four-year plan', render: m => renderFourYear(m) },
  { re: /^\/plan\/schedule$/, title: 'Semester schedule', render: m => renderSchedule(m) },
  { re: /^\/plan\/resume$/, title: 'Resume check', render: m => renderResume(m) },
  { re: /^\/plan\/calendar$/, title: 'Campus calendar', render: m => renderCalendar(m) },
  { re: /^\/plan\/clubs$/, title: 'Clubs & offices', render: m => renderClubs(m) },
  { re: /^\/plan\/recruiting$/, title: 'Recruiting calendar', render: m => renderRecruiting(m) },
  { re: /^\/plan\/ladder$/, title: 'Internship ladder', render: m => renderLadder(m) },
  { re: /^\/plan\/compare-jobs$/, title: 'Compare two dream jobs', render: m => renderCompareJobs(m) },
  { re: /^\/plan\/plan-b$/, title: 'Plan B paths', render: m => renderPlanB(m) },
  { re: /^\/plan\/projects$/, title: 'Project ideas', render: m => renderProjects(m) },
  { re: /^\/launch\/jobs$/, title: 'Jobs', render: m => renderJobs(m) },
  { re: /^\/launch\/jobs\/([^/]+)$/, title: 'Job', render: (el, ctx, m) => renderJob(el, decodeURIComponent(m[1])) },
  { re: /^\/launch\/tracker$/, title: 'Application tracker', render: m => renderTracker(m) },
  { re: /^\/launch\/plan$/, title: '90-day job search plan', render: m => renderSearchPlan(m) },
  { re: /^\/launch\/check-in$/, title: 'Am I on track?', render: m => renderCheckIn(m) },
  { re: /^\/launch\/offers$/, title: 'Compare job offers', render: m => renderOffers(m) },
  { re: /^\/launch\/kit$/, title: 'Application kit', render: m => renderKit(m) },
  { re: /^\/ask$/, title: 'Ask a question', render: m => renderAsk(m) },
  // Every tool on one page. The old section pages open it at their group.
  { re: /^\/(tools|find|plan|launch)$/, title: 'All tools', render: (el, ctx, m) => renderTools(el, m[1]) },
];

let first = true;

const currentPath = () => location.pathname.replace(/\/+$/, '') || '/';

function render() {
  const path = currentPath();
  destroySheets();
  closePop({ focus: false });
  if (tourActive()) stopTour('skipped'); // the page changed underneath the tour
  for (const r of ROUTES) {
    const m = path.match(r.re);
    if (!m) continue;
    try { r.render(main, { navigate }, m); } catch (err) {
      // One page's mistake shouldn't stop the whole site: say so on the page, keep the menus working.
      console.error(err);
      main.innerHTML = `<div class="empty"><h1 class="t-head2" tabindex="-1">This page hit a problem</h1><p style="margin-top:.6rem">Something on this page didn’t work. Try reloading it, or <a href="/" data-link>go home</a>.</p></div>`;
    }
    if ((location.pathname.replace(/\/+$/, '') || '/') !== path) return; // the page redirected
    const t = typeof r.title === 'function' ? r.title(m) : r.title;
    document.title = `${t} · TerpLaunch`;
    markTab(path === '/' ? '/plan/schedule' : path);
    closeMenu({ focus: false, instant: true });
    if (!first) { main.querySelector('h1')?.focus({ preventScroll: true }); if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView(); else window.scrollTo(0, 0); }
    else if (location.hash) setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 50);
    first = false;
    scheduleTour(path);
    return;
  }
  main.innerHTML = `<div class="empty"><h1 class="t-head2" tabindex="-1">We couldn’t find that page</h1><p style="margin-top:.6rem"><a href="/" data-link>Go home</a> or see <a href="/tools" data-link>all tools</a></p></div>`;
  document.title = 'Not found · TerpLaunch';
}

export async function navigate(to, { replace = false } = {}) {
  if (replace) history.replaceState({}, '', to); else history.pushState({}, '', to);
  render();
}

document.addEventListener('click', e => {
  const a = e.target.closest('a[data-link]');
  if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
    e.preventDefault();
    if (a.getAttribute('href') !== location.pathname + location.hash) navigate(a.getAttribute('href'));
    return;
  }
  if (e.target.closest('[data-tour-site]')) startTour([{ id: 'site', steps: TOURS.site }]);
  if (e.target.closest('[data-open-appearance]')) openAppearance();
  if (e.target.closest('[data-report]')) openReport();
  if (e.target.closest('[data-help]')) openHelp();
  if (e.target.closest('[data-sign-in]')) {
    if (signedInUser()) openAccount({ navigate });
    else openSignIn({ onSignedIn: afterSignIn });
  }
});

window.addEventListener('popstate', () => {
  render();
});

// ---- guided tours: the welcome tour plus this page's tour, the first time each is seen
let tourTimer;
function scheduleTour(path, waited = 0) {
  clearTimeout(tourTimer);
  if (path === '/start') return; // the start page explains itself; the tour begins on the next page
  tourTimer = setTimeout(() => {
    if (document.querySelector('.loader:not([hidden])')) return scheduleTour(path, waited);
    // Some pages fill in after loading data (the four-year plan): wait for that, up to 4 seconds.
    const wait = pageTour(path)?.waitFor;
    if (wait && !document.querySelector(wait) && waited < 4000) return scheduleTour(path, waited + 150);
    if (currentPath() !== path || tourActive() || document.querySelector('.modal') || tipsOff()) return;
    const parts = [];
    if (!tourSeen('site')) parts.push({ id: 'site', steps: TOURS.site });
    const page = pageTour(path);
    if (page && !tourSeen(page.id)) parts.push(page);
    if (parts.length) startTour(parts);
  }, 150);
}

function openHelp() {
  const page = pageTour(currentPath());
  openModal(`<div class="head"><span class="label">Help</span><button type="button" class="btn small line" data-close>Close</button></div>
    <div class="body stack">
      <p>Take the tour again anytime.</p>
      <div class="row"><button type="button" class="btn" data-tour-site>Tour of TerpLaunch</button>${page ? '<button type="button" class="btn line" data-tour-page>Tour this page</button>' : ''}</div>
      <label class="check"><input type="checkbox" data-tips ${tipsOff() ? '' : 'checked'}><span class="box"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 L11 24 L27 2" stroke-width="4" fill="none" stroke-linecap="round"/></svg></span><span>Show a short tour the first time I open a page</span></label>
      <p class="muted" style="font-size:.9rem">For official help, visit the <a href="https://careers.umd.edu" target="_blank" rel="noopener">University Career Center</a> or your academic advisor. TerpLaunch is a student project, not run by UMD.</p>
    </div>`, {
    label: 'Help',
    onMount: box => {
      box.querySelector('[data-tips]').addEventListener('change', e => setTipsOff(!e.target.checked));
      box.querySelector('[data-tour-site]').addEventListener('click', () => { closeModal(); startTour([{ id: 'site', steps: TOURS.site }]); });
      box.querySelector('[data-tour-page]')?.addEventListener('click', () => { closeModal(); startTour([page]); });
    },
  });
}

// After signing in, the account's saved profile may have replaced this browser's: redraw the page,
// and skip "Where are you right now?" if the account already knows.
export function afterSignIn({ changed } = {}) {
  if (location.pathname === '/start' && currentProfile()?.stage) navigate('/home', { replace: true });
  else if (changed) render();
}


const SIGNIN_ERRORS = {
  cancelled: 'Google sign-in was cancelled.',
  expired: 'That sign-in took too long. Try again.',
  google: 'Google sign-in didn’t work. Try again, or use an email code.',
  'google-off': 'Google sign-in isn’t set up on this server yet.',
};

initMenus();
initSeasonal();

// The logo's flame flickers about three times a second. A timer, not a CSS animation: animating part of an SVG
// restyles the page every frame on the main thread, which made taps lag on phones. Still when motion is off.
setInterval(() => {
  const root = document.documentElement;
  if (document.hidden || root.dataset.motion === 'off' || (root.dataset.motion !== 'on' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  for (const f of document.querySelectorAll('.rocket .flame')) f.classList.toggle('flick');
}, 320);
render();
launchOnce();
window.tlBooted?.(); // tells boot-guard.js the site started

{
  const q = new URLSearchParams(location.search);
  const viaGoogle = q.get('signed_in') === 'google';
  const err = q.get('signin_error');
  if (viaGoogle || err) history.replaceState({}, '', location.pathname);
  if (err) toast(SIGNIN_ERRORS[err] || 'Sign-in didn’t work. Try again.', { ms: 4000 });
  loadAccount({ atSignIn: viaGoogle }).then(r => {
    if (viaGoogle && r.user) { toast(`Signed in as ${r.user.email}`, { ms: 2600 }); afterSignIn(r); }
    else if (r.changed) render();
  });
}
autoEnhance();
