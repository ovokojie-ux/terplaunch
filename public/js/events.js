// UMD events feed, reminder flow (email/SMS with verification, or calendar), event submission.
import { findMajor } from '/shared/umd.js';
import { eventRelevance } from '/shared/recommend.js';
import { state, save, api, esc, icon, fmtDate, fmtTime, toast, openModal, closeModal, modalHead, meta, timeAgo } from './core.js';

const TAG_LABELS = { career: 'Career', networking: 'Networking', workshop: 'Workshops', hackathon: 'Hackathons & competitions', tech: 'Tech', research: 'Research & talks', service: 'Service', social: 'Social', cultural: 'Cultural', wellness: 'Wellness', arts: 'Arts', 'free-food': 'Free food' };

let cache = null;
export async function loadEvents(force = false) {
  if (cache && !force && Date.now() - cache.t < 120_000) return cache.data;
  const data = await api('/events?limit=600');
  cache = { t: Date.now(), data };
  return data;
}

export function eventCard(e, rel) {
  const s = new Date(e.startsAt);
  const sameDay = e.endsAt && new Date(e.endsAt).toDateString() === s.toDateString();
  return `<article class="event">
    <div class="date-block"><div class="m">${fmtDate(e.startsAt, { month: 'short' })}</div><div class="d">${fmtDate(e.startsAt, { day: 'numeric' })}</div><div class="m">${fmtDate(e.startsAt, { weekday: 'short' })}</div></div>
    <div style="min-width:0">
      <h3>${esc(e.name)} ${e.demo ? '<span class="badge demo">DEMO</span>' : ''}</h3>
      <div class="job-meta" style="margin:2px 0 6px">
        <span>${icon('clock', 'sm')}${fmtTime(e.startsAt)}${e.endsAt ? '–' + (sameDay ? fmtTime(e.endsAt) : fmtDate(e.endsAt) + ' ' + fmtTime(e.endsAt)) : ''}</span>
        ${e.location ? `<span>${icon('pin', 'sm')}${esc(e.location)}</span>` : ''}
        ${e.organization ? `<span>${icon('users', 'sm')}${esc(e.organization)}</span>` : ''}
      </div>
      ${e.description ? `<p class="job-summary">${esc(e.description)}</p>` : ''}
      <div class="chips">${e.tags.slice(0, 5).map(t => `<span class="skill">${esc(TAG_LABELS[t] || t)}</span>`).join('')}${rel?.why?.length ? `<span class="badge umd">${icon('star', 'sm')}${esc(rel.why[0])}</span>` : ''}</div>
      <div class="tiny muted" style="margin-top:6px">Source: ${esc([...new Set(e.sources.map(x => ({ terplink: 'TerpLink', 'umd-calendar': 'calendar.umd.edu', tribe: 'Department website', ics: 'Club calendar', submitted: 'Submitted by organizer' }[x.source] || x.source)))].join(', '))}</div>
    </div>
    <div class="event-actions">
      <button class="btn sm primary" data-remind="${esc(e.id)}">${icon('bell', 'sm')} Remind me</button>
      ${e.url ? `<a class="btn sm" href="${esc(e.url)}" target="_blank" rel="noopener">Details ${icon('external', 'sm')}</a>` : ''}
    </div>
  </article>`;
}

export async function renderEvents(view) {
  const p = state.profile || {};
  const major = findMajor(p.majorId);
  const fams = p.families?.length ? p.families : major?.roleFamilies || [];
  let active = new Set();
  let forMe = !!state.profile;
  let q = '';
  view.innerHTML = `
    <div class="spread"><div><h1>UMD events</h1><p class="muted" style="margin:0">Student org, department, and career events in one feed — with text or email reminders.</p></div>
      <button class="btn" data-act="submit">${icon('plus')} Submit an event</button></div>
    <div id="evFresh" class="freshness" style="margin-top:12px"></div>
    <form class="searchbar" id="evSearch" style="margin:6px 0 12px" role="search"><label class="sr-only" for="evq">Search events</label><input id="evq" class="input" placeholder="Search events, orgs, or places"><button class="btn primary">${icon('search')}<span class="label">Search</span></button></form>
    <div class="row" style="margin-bottom:6px" id="evTags"></div>
    <div id="evList"><div class="skeleton"></div></div>`;
  let data;
  try { data = await loadEvents(true); }
  catch (e) { view.querySelector('#evList').innerHTML = `<div class="callout bad">${esc(e.message)}</div>`; return; }
  const m = meta.value;
  const terplinkRun = m?.sources?.find(s => s.source === 'terplink');
  view.querySelector('#evFresh').innerHTML = `<span class="dot"></span><span><b>${data.total}</b> upcoming events</span>${m?.counts?.eventsUpdatedAt ? `<span>Updated ${timeAgo(m.counts.eventsUpdatedAt)}</span>` : ''}${terplinkRun && !terplinkRun.ok ? '<span style="color:var(--warn)">TerpLink update failed on the last run</span>' : ''}`;

  const draw = () => {
    const tagBox = view.querySelector('#evTags');
    tagBox.innerHTML = `${state.profile ? `<button class="chip ${forMe ? 'on' : ''}" data-forme>${icon('star', 'sm')} Recommended for me</button>` : ''}` +
      Object.entries(data.tags).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<button class="chip ${active.has(t) ? 'on' : ''}" data-tag="${esc(t)}">${esc(TAG_LABELS[t] || t)} <span class="count">${n}</span></button>`).join('');
    let items = data.items.map(e => ({ e, rel: eventRelevance(e, { families: fams, missingSkills: state.resume?.missing || [], majorName: major?.name }) }));
    if (active.size) items = items.filter(x => [...active].every(t => x.e.tags.includes(t)));
    if (q) items = items.filter(x => `${x.e.name} ${x.e.organization} ${x.e.description} ${x.e.location}`.toLowerCase().includes(q));
    if (forMe) items = items.filter(x => x.rel.score > 0);
    const list = view.querySelector('#evList');
    if (!items.length) { list.innerHTML = `<div class="empty card">${icon('calendar')}<p>${data.total ? 'No events match. Try clearing a filter.' : 'No upcoming events have been loaded yet.'}</p></div>`; return; }
    const byDay = new Map();
    for (const x of items) { const k = new Date(x.e.startsAt).toDateString(); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(x); }
    const today = new Date().toDateString(), tomorrow = new Date(Date.now() + 86400000).toDateString();
    list.innerHTML = [...byDay.entries()].map(([k, xs]) => `<div class="day-head">${k === today ? 'Today' : k === tomorrow ? 'Tomorrow' : fmtDate(xs[0].e.startsAt, { weekday: 'long' })}<span class="muted">${fmtDate(xs[0].e.startsAt, { month: 'long', day: 'numeric' })}</span></div>${xs.map(x => eventCard(x.e, forMe ? x.rel : null)).join('')}`).join('');
  };
  draw();
  view.addEventListener('click', e => {
    const t = e.target.closest('[data-tag]');
    if (t) { const v = t.dataset.tag; active.has(v) ? active.delete(v) : active.add(v); draw(); return; }
    if (e.target.closest('[data-forme]')) { forMe = !forMe; draw(); return; }
    const r = e.target.closest('[data-remind]');
    if (r) { const ev = data.items.find(x => x.id === r.dataset.remind); openReminder({ kind: 'event', id: ev.id, title: ev.name, when: ev.startsAt, icsUrl: `/api/events/${encodeURIComponent(ev.id)}/ics`, googleUrl: ev.googleCalendarUrl, location: ev.location }); return; }
    if (e.target.closest('[data-act="submit"]')) openSubmitEvent();
  });
  view.querySelector('#evSearch').addEventListener('submit', e => { e.preventDefault(); q = view.querySelector('#evq').value.trim().toLowerCase(); draw(); });
}

// ------------------------------------------------------------------ reminders
const OFFSETS = {
  event: [[10080, '1 week before'], [1440, '1 day before'], [180, '3 hours before'], [60, '1 hour before'], [30, '30 minutes before']],
  job: [[10080, '1 week before the deadline'], [4320, '3 days before'], [1440, '1 day before']],
};

export function openReminder(item) {
  const notify = meta.value?.notify || { email: 'log', sms: 'log' };
  const devNote = (notify.email === 'log' || notify.sms === 'log') ? `<p class="tiny muted">Server note: ${notify.email === 'log' ? 'email' : ''}${notify.email === 'log' && notify.sms === 'log' ? ' and ' : ''}${notify.sms === 'log' ? 'text' : ''} delivery isn’t connected on this server yet, so those messages are logged instead of sent. Calendar reminders always work.</p>` : '';
  let step = state.contactToken ? 'offsets' : 'channel';
  let channel = state.contactChannel || 'sms';
  let contactId = null, masked = '';
  const whenText = item.kind === 'event' ? `${fmtDate(item.when, { weekday: 'short', month: 'short', day: 'numeric' })} at ${fmtTime(item.when)}` : `deadline ${fmtDate(item.when, { month: 'long', day: 'numeric' })}`;

  const body = () => {
    if (step === 'channel') return `
      <div class="tabs"><button type="button" class="${channel === 'sms' ? 'on' : ''}" data-ch="sms">${icon('phone', 'sm')} Text message</button><button type="button" class="${channel === 'email' ? 'on' : ''}" data-ch="email">${icon('mail', 'sm')} Email</button></div>
      <label class="field"><span>${channel === 'sms' ? 'Mobile number' : 'Email address'}</span><input class="input" name="address" ${channel === 'sms' ? 'type="tel" inputmode="tel" autocomplete="tel" placeholder="(301) 555-0123"' : 'type="email" autocomplete="email" placeholder="you@example.com"'} required></label>
      <label class="check"><input type="checkbox" name="consent" required> I agree to receive reminder ${channel === 'sms' ? 'texts' : 'emails'} I request from TerpLaunch. ${channel === 'sms' ? 'Msg & data rates may apply. Reply STOP to opt out anytime.' : 'Unsubscribe with one click in any email.'}</label>
      <button class="btn primary block" style="margin-top:12px">Send verification code</button>
      <p class="tiny muted" style="margin-top:8px">We only use this to send reminders you ask for. No marketing.</p>`;
    if (step === 'code') return `
      <p>We sent a 6-digit code to <b>${esc(masked)}</b>.</p>
      <label class="field"><span>Verification code</span><input class="input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="\\d{6}" required></label>
      <button class="btn primary block">Verify</button>
      <button type="button" class="btn ghost block" data-back style="margin-top:6px">Use a different ${channel === 'sms' ? 'number' : 'email'}</button>`;
    return `
      <p class="small">Reminders go to your verified ${state.contactChannel === 'email' ? 'email' : 'phone'}. <a href="#" data-switch>Change</a></p>
      <fieldset style="border:none;padding:0;margin:0"><legend class="small" style="font-weight:600;margin-bottom:6px">When should we remind you?</legend>
      ${OFFSETS[item.kind].map(([v, l], i) => `<label class="check"><input type="checkbox" name="off" value="${v}" ${(item.kind === 'event' ? [1440, 60] : [4320, 1440]).includes(v) ? 'checked' : ''}> ${l}</label>`).join('')}</fieldset>
      <button class="btn primary block" style="margin-top:12px">Schedule reminders</button>`;
  };
  const html = () => `${modalHead('Remind me')}<form class="modal-body">
      <div class="card flat" style="margin-bottom:14px"><b>${esc(item.title)}</b><div class="small muted">${esc(whenText)}${item.location ? ' · ' + esc(item.location) : ''}</div></div>
      ${body()}
      <hr><div class="small" style="font-weight:600;margin-bottom:6px">Or add it to your calendar (phone alerts included)</div>
      <div class="row"><a class="btn sm" href="${esc(item.icsUrl)}" download>${icon('calendar', 'sm')} Apple / Outlook (.ics)</a>${item.googleUrl ? `<a class="btn sm" href="${esc(item.googleUrl)}" target="_blank" rel="noopener">Google Calendar ${icon('external', 'sm')}</a>` : ''}</div>
      ${devNote}</form>`;

  const mount = m => {
    m.innerHTML = html();
    m.querySelector('[data-close]').addEventListener('click', closeModal);
    m.querySelectorAll('[data-ch]').forEach(b => b.addEventListener('click', () => { channel = b.dataset.ch; mount(m); }));
    m.querySelector('[data-back]')?.addEventListener('click', () => { step = 'channel'; mount(m); });
    m.querySelector('[data-switch]')?.addEventListener('click', e => { e.preventDefault(); state.contactToken = null; save(); step = 'channel'; mount(m); });
    m.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target.elements;
      const btn = m.querySelector('.btn.primary'); btn.disabled = true;
      try {
        if (step === 'channel') {
          if (!f.consent.checked) throw new Error('Please check the consent box.');
          const r = await api('/notify/start', { method: 'POST', body: { channel, address: f.address.value, consent: true } });
          contactId = r.contactId; masked = r.masked; step = 'code'; mount(m);
        } else if (step === 'code') {
          const r = await api('/notify/confirm', { method: 'POST', body: { contactId, code: f.code.value } });
          state.contactToken = r.token; state.contactChannel = r.channel; save();
          step = 'offsets'; mount(m); toast('Verified!');
        } else {
          const offsets = [...m.querySelectorAll('input[name="off"]:checked')].map(i => parseInt(i.value, 10));
          if (!offsets.length) throw new Error('Pick at least one reminder time.');
          const r = await api('/reminders', { method: 'POST', body: { kind: item.kind, itemId: item.id, offsets } });
          closeModal();
          toast(`${r.created.length} reminder${r.created.length > 1 ? 's' : ''} scheduled by ${r.channel === 'sms' ? 'text' : 'email'}.`);
        }
      } catch (err) {
        if (err.status === 401) { state.contactToken = null; save(); step = 'channel'; mount(m); }
        toast(err.message, { bad: true }); btn.disabled = false;
      }
    });
  };
  openModal('', { onMount: mount });
}

// ------------------------------------------------------------------ submissions (for orgs that post mainly on Instagram etc.)
function openSubmitEvent() {
  openModal(`${modalHead('Submit an event')}
    <form class="modal-body">
      <p class="small muted">Run a UMD club or office that posts events mostly on Instagram or flyers? Submit them here — a moderator checks each one before it’s listed. Events already on TerpLink appear automatically.</p>
      <label class="field"><span>Event name</span><input class="input" name="name" required maxlength="200"></label>
      <label class="field"><span>Organization</span><input class="input" name="organization" required maxlength="200"></label>
      <div class="row" style="flex-wrap:nowrap"><label class="field" style="flex:1"><span>Starts</span><input class="input" type="datetime-local" name="startsAt" required></label><label class="field" style="flex:1"><span>Ends</span><input class="input" type="datetime-local" name="endsAt"></label></div>
      <label class="field"><span>Location</span><input class="input" name="location" maxlength="200" placeholder="Building and room"></label>
      <label class="field"><span>Link (Instagram post, RSVP, or website)</span><input class="input" type="url" name="url" placeholder="https://"></label>
      <label class="field"><span>Description</span><textarea class="input" name="description" maxlength="4000" rows="4"></textarea></label>
      <label class="field"><span>Your email (for moderator questions)</span><input class="input" type="email" name="submitterEmail" maxlength="200"></label>
      <button class="btn primary block">Submit for review</button>
    </form>`, {
    onMount: m => m.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target.elements;
      try {
        const r = await api('/events/submit', { method: 'POST', body: { name: f.name.value, organization: f.organization.value, startsAt: new Date(f.startsAt.value).toISOString(), endsAt: f.endsAt.value ? new Date(f.endsAt.value).toISOString() : null, location: f.location.value, url: f.url.value, description: f.description.value, submitterEmail: f.submitterEmail.value } });
        closeModal(); toast(r.message);
      } catch (err) { toast(err.message, { bad: true }); }
    }),
  });
}
