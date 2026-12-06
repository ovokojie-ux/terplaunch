// Me → Reminders (S4). One main thing: your dated milestones in one list, each with "Email me": deadlines
// of jobs you saved, UMD career fairs that fit you, the registrar's dates, your transfer deadlines, your
// 90-day plan, and dates of your own. Beside it: the emails you have scheduled, with Cancel.
import { escapeHtml as esc } from '/shared/text.js';
import { CAREER_FAIRS, fairFits } from '/shared/data/careerFairs.js';
import { transferDates } from '/shared/transfer.js';
import { jobSearchDate, planWeeks, planEnd, addDays, localDay } from '/shared/searchPlan.js';
import { googleDayUrl } from '/shared/share.js';
import { MAJOR_BY_ID } from '/shared/umd.js';
import { currentProfile } from '../state/profile.js';
import { store, saveStore, api, getMeta } from '../state/launch.js';
import { openReminder } from '../ui/launch.js';
import { searchPlan } from './searchplan.js';

const OWN = 'tl.myDates';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const day = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
const month = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' });
const OFF = { 0: 'that morning', 30: '30 minutes before', 60: '1 hour before', 180: '3 hours before', 1440: '1 day before', 4320: '3 days before', 10080: '1 week before', 20160: '2 weeks before' };
const KIND = { job: 'Deadline', fair: 'Career fair', term: 'UMD date', milestone: 'Your date' };
// Registrar dates worth an email: classes, exams, breaks, registration and graduation steps.
const remindable = d => jobSearchDate(d) || /registration/i.test(d.name);

export function renderReminders(main) {
  const today = localDay(new Date().toISOString());
  const p = currentProfile() || {};
  const majorName = MAJOR_BY_ID[p.school?.majorIds?.[0]]?.name || '';
  let own = (read(OWN, []) || []).filter(x => x && /^own-[a-z0-9]{4,20}$/.test(x.id) && x.date >= today).slice(0, 50);
  let dates = [], scheduled = [], meta = null, loadError = '';

  main.innerHTML = `<div class="rm-page" data-rm>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Reminders</h1><span class="label">By email, before the dates that matter</span></div>
    <p class="page-lede">Your deadlines, fairs and UMD dates in one list. Pick any of them and we’ll email you before it.</p>
    <div class="rm-layout">
      <div class="rm-main">
        <div data-note></div>
        <div data-list aria-live="polite"><p class="muted">Loading…</p></div>
        <form class="card rm-own" data-own style="--r:.15deg"><div class="body">
          <h2 class="t-head3">Add a date of your own</h2>
          <div class="rm-own-row">
            <label class="field rm-grow"><span class="label">What</span><input class="blank" name="title" maxlength="120" required placeholder="Interview with Acme, offer deadline…"></label>
            <label class="field"><span class="label">When</span><input class="blank" type="date" name="date" required min="${today}" max="${addDays(today, 365)}"></label>
            <button class="btn">Add and email me</button>
          </div>
        </div></form>
      </div>
      <aside class="rm-side" data-side></aside>
    </div>
  </div>`;
  const root = main.querySelector('[data-rm]');
  const $ = s => root.querySelector(s);

  // ---------------------------------------------------------------- every dated milestone
  function items() {
    const out = [];
    const end = addDays(today, 200);
    for (const t of Object.values(store.tracker)) {
      if (!t.deadline || t.deadline < today || t.stage === 'closed' || t.stage === 'offer') continue;
      out.push({ kind: 'job', id: t.id, date: t.deadline, title: `Apply by: ${t.title}`, sub: [t.company, t.location].filter(Boolean).join(' · '), href: `/launch/jobs/${encodeURIComponent(t.id)}` });
    }
    for (const f of CAREER_FAIRS) {
      if (!f.start || f.start < today || !fairFits(f, { families: p.goals?.families || [], majorName })) continue;
      out.push({ kind: 'fair', id: f.id, date: f.start, title: f.name, sub: [f.place, f.who].filter(Boolean).join(' · ') });
    }
    for (const d of dates) out.push({ kind: 'term', id: `${d.from}|${d.name}`, date: d.from, title: d.name, sub: [d.label, d.note && d.note.length <= 60 ? d.note : '', d.to !== d.from ? `through ${day(d.to)}` : ''].filter(Boolean).join(' · ') });
    const tr = read('tl.transfer', null);
    if (tr) for (const x of transferDates(tr)) if (x.from <= end) out.push({ kind: 'milestone', id: `transfer-${x.id}`.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 40), date: x.from, title: x.title, sub: 'From your transfer path', path: '/find/transfer', badge: 'Transfer' });
    const plan = searchPlan();
    if (plan) {
      const weeks = planWeeks(plan.start);
      if (weeks[6].from >= today) out.push({ kind: 'milestone', id: 'plan-halfway', date: weeks[6].from, title: 'Halfway through your 90-day plan', sub: 'Week 7 starts', path: '/launch/plan', badge: 'Your plan' });
      if (planEnd(weeks) >= today) out.push({ kind: 'milestone', id: 'plan-end', date: planEnd(weeks), title: 'Your 90-day plan ends', sub: 'Week 13 ends', path: '/launch/plan', badge: 'Your plan' });
    }
    for (const o of own) out.push({ kind: 'milestone', id: o.id, date: o.date, title: o.title, sub: 'Your own date', path: '/me/reminders', own: true });
    return out.filter(i => i.date >= today).sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  }
  const setFor = i => scheduled.filter(r => r.kind === i.kind && r.item_id === i.id && r.status === 'scheduled');

  // ---------------------------------------------------------------- drawing
  function draw() {
    const list = items();
    const groups = [];
    for (const i of list) { const m = month(i.date); if (groups.at(-1)?.m !== m) groups.push({ m, items: [] }); groups.at(-1).items.push(i); }
    $('[data-list]').innerHTML = (loadError ? `<p class="small muted">${esc(loadError)}</p>` : '') + (groups.length ? groups.map(g => `<section class="rm-month"><h2 class="t-head3">${esc(g.m)}</h2><ul class="rm-list">${g.items.map(i => {
      const set = setFor(i);
      return `<li class="rm-item rm-${i.kind}"><span class="rm-day">${esc(day(i.date))}</span>
        <div class="rm-what"><span class="rc-badge">${i.badge || KIND[i.kind]}</span>${i.href ? `<a href="${esc(i.href)}" data-link>${esc(i.title)}</a>` : `<b>${esc(i.title)}</b>`}${i.sub ? `<span class="small muted">${esc(i.sub)}</span>` : ''}
          ${set.length ? `<span class="small rm-set">Email ${set.map(r => OFF[r.offset_minutes] || '').filter(Boolean).join(', ')} ✓</span>` : ''}</div>
        <span class="rm-acts"><button type="button" class="btn ${set.length ? 'line ' : ''}small" data-email="${esc(i.kind)}|${esc(i.id)}">${set.length ? 'Change' : 'Email me'}</button>${i.own ? `<button type="button" class="linkish small" data-drop="${esc(i.id)}">Remove</button>` : ''}</span></li>`;
    }).join('')}</ul></section>`).join('') : '<div class="card empty"><div class="body"><p>No dates yet. Save jobs with deadlines on the <a href="/launch/jobs" data-link>jobs board</a>, or add a date of your own below.</p></div></div>');
    drawSide();
  }
  function drawSide() {
    const s = scheduled.filter(r => r.status === 'scheduled');
    $('[data-side]').innerHTML = `<div class="sticky rc-note" style="--r:1deg"><span class="tape"></span><span class="label">Emails scheduled</span><p class="small">Times are College Park time.</p>
      ${!store.contactToken ? '<p class="small">None yet. The first time you pick a date, we send a 6-digit code to your email to check it’s yours.</p>'
        : s.length ? `<ul class="rm-sched">${s.slice(0, 30).map(r => `<li><span class="small"><b>${esc(r.item_title)}</b><br>${esc(new Date(r.send_at).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</span><button type="button" class="linkish small" data-cancel="${r.id}">Cancel</button></li>`).join('')}</ul>${s.length > 30 ? `<p class="small">And ${s.length - 30} more.</p>` : ''}`
        : '<p class="small">None scheduled right now.</p>'}
      ${store.contactToken ? `<p class="small">Going to your ${store.contactChannel === 'sms' ? 'phone' : 'email'}. <button type="button" class="linkish small" data-switch>Use a different email</button></p>` : ''}
      <p class="small">Every email has a one-click unsubscribe. Events have their own reminders on the <a href="/plan/calendar" data-link>campus calendar</a>.</p>
    </div>`;
  }
  function noteHtml() {
    if (!meta) return '';
    return meta.notify?.email === 'log' ? '<p class="lj-note small">This copy of TerpLaunch isn’t connected to an email account yet, so reminder emails are written to its log instead of sent. Whoever runs it can connect one (see docs/SIGN_IN_SETUP.md).</p>' : '';
  }

  // ---------------------------------------------------------------- loading
  async function loadScheduled() {
    if (!store.contactToken) { scheduled = []; return; }
    try { scheduled = (await api('/reminders')).items || []; } catch (err) { if (err.status === 401) { store.contactToken = null; saveStore(); } scheduled = []; }
  }
  async function load() {
    const [d, m] = await Promise.all([
      api(`/dates?from=${today}&to=${addDays(today, 200)}`).catch(() => { loadError = 'Couldn’t load UMD’s dates just now; the rest is here.'; return null; }),
      getMeta(), loadScheduled(),
    ]);
    if (!root.isConnected) return;
    dates = (d?.items || []).filter(x => x.from >= today && remindable(x));
    meta = m;
    $('[data-note]').innerHTML = noteHtml();
    draw();
  }

  // ---------------------------------------------------------------- actions
  function remind(i) {
    openReminder({
      kind: i.kind, id: i.id, title: i.title, when: i.date, location: i.kind === 'fair' ? CAREER_FAIRS.find(f => f.id === i.id)?.place : '',
      googleUrl: googleDayUrl({ title: i.title, from: i.date, details: i.sub || '' }),
      ...(i.kind === 'milestone' ? { extra: { title: i.title, date: i.date, path: i.path } } : {}),
      onDone: async () => { await loadScheduled(); if (root.isConnected) draw(); },
    });
  }
  root.addEventListener('click', async e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.email) {
      const [kind, ...rest] = t.dataset.email.split('|');
      const i = items().find(x => x.kind === kind && x.id === rest.join('|'));
      if (i) remind(i);
    } else if (t.dataset.drop) {
      own = own.filter(o => o.id !== t.dataset.drop); write(OWN, own);
      for (const r of scheduled.filter(x => x.kind === 'milestone' && x.item_id === t.dataset.drop && x.status === 'scheduled')) await api(`/reminders/${r.id}`, { method: 'DELETE' }).catch(() => {});
      await loadScheduled(); draw();
    } else if (t.dataset.cancel) {
      t.disabled = true;
      await api(`/reminders/${encodeURIComponent(t.dataset.cancel)}`, { method: 'DELETE' }).catch(() => {});
      await loadScheduled(); draw();
    } else if (t.matches('[data-switch]')) {
      store.contactToken = null; saveStore(); scheduled = []; draw();
    }
  });
  root.addEventListener('submit', e => {
    if (!e.target.matches('[data-own]')) return;
    e.preventDefault();
    const f = e.target.elements;
    const title = f.title.value.trim().slice(0, 120), date = f.date.value;
    if (!title || !date || date < today || date > addDays(today, 365)) return;
    const o = { id: `own-${Math.random().toString(36).slice(2, 10)}`, title, date };
    own = [...own, o]; write(OWN, own);
    e.target.reset();
    draw();
    remind({ kind: 'milestone', id: o.id, date, title, sub: 'Your own date', path: '/me/reminders' });
  });

  load();
}
