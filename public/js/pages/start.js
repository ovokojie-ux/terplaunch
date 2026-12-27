// First visit: "Where are you right now?", then one or two quick questions (skippable).
import { updateProfile, currentProfile } from '../state/profile.js';
import { HS_GRADES, gradTerms } from '/shared/profile.js';
import { majorSelect, plainSelect, chips, readChips, bindChips } from '../ui/fields.js';
import { hsRouteMajor } from '../state/routes.js';
import { majorName } from '/shared/profile.js';

const CARDS = [
  { stage: 'hs', section: 'find', tab: 'find', tag: 'High school', who: 'I’m in high school', also: 'or transferring to UMD', what: 'Find fields and UMD majors that fit what you like, and see which classes to take.', go: 'Find my fit →', r: '-1deg' },
  { stage: 'umd', section: 'plan', tab: 'plan', tag: 'At UMD', who: 'I’m at UMD now', also: 'any year, any major', what: 'Pick a dream job and get a semester-by-semester route to get there.', go: 'Plan my route →', r: '.6deg' },
  { stage: 'grad', section: 'launch', tab: 'launch', tag: 'Graduating', who: 'I’m graduating', also: 'or just graduated', what: 'Find real, still-open entry-level jobs and get ready to apply.', go: 'Start my search →', r: '-.5deg' },
];

function questions(stage, p) {
  if (stage === 'hs') {
    return `<p class="t-head3" style="margin-bottom:.6rem">What grade are you in?</p>
      ${chips({ name: 'hsGrade', label: 'Grade', options: HS_GRADES, selected: p?.school?.hsGrade || '', multi: false })}`;
  }
  // A high schooler's route carries over: the major they were heading toward is filled in.
  const mine = p?.school?.majorIds?.[0] || '';
  const carried = mine ? '' : hsRouteMajor();
  return `<label class="field"><span class="label">Your major</span>${majorSelect({ name: 'major', selected: mine || carried })}
      <span class="hint">${carried ? `Filled in from what you explored before: ${majorName(carried)}. Change it if that’s not your major.` : 'Not listed or undecided? Leave it blank. You can change it anytime.'}</span></label>
    <label class="field"><span class="label">${stage === 'grad' ? 'When do you (or did you) graduate?' : 'When do you expect to graduate?'}</span>${plainSelect({ name: 'gradTerm', options: gradTerms(), selected: p?.school?.gradTerm || '', placeholder: 'Choose…' })}</label>`;
}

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
    const stage = b.dataset.stage;
    updateProfile({ stage });
    if (stage === 'browsing') { navigate('/home'); return; }
    renderQuestions(main, stage, b.dataset.section, navigate);
  }));
}

function renderQuestions(main, stage, section, navigate) {
  const p = currentProfile();
  const count = stage === 'hs' ? 'One quick question' : 'Two quick questions';
  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">${count}</h1></div>
    <p class="page-lede">So we can tailor things to you. Your answers stay in this browser unless you sign in.</p>
    <form class="card" style="--r:-.4deg;max-width:36rem;margin-top:1.6rem" novalidate>
      <div class="head"><span class="label">About you</span><span class="t-note" style="font-size:1.2rem">skip anything</span></div>
      <div class="body">
        ${questions(stage, p)}
        <div class="row" style="margin-top:1.2rem"><button class="btn" type="submit">Continue</button><button class="btn line" type="button" data-skip>Skip for now</button><button class="linkish" type="button" data-back style="margin-left:auto">← Back</button></div>
      </div>
    </form>`;
  main.querySelector('h1').focus();
  const form = main.querySelector('form');
  bindChips(form);
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (stage === 'hs') updateProfile({ school: { hsGrade: readChips(form, 'hsGrade')[0] || '' } });
    else {
      const major = form.elements.major.value;
      updateProfile({ school: { majorIds: major ? [major] : [], gradTerm: form.elements.gradTerm.value } });
    }
    navigate('/home');
  });
  form.querySelector('[data-skip]').addEventListener('click', () => navigate('/home'));
  form.querySelector('[data-back]').addEventListener('click', () => renderStart(main, { navigate }));
}
