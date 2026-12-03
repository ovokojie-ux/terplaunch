// TerpLaunch shell: routing between Find it / Plan it / Launch, the section loader, and header actions.
import { withLoader } from './ui/loader.js';
import { openAppearance } from './ui/appearance.js';
import { openModal } from './ui/modal.js';
import { SECTIONS } from './features.js';
import { renderStart } from './pages/start.js';
import { renderHome } from './pages/home.js';
import { renderSection } from './pages/section.js';
import { renderMe } from './pages/me.js';

const main = document.getElementById('main');

const ROUTES = [
  { re: /^\/$/, title: 'My route', render: (m, ctx) => renderHome(m, ctx) },
  { re: /^\/start$/, title: 'Where are you right now?', render: (m, ctx) => renderStart(m, ctx) },
  { re: /^\/me$/, title: 'Me', render: (m, ctx) => renderMe(m, ctx) },
  { re: /^\/(find|plan|launch)$/, title: m => SECTIONS[m[1]].name, render: (el, ctx, m) => renderSection(el, m[1]) },
];

const sectionOf = path => (path.match(/^\/(find|plan|launch)(\/|$)/) || [])[1] || null;
let first = true;

function render() {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  for (const r of ROUTES) {
    const m = path.match(r.re);
    if (!m) continue;
    r.render(main, { navigate }, m);
    if ((location.pathname.replace(/\/+$/, '') || '/') !== path) return; // the page redirected
    const t = typeof r.title === 'function' ? r.title(m) : r.title;
    document.title = `${t} · TerpLaunch`;
    const sec = sectionOf(path);
    document.querySelectorAll('.tabs a').forEach(a => {
      if (a.dataset.section === sec) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const me = document.querySelector('[data-me]');
    if (me) { if (path === '/me') me.setAttribute('aria-current', 'page'); else me.removeAttribute('aria-current'); }
    if (!first) { main.querySelector('h1')?.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    first = false;
    return;
  }
  main.innerHTML = `<div class="empty"><h1 class="t-head2" tabindex="-1">This page isn’t in the notebook</h1><p style="margin-top:.6rem"><a href="/" data-link>Go to My route</a></p></div>`;
  document.title = 'Not found · TerpLaunch';
}

export async function navigate(to, { replace = false } = {}) {
  const from = sectionOf(location.pathname);
  const target = sectionOf(new URL(to, location.origin).pathname);
  if (replace) history.replaceState({}, '', to); else history.pushState({}, '', to);
  if (target && target !== from) await withLoader(`Opening ${SECTIONS[target].name}…`, render);
  else render();
}

document.addEventListener('click', e => {
  const a = e.target.closest('a[data-link]');
  if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
    e.preventDefault();
    if (a.getAttribute('href') !== location.pathname) navigate(a.getAttribute('href'));
    return;
  }
  if (e.target.closest('[data-open-appearance]')) openAppearance();
  if (e.target.closest('[data-sign-in]')) {
    openModal(`<div class="head"><span class="label">Sign in</span><button type="button" class="btn small line" data-close>Close</button></div>
      <div class="body stack">
        <p class="t-head3">Coming in step 0.4c</p>
        <p>You’ll be able to sign in with <b>Google</b> or with a <b>6-digit code</b> sent to your email. Signing in keeps your route and settings on all your devices.</p>
        <p class="muted">Everything works without an account. Your answers are saved in this browser.</p>
      </div>`, { label: 'Sign in' });
  }
});

window.addEventListener('popstate', () => {
  render();
});

render();
