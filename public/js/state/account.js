// Optional account: who's signed in, and syncing the profile + Appearance settings across devices.
// Signed out, nothing here talks to the server except one quick "am I signed in?" check.
import { currentProfile, saveProfile, eraseAll } from './profile.js';

let account = { user: null, data: null };
let applying = false; // true while we apply data from the account (so it isn't sent straight back)
let pending = {};
let timer = null;

async function call(path, { method = 'GET', body, keepalive = false } = {}) {
  const res = await fetch('/api' + path, {
    method, keepalive, credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { status: res.status });
  return data;
}

export const signedInUser = () => account.user;
const emit = () => document.dispatchEvent(new CustomEvent('tl:account', { detail: account.user }));

const read = k => { try { return localStorage.getItem(k); } catch { return null; } };

/**
 * Line up this browser with the account. Right after signing in, the account's copy wins (so a new
 * device doesn't overwrite a full profile with a blank one). On later visits, the newest copy wins.
 * Returns true if anything on this page changed.
 */
async function reconcile(data, { atSignIn = false } = {}) {
  let changed = false;
  const push = {};

  const local = currentProfile();
  const remote = data?.profile;
  const remoteNewer = remote && (atSignIn || !local || (remote.updatedAt || '') > (local.updatedAt || ''));
  if (remoteNewer) {
    // Keep a name typed on this device if the account doesn't have one yet.
    applying = true; saveProfile({ ...remote, name: remote.name || local?.name || '' }, { keepTime: true }); applying = false;
    changed = true;
  } else if (local && (!remote || (local.updatedAt || '') > (remote.updatedAt || ''))) push.profile = local;

  const localAt = read('tl.appearanceAt');
  const remoteAt = data?.appearanceUpdatedAt;
  if (data?.appearance && (atSignIn || !localAt || (remoteAt || '') > localAt)) {
    applying = true; window.TLAppearance?.load(data.appearance, remoteAt); applying = false;
  } else if (localAt && (!remoteAt || localAt > remoteAt)) {
    push.appearance = window.TLAppearance?.get();
    push.appearanceUpdatedAt = localAt;
  }

  if (Object.keys(push).length) await call('/account/data', { method: 'PUT', body: push }).catch(() => {});
  return changed;
}

/** Check who's signed in (once per page load). */
export async function loadAccount({ atSignIn = false } = {}) {
  let changed = false;
  try {
    account = await call('/account');
    if (account.user) changed = await reconcile(account.data, { atSignIn });
  } catch { account = { user: null, data: null }; }
  emit();
  return { user: account.user, changed };
}

// ---- sign in / out
export const signInOptions = () => call('/auth/options');
export const sendEmailCode = email => call('/auth/email/start', { method: 'POST', body: { email } });

export async function verifyEmailCode(email, code) {
  account = await call('/auth/email/verify', { method: 'POST', body: { email, code } });
  const changed = await reconcile(account.data, { atSignIn: true });
  emit();
  return { user: account.user, changed };
}

export async function signOut({ forget = false } = {}) {
  await flush();
  await call('/auth/logout', { method: 'POST' }).catch(() => {});
  account = { user: null, data: null };
  if (forget) eraseAll();
  emit();
}

export async function deleteAccount() {
  await call('/account', { method: 'DELETE' });
  account = { user: null, data: null };
  emit();
}

// ---- keep the account up to date while signed in
function queue(part) {
  if (applying || !account.user) return;
  Object.assign(pending, part);
  clearTimeout(timer);
  timer = setTimeout(flush, 700);
}
async function flush({ keepalive = false } = {}) {
  clearTimeout(timer);
  if (!account.user || !Object.keys(pending).length) return;
  const body = pending; pending = {};
  try { await call('/account/data', { method: 'PUT', body, keepalive }); }
  catch { /* offline or signed out elsewhere: the next visit lines things up again */ }
}
document.addEventListener('tl:profile', e => { if (e.detail) queue({ profile: e.detail }); });
document.addEventListener('tl:appearance', () => queue({ appearance: window.TLAppearance?.get(), appearanceUpdatedAt: read('tl.appearanceAt') || new Date().toISOString() }));
window.addEventListener('pagehide', () => { flush({ keepalive: true }); });
