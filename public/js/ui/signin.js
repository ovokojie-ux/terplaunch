// Sign-in, account, and sign-out dialogs.
import { openModal, closeModal } from './modal.js';
import { toast } from './toast.js';
import { signInOptions, sendEmailCode, verifyEmailCode, signOut, signedInUser } from '../state/account.js';
import { escapeHtml as esc } from '/shared/text.js';

const G_LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

const head = title => `<div class="head"><span class="label">${title}</span><button type="button" class="btn small line" data-close>Close</button></div>`;

/** onSignedIn({ user, changed }) runs after a successful email sign-in (Google returns through a page load). */
export async function openSignIn({ onSignedIn } = {}) {
  const box = openModal(`${head('Sign in')}<div class="body stack" data-signin><p class="muted">Loading…</p></div>`, { label: 'Sign in' });
  let opts;
  try { opts = await signInOptions(); } catch { opts = { google: false, email: false, offline: true }; }
  const body = box.querySelector('[data-signin]');
  if (!body) return; // closed while loading

  const intro = `<p>Signing in is optional. It keeps your profile and Appearance settings on every device you use, and carries a high school plan into college.</p>`;
  if (!opts.google && !opts.email) {
    body.innerHTML = `${intro}<p class="t-sticky sign-off">${opts.offline ? 'Can’t reach TerpLaunch right now. Check your connection and try again.' : 'Sign-in isn’t set up on this server yet. Everything still works without an account.'}</p>`;
    return;
  }
  const ret = encodeURIComponent(location.pathname);
  body.innerHTML = `${intro}
    ${opts.google ? `<a class="google-btn" href="/api/auth/google/start?return=${ret}">${G_LOGO}<span>Continue with Google</span></a>` : ''}
    ${opts.google && opts.email ? '<p class="or-line"><span>or</span></p>' : ''}
    ${opts.email ? `<div data-email-step></div>` : ''}`;
  if (opts.email) emailStep(body.querySelector('[data-email-step]'), opts, onSignedIn);
}

function emailStep(el, opts, onSignedIn, preset = '') {
  el.innerHTML = `<form novalidate>
      <label class="field"><span class="label">Email</span><input class="blank" type="email" name="email" autocomplete="email" inputmode="email" maxlength="254" placeholder="you@terpmail.umd.edu" value="${esc(preset)}" required></label>
      <div class="row"><button class="btn" type="submit">Email me a code</button></div>
      <p class="form-error" role="alert" hidden></p>
    </form>`;
  const form = el.querySelector('form');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = form.elements.email.value.trim();
    const err = form.querySelector('.form-error');
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) { showError(err, 'Enter a valid email address.'); form.elements.email.focus(); return; }
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const r = await sendEmailCode(email);
      codeStep(el, opts, onSignedIn, email, r);
    } catch (ex) {
      showError(err, ex.message);
      btn.disabled = false; btn.textContent = 'Email me a code';
    }
  });
}

function codeStep(el, opts, onSignedIn, email, sent) {
  const where = sent.via === 'console'
    ? `<p class="t-sticky sign-off">Email isn’t set up on this computer yet, so the code was printed in the window where TerpLaunch is running.</p>`
    : `<p>We sent a 6-digit code to <b>${esc(sent.masked)}</b>. It expires in 10 minutes. Check your spam folder if you don’t see it.</p>`;
  el.innerHTML = `<form novalidate>
      ${where}
      <label class="field"><span class="label">6-digit code</span><input class="blank code-input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required></label>
      <div class="row"><button class="btn" type="submit">Sign in</button><button type="button" class="linkish" data-resend>Send a new code</button><button type="button" class="linkish" data-change>Use a different email</button></div>
      <p class="form-error" role="alert" hidden></p>
    </form>`;
  const form = el.querySelector('form');
  const input = form.elements.code;
  const err = form.querySelector('.form-error');
  input.focus();
  let busy = false;
  const submit = async () => {
    const code = input.value.replace(/\D/g, '');
    if (code.length !== 6) { showError(err, 'Enter the 6 digits from the email.'); return; }
    if (busy) return;
    busy = true;
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Signing in…';
    try {
      const result = await verifyEmailCode(email, code);
      closeModal();
      toast(`Signed in as ${result.user.email}`, { ms: 2600 });
      onSignedIn?.(result);
    } catch (ex) {
      showError(err, ex.message);
      btn.disabled = false; btn.textContent = 'Sign in';
      input.select();
    }
    busy = false;
  };
  form.addEventListener('submit', e => { e.preventDefault(); submit(); });
  input.addEventListener('input', () => { if (input.value.replace(/\D/g, '').length === 6) submit(); });
  form.querySelector('[data-change]').addEventListener('click', () => emailStep(el, opts, onSignedIn, email));
  form.querySelector('[data-resend]').addEventListener('click', async ev => {
    ev.target.disabled = true;
    try { await sendEmailCode(email); toast('New code sent'); input.value = ''; err.hidden = true; input.focus(); }
    catch (ex) { showError(err, ex.message); }
    setTimeout(() => { ev.target.disabled = false; }, 30_000);
  });
}

function showError(el, message) { el.textContent = message; el.hidden = false; }

/** Signed-in dialog from the header button. */
export function openAccount({ navigate }) {
  const u = signedInUser();
  if (!u) return openSignIn();
  const how = u.method === 'google' ? 'with Google' : 'with an email code';
  openModal(`${head('Account')}
    <div class="body stack">
      <p>Signed in as <b>${esc(u.email)}</b> ${how}.</p>
      <p class="muted">Your profile and Appearance settings are saved to your account and follow you to any device where you sign in.</p>
      <div class="row"><button type="button" class="btn" data-signout>Sign out</button><a href="/me" data-link data-close>Account settings</a></div>
    </div>`, {
    label: 'Account',
    onMount: box => box.querySelector('[data-signout]').addEventListener('click', () => openSignOut({ navigate })),
  });
}

export function openSignOut({ navigate }) {
  openModal(`${head('Sign out')}
    <div class="body stack">
      <p>Your account keeps its copy of your profile and settings.</p>
      <label class="check"><input type="checkbox" name="forget"><span class="box"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 L11 24 L27 2" stroke-width="4" fill="none" stroke-linecap="round"/></svg></span><span>Also remove my profile from this browser. Choose this on a shared or school computer.</span></label>
      <div class="row"><button type="button" class="btn" data-confirm>Sign out</button><button type="button" class="btn line" data-close>Cancel</button></div>
    </div>`, {
    label: 'Sign out',
    onMount: box => box.querySelector('[data-confirm]').addEventListener('click', async () => {
      const forget = box.querySelector('input[name=forget]').checked;
      await signOut({ forget });
      closeModal();
      if (forget) { window.TLAppearance?.reset(); navigate('/start'); }
      toast(forget ? 'Signed out and removed from this browser' : 'Signed out', { ms: 2400 });
    }),
  });
}
