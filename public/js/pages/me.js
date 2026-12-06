// "Me": edit the shared profile. Saves as you go; export, import, or erase everything.
import { currentProfile, updateProfile, saveProfile, exportProfile, parseImport, eraseAll, STAGES } from '../state/profile.js';
import { HS_GRADES, CLEARANCE, gradTerms } from '/shared/profile.js';
import { CITIES } from '/shared/umd.js';
import { ROLE_FAMILIES } from '/shared/roles.js';
import { majorSelect, minorSelect, plainSelect, chips, readChips, bindChips } from '../ui/fields.js';
import { openModal, closeModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';
import { signedInUser, signOut, deleteAccount } from '../state/account.js';
import { openSignIn, openSignOut } from '../ui/signin.js';
import { escapeHtml as esc } from '/shared/text.js';
import { hsRouteMajor } from '../state/routes.js';
import { majorName } from '/shared/profile.js';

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
            <p class="hint muted" style="margin:.6rem 0 1rem;font-size:.85rem">Majors you’re curious about come from the “About you” game.</p>
          </div>
          <label class="field"><span class="label">Major</span>${majorSelect({ name: 'major', selected: (s.majorIds || [])[0] || '', placeholder: 'Undecided / not listed' })}</label>
          <label class="field"><span class="label">Second major (optional)</span>${majorSelect({ name: 'major2', selected: (s.majorIds || [])[1] || '', placeholder: 'None' })}</label>
          <label class="field"><span class="label">Minor or certificate (optional)</span>${minorSelect({ name: 'minor', selected: (s.minorIds || [])[0] || '' })}</label>
          <label class="field"><span class="label">Graduation</span>${plainSelect({ name: 'gradTerm', options: gradTerms(), selected: s.gradTerm || '', placeholder: 'Choose…' })}</label>
          <label class="field"><span class="label">GPA (optional)</span><input class="blank" name="gpa" inputmode="decimal" maxlength="4" placeholder="3.4" value="${s.gpa ?? ''}" aria-describedby="me-gpa-help"><small class="muted" id="me-gpa-help">Some internships ask for a minimum GPA. Stays in this browser unless you sign in.</small></label>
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

    <section class="card" style="--r:-.5deg" data-account-card></section>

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

  const card = main.querySelector('[data-account-card]');
  const paintAccount = () => {
    if (!card.isConnected) { document.removeEventListener('tl:account', paintAccount); return; }
    const u = signedInUser();
    card.innerHTML = u ? `
      <div class="head"><span class="label">Account</span><span class="t-note" style="font-size:1.2rem">synced</span></div>
      <div class="body stack">
        <p>Signed in as <b>${esc(u.email)}</b> ${u.method === 'google' ? 'with Google' : 'with an email code'}.</p>
        <p class="muted" style="font-size:.9rem">Your profile and Appearance settings save to your account and follow you to any device where you sign in.</p>
        <div class="row"><button type="button" class="btn small" data-signout>Sign out</button><button type="button" class="btn small line" data-delete>Delete my account</button></div>
      </div>` : `
      <div class="head"><span class="label">Account (optional)</span></div>
      <div class="body stack">
        <p>You’re not signed in, so your profile is saved in this browser only.</p>
        <p class="muted" style="font-size:.9rem">Sign in with Google or an email code to keep it on every device you use.</p>
        <div class="row"><button type="button" class="btn small" data-signin>Sign in</button></div>
      </div>`;
  };
  paintAccount();
  document.addEventListener('tl:account', paintAccount);
  card.addEventListener('click', e => {
    if (e.target.closest('[data-signin]')) openSignIn({ onSignedIn: () => renderMe(main, { navigate }) });
    if (e.target.closest('[data-signout]')) openSignOut({ navigate });
    if (e.target.closest('[data-delete]')) {
      openModal(`<div class="head"><span class="label">Delete your account?</span></div>
        <div class="body stack">
          <p>This deletes your TerpLaunch account and the copy of your profile and settings saved with it. It can’t be undone.</p>
          <p class="muted" style="font-size:.9rem">Your profile stays in this browser. Use “Erase everything” below to remove it here too.</p>
          <div class="row"><button type="button" class="btn" data-confirm>Delete my account</button><button type="button" class="btn line" data-close>Keep it</button></div>
          <p class="form-error" role="alert" hidden></p>
        </div>`, {
        label: 'Delete your account',
        onMount: box => box.querySelector('[data-confirm]').addEventListener('click', async () => {
          try { await deleteAccount(); closeModal(); toast('Your account was deleted', { ms: 2600 }); }
          catch (ex) { const err = box.querySelector('.form-error'); err.textContent = ex.message; err.hidden = false; }
        }),
      });
    }
  });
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
      school: { hsGrade: readChips(form, 'hsGrade')[0] || '', majorIds: majors, minorIds: f.minor.value ? [f.minor.value] : [], gradTerm: f.gradTerm.value, gpa: f.gpa.value.trim() || null },
      goals: { families: readChips(form, 'families'), cities: readChips(form, 'cities'), remoteOk: f.remoteOk.checked, wantInternships: f.wantInternships.checked, minSalary: f.minSalary.value ? +f.minSalary.value : null },
      eligibility: { citizen: readChips(form, 'citizen')[0] || '', needsSponsorship: f.needsSponsorship.checked, clearance: f.clearance.value },
    });
    toast('Saved');
  };
  // Moving on from high school: the major you were heading toward carries over, if none is set.
  const carryMajor = () => {
    const stage = readChips(form, 'stage')[0] || '';
    const sel = form.elements.major;
    if (!['umd', 'grad'].includes(stage) || sel.value) return '';
    const id = hsRouteMajor();
    if (!id || ![...sel.options].some(o => o.value === id)) return '';
    sel.value = id;
    sel._ddSync?.();
    return id;
  };
  bindChips(form, name => {
    const carried = name === 'stage' ? carryMajor() : '';
    if (name === 'stage') syncStageBlocks();
    save();
    if (carried) toast(`Saved. Your major is set to ${majorName(carried)}, from what you explored before. Change it below if that’s not right.`, { ms: 4200 });
  });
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
    const signedIn = !!signedInUser();
    openModal(`<div class="head"><span class="label">Erase everything?</span></div>
      <div class="body stack">
        <p>This removes your profile, appearance settings, saved jobs, and resume results from this browser. It can’t be undone.</p>
        ${signedIn ? '<p>You’ll also be signed out here. Your account keeps its copy; delete your account above to remove that too.</p>' : ''}
        <p class="muted" style="font-size:.9rem">Tip: download your profile first if you might want it back.</p>
        <div class="row"><button type="button" class="btn" data-confirm>Erase everything</button><button type="button" class="btn line" data-close>Keep my data</button></div>
      </div>`, {
      label: 'Erase everything',
      onMount: box => box.querySelector('[data-confirm]').addEventListener('click', async () => {
        if (signedIn) await signOut({ forget: true }); else eraseAll();
        closeModal(); window.TLAppearance?.reset(); navigate('/start');
      }),
    });
  });
}
