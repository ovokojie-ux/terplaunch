// "Me": edit the shared profile. Saves as you go; export, import, or erase everything.
import { currentProfile, updateProfile, saveProfile, exportProfile, parseImport, eraseAll, STAGES } from '../state/profile.js';
import { HS_GRADES, CLEARANCE, gradTerms } from '/shared/profile.js';
import { CITIES } from '/shared/umd.js';
import { ROLE_FAMILIES } from '/shared/roles.js';
import { majorSelect, plainSelect, chips, readChips, bindChips } from '../ui/fields.js';
import { openModal, closeModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';

const SALARIES = [['', 'No minimum'], [45000, '$45k+'], [55000, '$55k+'], [65000, '$65k+'], [75000, '$75k+'], [90000, '$90k+'], [110000, '$110k+']];

export function renderMe(main, { navigate }) {
  const p = currentProfile() || {};
  const s = p.school || {}, g = p.goals || {}, e = p.eligibility || {};
  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">Me</h1><span class="label">Saved as you go</span></div>
    <p class="page-lede">One profile for every part of TerpLaunch, including the jobs board and resume check. It stays in this browser unless you sign in.</p>
    <div class="me-grid"><form class="me-form" novalidate>
      <section class="card" style="--r:-.4deg">
        <div class="head"><span class="label">About you</span></div>
        <div class="body">
          <label class="field"><span class="label">First name (optional)</span><input class="blank" name="name" maxlength="40" autocomplete="given-name" value="${(p.name || '').replace(/"/g, '&quot;')}"></label>
          <span class="label" style="display:block;margin-bottom:.4rem">Where are you right now?</span>
          ${chips({ name: 'stage', label: 'Where are you right now', options: Object.entries(STAGES).map(([k, v]) => [k, v.label]), selected: p.stage || '', multi: false })}
        </div>
      </section>

      <section class="card" style="--r:.5deg">
        <div class="head"><span class="label">School</span></div>
        <div class="body">
          <div data-show="hs">
            <span class="label" style="display:block;margin-bottom:.4rem">Grade</span>
            ${chips({ name: 'hsGrade', label: 'Grade', options: HS_GRADES, selected: s.hsGrade || '', multi: false })}
            <p class="hint muted" style="margin:.6rem 0 1rem;font-size:.85rem">Majors you’re curious about come from the “About you” game in Find it (Round 1).</p>
          </div>
          <label class="field"><span class="label">Major</span>${majorSelect({ name: 'major', selected: (s.majorIds || [])[0] || '', placeholder: 'Undecided / not listed' })}</label>
          <label class="field"><span class="label">Second major (optional)</span>${majorSelect({ name: 'major2', selected: (s.majorIds || [])[1] || '', placeholder: 'None' })}</label>
          <label class="field"><span class="label">Minor (optional)</span>${majorSelect({ name: 'minor', selected: (s.minorIds || [])[0] || '', placeholder: 'None' })}</label>
          <label class="field"><span class="label">Graduation</span>${plainSelect({ name: 'gradTerm', options: gradTerms(), selected: s.gradTerm || '', placeholder: 'Choose…' })}</label>
        </div>
      </section>

      <section class="card me-wide" style="--r:-.3deg">
        <div class="head"><span class="label">Goals</span></div>
        <div class="body">
          <span class="label" style="display:block;margin-bottom:.4rem">Kinds of work you’re interested in</span>
          ${chips({ name: 'families', label: 'Interests', options: Object.entries(ROLE_FAMILIES).map(([k, v]) => [k, v.label]), selected: g.families || [], fold: 8 })}
          <span class="label" style="display:block;margin:1.1rem 0 .4rem">Where you’d like to work</span>
          ${chips({ name: 'cities', label: 'Cities', options: CITIES.map(c => [c.id, c.name]), selected: g.cities || [], fold: 10 })}
          <label class="check" style="margin-top:.8rem"><input type="checkbox" name="remoteOk" ${g.remoteOk !== false ? 'checked' : ''}><span class="box"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 L11 24 L27 2" stroke-width="4" fill="none" stroke-linecap="round"/></svg></span><span>Also show remote work</span></label>
          <label class="check"><input type="checkbox" name="wantInternships" ${g.wantInternships ? 'checked' : ''}><span class="box"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 L11 24 L27 2" stroke-width="4" fill="none" stroke-linecap="round"/></svg></span><span>Include internships</span></label>
          <label class="field" style="margin-top:.8rem"><span class="label">Minimum salary (optional)</span>${plainSelect({ name: 'minSalary', options: SALARIES, selected: g.minSalary ?? '' })}</label>
        </div>
      </section>

      <section class="card" style="--r:.4deg">
        <div class="head"><span class="label">Eligibility (optional)</span></div>
        <div class="body">
          <p class="muted" style="font-size:.9rem;margin-bottom:.9rem">Many jobs near DC require U.S. citizenship or a security clearance, and some won’t sponsor visas. These answers only hide jobs you can’t take.</p>
          <span class="label" style="display:block;margin-bottom:.4rem">U.S. citizen?</span>
          ${chips({ name: 'citizen', label: 'U.S. citizen', options: [['', 'Prefer not to say'], ['yes', 'Yes'], ['no', 'No']], selected: e.citizen || '', multi: false })}
          <label class="check" style="margin-top:.8rem"><input type="checkbox" name="needsSponsorship" ${e.needsSponsorship ? 'checked' : ''}><span class="box"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 L11 24 L27 2" stroke-width="4" fill="none" stroke-linecap="round"/></svg></span><span>I’ll need visa sponsorship (for example F-1 OPT → H-1B)</span></label>
          <label class="field" style="margin-top:.8rem"><span class="label">Security clearance</span>${plainSelect({ name: 'clearance', options: CLEARANCE, selected: e.clearance || 'none' })}</label>
        </div>
      </section>
    </form>

    <section class="sticky alt me-data" style="--r:-.8deg">
      <div class="tape left"></div>
      <h2 class="t-head2" style="margin-bottom:.4rem">Your data</h2>
      <p class="t-sticky">Download your profile to keep a copy or move it to another browser, then load it back there.</p>
      <div class="row" style="margin-top:.9rem">
        <button type="button" class="btn small" data-export>Download my profile</button>
        <label class="btn small line" style="cursor:pointer">Load a profile file<input type="file" accept="application/json,.json" data-import class="sr-only"></label>
        <button type="button" class="btn small line" data-erase>Erase everything</button>
      </div>
    </section></div>`;

  const form = main.querySelector('form');
  const syncStageBlocks = () => {
    const stage = readChips(form, 'stage')[0] || '';
    form.querySelectorAll('[data-show="hs"]').forEach(el => { el.hidden = stage !== 'hs'; });
  };
  syncStageBlocks();

  const save = () => {
    const f = form.elements;
    const majors = [f.major.value, f.major2.value].filter(Boolean);
    updateProfile({
      name: f.name.value,
      stage: readChips(form, 'stage')[0] || '',
      school: { hsGrade: readChips(form, 'hsGrade')[0] || '', majorIds: majors, minorIds: f.minor.value ? [f.minor.value] : [], gradTerm: f.gradTerm.value },
      goals: { families: readChips(form, 'families'), cities: readChips(form, 'cities'), remoteOk: f.remoteOk.checked, wantInternships: f.wantInternships.checked, minSalary: f.minSalary.value ? +f.minSalary.value : null },
      eligibility: { citizen: readChips(form, 'citizen')[0] || '', needsSponsorship: f.needsSponsorship.checked, clearance: f.clearance.value },
    });
    toast('Saved');
  };
  bindChips(form, name => { if (name === 'stage') syncStageBlocks(); save(); });
  form.addEventListener('change', e => { if (!e.target.closest('[data-chips]')) save(); });
  let typing;
  form.elements.name.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(save, 600); });

  main.querySelector('[data-export]').addEventListener('click', () => {
    const blob = new Blob([exportProfile()], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'terplaunch-profile.json' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Profile downloaded');
  });
  main.querySelector('[data-import]').addEventListener('change', async ev => {
    const file = ev.target.files[0];
    if (!file) return;
    try {
      const imported = parseImport(await file.text());
      saveProfile(imported);
      toast('Profile loaded');
      renderMe(main, { navigate });
    } catch (err) { toast(err.message, { ms: 3200 }); }
    ev.target.value = '';
  });
  main.querySelector('[data-erase]').addEventListener('click', () => {
    openModal(`<div class="head"><span class="label">Erase everything?</span></div>
      <div class="body stack">
        <p>This removes your profile, appearance settings, saved jobs, and resume results from this browser. It can’t be undone.</p>
        <p class="muted" style="font-size:.9rem">Tip: download your profile first if you might want it back.</p>
        <div class="row"><button type="button" class="btn" data-confirm>Erase everything</button><button type="button" class="btn line" data-close>Keep my data</button></div>
      </div>`, {
      label: 'Erase everything',
      onMount: box => box.querySelector('[data-confirm]').addEventListener('click', () => {
        eraseAll(); closeModal(); window.TLAppearance?.reset(); navigate('/start');
      }),
    });
  });
}
