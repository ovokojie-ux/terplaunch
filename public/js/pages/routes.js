// Me → My routes (S6). One main thing: the routes you saved, each a major + dream job + four-year plan,
// with "Switch to this route". The route you're on now sits at the top with "Save this route".
// Kept in this browser (like the four-year plan itself).
import { escapeHtml as esc } from '/shared/text.js';
import { routeCredits, MAX_ROUTES } from '/shared/routes.js';
import { encodeFourYear } from '/shared/share.js';
import { estimate } from '/shared/examCredit.js';
import { majorName } from '/shared/profile.js';
import { currentRoute, savedRoutes, savedAs, saveCurrentRoute, switchRoute, renameRoute, deleteRoute } from '../state/routes.js';
import { currentProfile } from '../state/profile.js';
import { openModal, closeModal } from '../ui/modal.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { openShare } from '../ui/share.js';
import { toast } from '../ui/toast.js';

const day = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const tilt = i => ['-.35deg', '.3deg', '-.2deg', '.4deg'][i % 4];

function facts(r) {
  const credits = routeCredits(r, estimate);
  const fy = r.fourYear;
  return `<ul class="rt-facts">
    <li><span class="label">Major</span><span>${esc(r.majorName || majorName(fy.major) || fy.major)}</span></li>
    <li><span class="label">Dream job</span><span>${r.dream ? esc(r.dream.title) : '<span class="muted">none picked</span>'}</span></li>
    ${credits ? `<li><span class="label">Coming in with</span><span>${credits} credit${credits === 1 ? '' : 's'} (AP/IB, college)</span></li>` : ''}
    ${fy.interests.length ? `<li><span class="label">Interests</span><span>${esc(fy.interests.join(', '))}</span></li>` : ''}
    ${Object.keys(fy.swaps).length ? `<li><span class="label">Your swaps</span><span>${Object.keys(fy.swaps).length} class${Object.keys(fy.swaps).length === 1 ? '' : 'es'} changed</span></li>` : ''}
  </ul>`;
}

export function renderRoutes(main) {
  main.innerHTML = `<div class="rt-page" data-rt>
    <div class="page-head"><h1 class="t-head" tabindex="-1">My routes</h1><span class="label">Kept in this browser</span></div>
    <p class="page-lede">A route is a major, a dream job, and the four-year plan between them. Save a few to compare “what if” paths, and switch whenever you like: your four-year plan and dream job follow the one you pick, and so do How ready am I?, This week and the course finder.</p>
    <div data-body></div>
  </div>`;
  const root = main.querySelector('[data-rt]');
  const body = root.querySelector('[data-body]');

  function draw() {
    const cur = currentRoute();
    const saved = savedRoutes();
    const match = savedAs(cur);
    const p = currentProfile();
    const meMajor = p?.school?.majorIds?.[0];
    const mismatch = cur && meMajor && meMajor !== cur.fourYear.major && ['umd', 'grad'].includes(p?.stage);
    body.innerHTML = `
      <section class="sticky rt-now" style="--r:-.6deg" aria-labelledby="rt-now-h">
        <span class="tape"></span>
        <span class="label">You’re on</span>
        ${cur ? `<h2 class="t-head3" id="rt-now-h">${esc(match ? match.name : cur.name)}</h2>
          ${facts(cur)}
          <div class="row rt-now-go">
            ${match ? `<span class="small">Saved${match.name !== cur.name ? ` as “${esc(match.name)}”` : ''}.</span>` : `<button type="button" class="btn small" data-save ${saved.length >= MAX_ROUTES ? 'disabled' : ''}>Save this route</button>`}
            <a class="btn small line" href="/plan/four-year" data-link>Open the plan</a>
          </div>
          ${!match && saved.length >= MAX_ROUTES ? `<p class="small">You have ${MAX_ROUTES} saved routes, the most. Delete one to save this.</p>` : ''}
          ${mismatch ? `<p class="small rt-note">Your Me page says your major is ${esc(majorName(meMajor))}. If you’re switching majors, <a href="/me" data-link>change it there</a> too; jobs and events use it.</p>` : ''}`
        : `<h2 class="t-head3" id="rt-now-h">No route yet</h2>
          <p>Build a four-year plan for a major (a dream job is optional), and it becomes your route.</p>
          <div class="row rt-now-go"><a class="btn small" href="/plan/four-year" data-link>Build my plan</a><a class="btn small line" href="/find/first-year" data-link>Or start with your first year</a></div>`}
      </section>
      <section class="rt-saved" aria-labelledby="rt-saved-h">
        <h2 class="t-head2" id="rt-saved-h">Saved routes${saved.length ? ` <span class="label">${saved.length} of ${MAX_ROUTES}</span>` : ''}</h2>
        ${saved.length ? `<div class="rt-grid">${saved.map((r, i) => {
          const on = match?.id === r.id;
          return `<article class="card rt-card${on ? ' on' : ''}" style="--r:${tilt(i)}" data-id="${esc(r.id)}">
            <div class="head"><span class="label">Saved ${esc(day(r.savedAt))}</span>${popButton(`rt-${r.id}`, '<span aria-hidden="true">⋯</span><span class="sr-only">Options for this route</span>', { cls: 'rt-more', align: 'right' })}</div>
            <div class="body">
              <h3 class="t-head3">${esc(r.name)}</h3>
              ${facts(r)}
              ${on ? '<p class="rt-on"><b>You’re on this route.</b></p>' : '<button type="button" class="btn small" data-switch>Switch to this route</button>'}
            </div>
          </article>`;
        }).join('')}</div>`
        : `<p class="muted">Nothing saved yet. ${cur ? 'Save the route you’re on, then change your major or dream job on the four-year plan and save that one too.' : 'Once you have a route, save it here.'}</p>`}
      </section>`;
    for (const r of saved) {
      bindPop(body, `rt-${r.id}`, () => [
        { label: 'Rename…', act: () => rename(r) },
        { label: 'Share a link', sub: 'Opens this plan for someone else', act: () => openShare({ title: `Four-year plan: ${r.name}`, url: `${location.origin}/plan/four-year#plan=${encodeFourYear(r.fourYear)}`, subject: `My route: ${r.name}`, note: 'The link holds this route’s major, interests, dream job, AP/IB scores, college classes and swaps. Anyone with the link can see them. TerpLaunch doesn’t save it, and opening it never changes their own plan.' }) },
        { sep: true },
        { label: 'Delete', act: () => remove(r) },
      ]);
    }
  }

  function rename(r) {
    openModal(`<form class="modal-body"><h2 class="t-head3">Rename this route</h2>
      <label class="field"><span class="label">Name</span><input class="blank" name="n" maxlength="80" value="${esc(r.name)}"></label>
      <div class="row"><button class="btn">Save</button><button type="button" class="btn line" data-close>Cancel</button></div></form>`, {
      label: 'Rename route',
      onMount: box => {
        const f = box.querySelector('form');
        f.n.select();
        f.addEventListener('submit', e => { e.preventDefault(); renameRoute(r.id, f.n.value); closeModal(); draw(); toast('Renamed'); });
      },
    });
  }
  function remove(r) {
    openModal(`<div class="modal-body"><h2 class="t-head3">Delete “${esc(r.name)}”?</h2><p>Only the saved copy goes. The route you’re on stays as it is.</p>
      <div class="row"><button type="button" class="btn" data-yes>Delete it</button><button type="button" class="btn line" data-close>Keep it</button></div></div>`, {
      label: 'Delete route',
      onMount: box => box.querySelector('[data-yes]').addEventListener('click', () => { deleteRoute(r.id); closeModal(); draw(); toast('Deleted'); }),
    });
  }

  body.addEventListener('click', e => {
    if (e.target.closest('[data-save]')) {
      const r = saveCurrentRoute();
      if (r?.full) toast(`You have ${MAX_ROUTES} saved routes, the most. Delete one first.`, { ms: 3200 });
      else if (r) toast(r.existed ? `Already saved as “${r.route.name}”.` : 'Saved');
      draw();
      return;
    }
    const sw = e.target.closest('[data-switch]');
    if (sw) {
      const id = sw.closest('[data-id]').dataset.id;
      const go = () => {
        const res = switchRoute(id);
        if (!res) return;
        draw();
        toast(res.kept ? `Switched to “${res.route.name}”. The route you left is saved as “${res.kept.name}”.` : `Switched to “${res.route.name}”.`, { ms: 4200 });
        root.querySelector('.rt-now')?.scrollIntoView({ block: 'nearest' });
      };
      const cur = currentRoute();
      // Normally the route you leave is saved first. With a full list it can't be, so ask.
      if (cur && !savedAs(cur) && savedRoutes().length >= MAX_ROUTES) {
        openModal(`<div class="modal-body"><h2 class="t-head3">Switch without saving?</h2><p>You have ${MAX_ROUTES} saved routes, the most, so the one you’re on (${esc(cur.name)}) can’t be saved first. Delete a saved route to keep it, or switch anyway.</p>
          <div class="row"><button type="button" class="btn" data-yes>Switch anyway</button><button type="button" class="btn line" data-close>Cancel</button></div></div>`, {
          label: 'Switch route',
          onMount: box => box.querySelector('[data-yes]').addEventListener('click', () => { closeModal(); go(); }),
        });
        return;
      }
      go();
    }
  });
  draw();
}
