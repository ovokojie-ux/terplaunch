// First visit: "Where are you right now?" Sends each person to the section built for them.
import { updateProfile, currentProfile } from '../state/profile.js';

const CARDS = [
  { stage: 'hs', section: 'find', tab: 'find', tag: 'Find it', who: 'I’m in high school', also: 'or transferring to UMD', what: 'Find fields and UMD majors that fit what you like, and see which classes to take.', go: 'Find my fit →', r: '-1deg' },
  { stage: 'umd', section: 'plan', tab: 'plan', tag: 'Plan it', who: 'I’m at UMD now', also: 'any year, any major', what: 'Pick a dream job and get a semester-by-semester route to get there.', go: 'Plan my route →', r: '.6deg' },
  { stage: 'grad', section: 'launch', tab: 'launch', tag: 'Launch', who: 'I’m graduating', also: 'or just graduated', what: 'Find real, still-open entry-level jobs and get ready to apply.', go: 'Start my search →', r: '-.5deg' },
];

export function renderStart(main, { navigate }) {
  const p = currentProfile();
  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">Where are you right now?</h1></div>
    <p class="page-lede">TerpLaunch is one route through UMD: <b>find</b> a major that fits, <b>plan</b> your way to a dream job, and <b>launch</b> your career. Pick where you are and we’ll start you there.</p>
    <div class="start-grid">
      ${CARDS.map(c => `
        <button type="button" class="card lift stage-card ${c.tab}" style="--r:${c.r}" data-stage="${c.stage}" data-section="${c.section}" aria-pressed="${p?.stage === c.stage}">
          <span class="head"><span class="label">${c.tag}</span>${p?.stage === c.stage ? '<span class="t-note" style="font-size:1.2rem">your pick</span>' : ''}</span>
          <span class="body">
            <span class="who">${c.who}</span>
            <span class="label" style="text-transform:none;letter-spacing:.02em">${c.also}</span>
            <span class="what">${c.what}</span>
            <span class="go">${c.go}</span>
          </span>
        </button>`).join('')}
    </div>
    <p class="row"><button type="button" class="linkish" data-stage="browsing">Just looking around</button><span class="muted" style="font-size:.9rem">You can switch anytime from the tabs at the top.</span></p>`;

  main.querySelectorAll('[data-stage]').forEach(b => b.addEventListener('click', () => {
    updateProfile({ stage: b.dataset.stage });
    navigate(b.dataset.section ? `/${b.dataset.section}` : '/');
  }));
}
