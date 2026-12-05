// Launch → Application tracker (/launch/tracker). One main thing: the board of saved jobs, by stage.
// Your text and email reminders sit in a side panel.
import { store, saveStore, api, STAGES } from '../state/launch.js';
import { esc, fmtDate } from '../ui/launch.js';
import { sheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';

export async function renderTracker(main) {
  main.innerHTML = `<div class="lj-page">
    <div class="page-head"><h1 class="t-head" tabindex="-1">Application tracker</h1><span class="label">Saved in this browser</span></div>
    <p class="page-lede">The jobs you saved, from saved to offer. We re-check each one, so you’ll know if it closes.</p>
    <div class="row lj-bar"><a class="btn line" href="/launch/jobs" data-link>Find more jobs</a><button type="button" class="btn line" data-reminders>My reminders</button></div>
    <div data-board><p class="muted">Loading…</p></div>
  </div>`;
  const root = main.querySelector('.lj-page');
  const remSheet = sheet({ title: 'My reminders', kicker: 'Texts and emails you asked for' });

  const items = Object.values(store.tracker);
  const statuses = {};
  await Promise.all(items.slice(0, 60).map(async t => {
    try { statuses[t.id] = (await api(`/jobs/${encodeURIComponent(t.id)}`)).job.status; } catch (e) { if (e.status === 404) statuses[t.id] = 'missing'; }
  }));
  if (!root.isConnected) return;

  const draw = () => {
    const all = Object.values(store.tracker);
    root.querySelector('[data-board]').innerHTML = all.length ? `<div class="tr-board">${STAGES.map(([k, label]) => {
      const col = all.filter(i => i.stage === k).sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9'));
      return `<section class="tr-col tr-${k}" aria-label="${esc(label)}"><h2 class="label">${esc(label)} <span>${col.length}</span></h2>${col.map(t => `
        <article class="card tr-card">
          <a href="/launch/jobs/${encodeURIComponent(t.id)}" data-link><b>${esc(t.title)}</b></a>
          <span class="muted">${esc(t.company)}${t.location ? ' · ' + esc(t.location) : ''}</span>
          ${t.deadline ? `<span class="due">Due ${fmtDate(t.deadline)}</span>` : ''}
          ${statuses[t.id] && statuses[t.id] !== 'active' ? '<span class="lj-tag trust-flagged">No longer open</span>' : ''}
          <label class="field"><span class="sr-only">Move ${esc(t.title)} to</span><select class="blank" data-stage="${esc(t.id)}">${STAGES.map(([sk, sl]) => `<option value="${sk}" ${sk === t.stage ? 'selected' : ''}>${esc(sl)}</option>`).join('')}<option value="__remove">Remove</option></select></label>
        </article>`).join('') || '<p class="muted tr-empty">Nothing here yet</p>'}</section>`;
    }).join('')}</div>` : `<div class="card empty"><p>No saved jobs yet. Press <b>Save</b> on any job to track it here.</p><p style="margin-top:1rem"><a class="btn" href="/launch/jobs" data-link>Browse jobs</a></p></div>`;
  };
  draw();
  root.querySelector('[data-board]').addEventListener('change', e => {
    const sel = e.target.closest('[data-stage]');
    if (!sel) return;
    const id = sel.dataset.stage;
    if (sel.value === '__remove') { delete store.tracker[id]; toast('Removed'); }
    else { store.tracker[id].stage = sel.value; store.tracker[id].updatedAt = new Date().toISOString(); }
    saveStore(); draw();
  });

  const drawReminders = async () => {
    if (!store.contactToken) { remSheet.body.innerHTML = '<p class="muted">You set up text or email reminders the first time you press “Remind me” on an event or a job deadline.</p>'; return; }
    remSheet.body.innerHTML = '<p class="muted">Loading…</p>';
    let list = [];
    try { list = (await api('/reminders')).items; } catch { /* the verification expired */ }
    remSheet.body.innerHTML = list.length ? `<ul class="lj-links">${list.map(r => `<li><b>${esc(r.item_title)}</b><small>${r.status === 'sent' ? 'Sent' : 'Scheduled for'} ${fmtDate(r.send_at, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} by ${store.contactChannel === 'sms' ? 'text' : 'email'}</small>${r.status === 'scheduled' ? `<button type="button" class="btn small line" data-cancel="${r.id}">Cancel</button>` : ''}</li>`).join('')}</ul>`
      : '<p class="muted">No reminders scheduled. Press “Remind me” on any event or job deadline.</p>';
  };
  remSheet.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-cancel]');
    if (!b) return;
    try { await api(`/reminders/${b.dataset.cancel}`, { method: 'DELETE' }); toast('Reminder cancelled'); drawReminders(); } catch (err) { toast(err.message, { ms: 3200 }); }
  });
  root.querySelector('[data-reminders]').addEventListener('click', e => { drawReminders(); remSheet.toggle(e.currentTarget); });
}
