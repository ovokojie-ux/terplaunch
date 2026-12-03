// Onboarding / profile editor, Resources page, and Application tracker.
import { MAJORS, MINORS, CITIES, findMajor, programId, RESOURCES, ORGS, SKILL_BUILDERS } from '/shared/umd.js';
import { ROLE_FAMILIES } from '/shared/roles.js';
import { platformLinks } from '/shared/platforms.js';
import { SKILL_CATEGORIES } from '/shared/skills.js';
import { state, save, esc, icon, openModal, closeModal, modalHead, toast, api, STAGES, fmtDate, meta } from './core.js';

const GRAD_TERMS = ['December 2026', 'May 2027', 'August 2027', 'December 2027', 'May 2028', 'Already graduated (2026)', 'Already graduated (2025 or earlier)'];

function majorOptions(selected, { allowNone = false } = {}) {
  const list = allowNone ? MINORS : MAJORS, sel = programId(selected);
  const colleges = [...new Set(list.map(m => m.college))].sort();
  return (allowNone ? '<option value="">— none —</option>' : '<option value="">Choose your major…</option>') + colleges.map(c =>
    `<optgroup label="${esc(c)}">${list.filter(m => m.college === c).map(m => `<option value="${m.id}" ${m.id === sel ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</optgroup>`).join('');
}

export function openOnboarding({ step = 0 } = {}) {
  const p = { cities: ['college-park', 'washington-dc', 'baltimore'], families: [], remoteOk: true, citizen: '', clearance: 'none', ...(state.profile || {}) };
  let s = step;
  const STEPS = 4;
  const render = () => {
    const major = findMajor(p.majorId);
    if (!p.families.length && major) p.families = major.roleFamilies.slice(0, 3);
    const body = [
      () => `<h3>What are you studying?</h3>
        <p class="muted small">We use this to suggest roles, skills employers want, and UMD clubs and resources.</p>
        <label class="field"><span>Major</span><select class="input" name="majorId" required>${majorOptions(p.majorId)}</select></label>
        <label class="field"><span>Minor or certificate <span class="muted">(optional)</span></span><select class="input" name="minorId">${majorOptions((p.minorIds || [])[0], { allowNone: true })}</select></label>
        <label class="field"><span>Graduation</span><select class="input" name="grad">${GRAD_TERMS.map(g => `<option ${g === p.grad ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        <label class="field"><span>Your first name <span class="muted">(optional)</span></span><input class="input" name="name" value="${esc(p.name || '')}" autocomplete="given-name" maxlength="40"></label>`,
      () => `<h3>Where do you want to work?</h3>
        <p class="muted small">Pick as many as you like.</p>
        <div class="chips" data-group="cities">${CITIES.map(c => `<button type="button" class="chip ${p.cities.includes(c.id) ? 'on' : ''}" data-val="${c.id}">${c.id === 'remote' ? icon('spark', 'sm') : ''}${esc(c.name)}</button>`).join('')}</div>
        <label class="check" style="margin-top:14px"><input type="checkbox" name="remoteOk" ${p.remoteOk ? 'checked' : ''}> Also show remote roles</label>`,
      () => `<h3>What kinds of roles interest you?</h3>
        <p class="muted small">${major ? `We pre-selected common paths for ${esc(major.name)} majors. ` : ''}Change anything.</p>
        <div class="chips" data-group="families">${Object.entries(ROLE_FAMILIES).map(([k, f]) => `<button type="button" class="chip ${p.families.includes(k) ? 'on' : ''}" data-val="${k}">${esc(f.label)}</button>`).join('')}</div>
        <label class="field" style="margin-top:16px"><span>Minimum salary <span class="muted">(optional)</span></span>
          <select class="input" name="minSalary">${[['', 'No minimum'], [45000, '$45k+'], [55000, '$55k+'], [65000, '$65k+'], [75000, '$75k+'], [90000, '$90k+'], [110000, '$110k+']].map(([v, l]) => `<option value="${v}" ${String(v) === String(p.minSalary || '') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="check"><input type="checkbox" name="wantInternships" ${p.wantInternships ? 'checked' : ''}> Also show internships</label>`,
      () => `<h3>Eligibility <span class="muted small">(optional)</span></h3>
        <p class="muted small">Many jobs near DC require U.S. citizenship or a security clearance, and some won’t sponsor visas. Your answers stay on this device and are only used to hide jobs you can’t take.</p>
        <label class="field"><span>Are you a U.S. citizen?</span><select class="input" name="citizen">${[['', 'Prefer not to say'], ['yes', 'Yes'], ['no', 'No']].map(([v, l]) => `<option value="${v}" ${p.citizen === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="check"><input type="checkbox" name="needsSponsorship" ${p.needsSponsorship ? 'checked' : ''}> I will need visa sponsorship (e.g., F-1 OPT → H-1B)</label>
        <label class="field" style="margin-top:10px"><span>Security clearance</span><select class="input" name="clearance">${[['none', 'None'], ['public-trust', 'Public Trust'], ['secret', 'Secret'], ['ts', 'Top Secret'], ['ts-sci', 'TS/SCI']].map(([v, l]) => `<option value="${v}" ${p.clearance === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`,
    ][s]();
    return `${modalHead(state.profile ? 'Your profile' : 'Welcome to TerpLaunch')}
      <form class="modal-body" novalidate>
        <div class="steps">${Array.from({ length: STEPS }, (_, i) => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>
        ${body}
        <div class="spread" style="margin-top:18px">
          ${s > 0 ? '<button type="button" class="btn" data-act="back">Back</button>' : '<span></span>'}
          <button type="submit" class="btn primary">${s < STEPS - 1 ? 'Next' : 'Show my matches'}</button>
        </div>
      </form>`;
  };
  const collect = (m) => {
    const f = m.querySelector('form');
    const get = n => f.elements[n];
    if (get('majorId')) { p.majorId = get('majorId').value || p.majorId; p.minorIds = get('minorId').value ? [get('minorId').value] : []; p.grad = get('grad').value; p.name = get('name').value.trim(); }
    if (get('remoteOk')) p.remoteOk = get('remoteOk').checked;
    if (get('minSalary')) { p.minSalary = get('minSalary').value ? parseInt(get('minSalary').value, 10) : null; p.wantInternships = get('wantInternships').checked; }
    if (get('citizen')) { p.citizen = get('citizen').value; p.needsSponsorship = get('needsSponsorship').checked; p.clearance = get('clearance').value; }
  };
  const mount = (m) => {
    m.innerHTML = render();
    m.querySelectorAll('[data-group] .chip').forEach(ch => ch.addEventListener('click', () => {
      const g = ch.closest('[data-group]').dataset.group;
      const v = ch.dataset.val;
      p[g] = p[g].includes(v) ? p[g].filter(x => x !== v) : [...p[g], v];
      ch.classList.toggle('on');
    }));
    m.querySelector('[data-act="back"]')?.addEventListener('click', () => { collect(m); s--; mount(m); });
    m.querySelector('[data-close]').addEventListener('click', closeModal);
    m.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      collect(m);
      if (s === 0 && !p.majorId) { toast('Choose your major to continue.'); return; }
      if (s < STEPS - 1) { s++; mount(m); return; }
      state.profile = p; save();
      window.dispatchEvent(new Event('profile-changed'));
      closeModal();
      toast('Profile saved — showing jobs ranked for you.');
      if (location.hash.startsWith('#/jobs')) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = '#/jobs';
    });
  };
  openModal('', { onMount: mount });
}

// ------------------------------------------------------------------ Resources
export async function renderResources(view) {
  const p = state.profile || {};
  const major = findMajor(p.majorId);
  const fams = p.families?.length ? p.families : major?.roleFamilies || [];
  const orgs = ORGS.map(o => ({ ...o, rel: o.families.filter(f => fams.includes(f)).length })).sort((a, b) => b.rel - a.rel || a.name.localeCompare(b.name));
  const links = platformLinks(p);
  view.innerHTML = `
    <h1>UMD resources & clubs</h1>
    <p class="muted">Offices, programs, and student organizations that help you build experience and land a job${major ? ` — sorted for <b>${esc(major.name)}</b>` : ''}.</p>
    <div class="tabs" role="tablist">
      <button class="on" data-tab="orgs">Clubs & programs</button><button data-tab="offices">Campus offices</button><button data-tab="platforms">Job platforms</button><button data-tab="skills">Build a skill</button>
    </div>
    <section data-panel="orgs">
      <div class="rec-grid">${orgs.map(o => `<div class="rec">
        <h4>${esc(o.name)}</h4><p class="small muted">${esc(o.blurb)}</p>
        <div class="chips">${o.skills.slice(0, 4).map(s => `<span class="skill">${esc(s)}</span>`).join('')}</div>
        ${o.rel ? `<div class="why">${icon('check', 'sm')} Fits your target roles</div>` : ''}
        <a class="btn sm" style="margin-top:10px" href="${esc(o.url)}" target="_blank" rel="noopener">${o.url.includes('terplink') ? 'Find on TerpLink' : 'Website'} ${icon('external', 'sm')}</a></div>`).join('')}</div>
      <p class="tiny muted" style="margin-top:12px">Club names and details change each year — confirm current status and officers on TerpLink. Missing your org? Add its calendar so its events show up (see the Events page).</p>
    </section>
    <section data-panel="offices" hidden>
      <div class="rec-grid">${RESOURCES.map(r => `<div class="rec"><span class="badge neutral">${esc(r.type)}</span><h4 style="margin-top:8px">${esc(r.name)}</h4><p class="small muted">${esc(r.blurb)}</p>
        <a class="btn sm" href="${esc(r.url)}" target="_blank" rel="noopener">Open ${icon('external', 'sm')}</a></div>`).join('')}</div>
    </section>
    <section data-panel="platforms" hidden>
      <p class="small muted">Some platforms (Handshake, LinkedIn, Indeed) don’t allow other sites to copy their listings directly. These buttons open each one already searched for ${major ? `<b>${esc(major.keywords[0])}</b>` : 'entry-level roles'} in your city. ${meta.value?.liveSearch ? 'Listings licensed through our aggregator partners are already included in TerpLaunch.' : ''}</p>
      <div class="platforms">${links.map(l => `<a class="platform" href="${esc(l.url)}" target="_blank" rel="noopener"><b>${esc(l.name)} ${icon('external', 'sm')}</b><span>${esc(l.note)}</span></a>`).join('')}</div>
    </section>
    <section data-panel="skills" hidden>
      ${Object.entries(SKILL_BUILDERS).map(([cat, ideas]) => `<div class="card flat" style="margin-bottom:10px"><h3>${esc(SKILL_CATEGORIES[cat] || cat)}</h3><ul class="list">${ideas.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}
    </section>`;
  view.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
    view.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
    view.querySelectorAll('[data-panel]').forEach(pn => { pn.hidden = pn.dataset.panel !== b.dataset.tab; });
  }));
}

// ------------------------------------------------------------------ Tracker
export async function renderTracker(view) {
  const items = Object.values(state.tracker);
  // Refresh status of tracked jobs (closed early? deadline?)
  const statuses = {};
  await Promise.all(items.slice(0, 60).map(async t => {
    try { const d = await api(`/jobs/${encodeURIComponent(t.id)}`); statuses[t.id] = d.job.status; } catch (e) { if (e.status === 404) statuses[t.id] = 'missing'; }
  }));
  let reminders = [];
  if (state.contactToken) { try { reminders = (await api('/reminders')).items; } catch { /* token expired */ } }
  view.innerHTML = `
    <div class="spread"><div><h1>My applications</h1><p class="muted">Saved and applied jobs on this device. We re-check each one so you know if it closes.</p></div>
      <a class="btn" href="#/jobs">${icon('search')} Find more jobs</a></div>
    ${items.length ? `<div class="board">${STAGES.map(([k, label]) => {
      const col = items.filter(i => i.stage === k).sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9'));
      return `<div class="col"><h4>${label}<span class="muted">${col.length}</span></h4>${col.map(t => `
        <div class="tcard">
          <a href="#/job/${encodeURIComponent(t.id)}">${esc(t.title)}</a>
          <div class="muted tiny">${esc(t.company)} · ${esc(t.location || '')}</div>
          ${t.deadline ? `<div class="tiny" style="margin-top:4px">${icon('clock', 'sm')} Due ${fmtDate(t.deadline)}</div>` : ''}
          ${statuses[t.id] && statuses[t.id] !== 'active' ? `<div class="badge flagged" style="margin-top:6px">No longer open</div>` : ''}
          <select class="input" data-stage="${esc(t.id)}" aria-label="Move to stage">${STAGES.map(([sk, sl]) => `<option value="${sk}" ${sk === t.stage ? 'selected' : ''}>${sl}</option>`).join('')}<option value="__remove">Remove</option></select>
        </div>`).join('') || '<p class="tiny muted" style="margin:4px">Nothing here yet</p>'}</div>`;
    }).join('')}</div>` : `<div class="empty card">${icon('bookmark')}<p>No saved jobs yet. Tap <b>Save</b> on any job to track it here.</p><a class="btn primary" href="#/jobs">Browse jobs</a></div>`}
    <h2 class="section-title">${icon('bell')} My reminders</h2>
    ${state.contactToken ? (reminders.length ? `<div class="card flat">${reminders.map(r => `<div class="source-row"><span class="status-dot ${r.status === 'sent' ? 'unknown' : 'active'}"></span><div style="flex:1"><b>${esc(r.item_title)}</b><div class="tiny muted">${r.status === 'sent' ? 'Sent' : 'Scheduled'} ${fmtDate(r.send_at, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} via ${esc(state.contactChannel === 'sms' ? 'text' : 'email')}</div></div>${r.status === 'scheduled' ? `<button class="btn sm" data-cancel="${r.id}">Cancel</button>` : ''}</div>`).join('')}</div>` : '<p class="muted">No reminders scheduled. Use “Remind me” on any event or job deadline.</p>')
      : '<p class="muted">Reminders by text or email are set up the first time you tap “Remind me” on an event or job.</p>'}`;
  view.querySelectorAll('[data-stage]').forEach(sel => sel.addEventListener('change', () => {
    const id = sel.dataset.stage;
    if (sel.value === '__remove') delete state.tracker[id]; else { state.tracker[id].stage = sel.value; state.tracker[id].updatedAt = new Date().toISOString(); }
    save(); renderTracker(view);
  }));
  view.querySelectorAll('[data-cancel]').forEach(b => b.addEventListener('click', async () => {
    try { await api(`/reminders/${b.dataset.cancel}`, { method: 'DELETE' }); toast('Reminder cancelled.'); renderTracker(view); } catch (e) { toast(e.message, { bad: true }); }
  }));
}
