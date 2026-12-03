import { route, navigate, api, meta, icon, BRAND_MARK, state, resetAll, esc } from './core.js';
import { renderHome, renderJobs, renderJob } from './jobs.js';
import { renderResume } from './resume.js';
import { renderEvents } from './events.js';
import { renderResources, renderTracker, openOnboarding } from './profile.js';

const NAV = [['/', 'Home', 'rocket'], ['/jobs', 'Jobs', 'briefcase'], ['/resume', 'Resume', 'doc'], ['/events', 'Events', 'calendar'], ['/resources', 'UMD resources', 'cap'], ['/tracker', 'My applications', 'bookmark']];

function shell() {
  document.getElementById('brandMark').innerHTML = BRAND_MARK;
  document.getElementById('nav').innerHTML = NAV.map(([h, l, i]) => `<a href="#${h}" data-nav="${h}">${icon(i, 'sm')}${l}</a>`).join('');
  document.getElementById('bottomNav').innerHTML = NAV.filter(n => n[0] !== '/resources').map(([h, l, i]) => `<a href="#${h}" data-nav="${h}">${icon(i)}${l.replace('My applications', 'Tracker')}</a>`).join('');
  const pb = document.getElementById('profileBtn');
  const paint = () => { pb.innerHTML = `${icon('user', 'sm')}<span class="label">${state.profile?.name ? esc(state.profile.name) : state.profile ? 'Profile' : 'Set up profile'}</span>`; };
  paint();
  pb.addEventListener('click', () => openOnboarding());
  window.addEventListener('storage', paint);
  window.addEventListener('profile-changed', paint);
  document.getElementById('resetLink').addEventListener('click', e => { e.preventDefault(); if (confirm('Clear your profile, saved jobs, reminders link, and resume results from this browser?')) resetAll(); });
}

function banner() {
  const m = meta.value;
  const el = document.getElementById('banner');
  if (m?.demo) el.innerHTML = `<div class="banner"><div class="banner-inner">${icon('alert', 'sm')}<span><b>Demo mode:</b> every employer, job, and event shown is fictional sample data for testing the interface. Turn off DEMO and run the live sources for real listings.</span></div></div>`;
}

route(/^\/$/, renderHome);
route(/^\/jobs/, renderJobs);
route(/^\/job\/(.+)$/, renderJob);
route(/^\/resume/, renderResume);
route(/^\/events/, renderEvents);
route(/^\/resources/, renderResources);
route(/^\/tracker/, renderTracker);

shell();
try { meta.value = await api('/meta'); } catch { meta.value = null; }
banner();
window.addEventListener('hashchange', navigate);
navigate();
if (!state.profile && !sessionStorage.getItem('tl.onboardSeen')) {
  try { sessionStorage.setItem('tl.onboardSeen', '1'); } catch { /* ignore */ }
  setTimeout(() => openOnboarding(), 400);
}
