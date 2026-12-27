// Pieces shared by the jobs board, job page, tracker, resume check and campus calendar: job cards,
// trust and skill stickers, the match circle, dates, and the "Remind me" dialog.
import { escapeHtml as esc, timeAgo, formatMoney, dateFormat } from '/shared/text.js';
import { LEVEL_LABELS } from '/shared/jobAnalysis.js';
import { countdown } from '/shared/countdown.js';
import { store, saveStore, api, jobProfile, resumeSkills, stageLabel, track, untrack, getMeta } from '../state/launch.js';
import { openModal, closeModal } from './modal.js';
import { toast } from './toast.js';

export { esc, timeAgo, LEVEL_LABELS };

export const WORK = { remote: 'Remote', hybrid: 'Hybrid', onsite: 'On-site', unspecified: '' };
export const PLATFORM_NAMES = { greenhouse: 'Employer site', lever: 'Employer site', ashby: 'Employer site', workday: 'Employer site', smartrecruiters: 'Employer site', 'employer-site': 'Employer site', usajobs: 'USAJOBS', handshake: 'Handshake', linkedin: 'LinkedIn', indeed: 'Indeed', glassdoor: 'Glassdoor', ziprecruiter: 'ZipRecruiter', themuse: 'The Muse', adzuna: 'Adzuna', monster: 'Monster', simplyhired: 'SimplyHired', dice: 'Dice', clearancejobs: 'ClearanceJobs', builtin: 'Built In', wellfound: 'Wellfound', web: 'Web', manual: 'Added by a student' };
export const TAG_LABELS = { career: 'Career', networking: 'Networking', workshop: 'Workshops', hackathon: 'Hackathons & competitions', tech: 'Tech', research: 'Research & talks', service: 'Service', social: 'Social', cultural: 'Cultural', wellness: 'Wellness', arts: 'Arts', 'free-food': 'Free food' };

export function fmtDate(iso, opts = { month: 'short', day: 'numeric' }) {
  if (!iso) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(iso + 'T12:00:00') : new Date(iso);
  return dateFormat(opts).format(d);
}
export const fmtTime = iso => dateFormat({ hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

export function salaryText(s) {
  if (!s) return '';
  if (s.interval === 'hour') return `$${s.min}${s.max && s.max !== s.min ? '–' + s.max : ''}/hr`;
  return `${formatMoney(s.min)}${s.max && s.max !== s.min ? '–' + formatMoney(s.max) : ''}`;
}

export const platformList = (sources = []) => [...new Set(sources.filter(s => s.status !== 'gone').map(s => PLATFORM_NAMES[s.platform] || s.platform))];

// ---- stickers
export const TRUST = {
  verified: { label: 'Verified open', tip: 'Confirmed live on the employer’s own career site (or USAJOBS) within the last 2 days.' },
  likely: { label: 'Likely open', tip: 'The link works and the details match, but it isn’t confirmed on the employer’s own site yet.' },
  unverified: { label: 'Not checked yet', tip: 'We couldn’t confirm this listing yet. Double-check on the employer’s site before applying.' },
  flagged: { label: 'Scam warning signs', tip: 'This listing shows signs of a scam. Never send money or bank details.' },
};
export function trustTag(trust) {
  const k = TRUST[trust?.level] ? trust.level : 'unverified';
  return `<span class="lj-tag trust-${k}" title="${esc(TRUST[k].tip)}">${k === 'verified' ? '✓ ' : k === 'flagged' ? '! ' : ''}${esc(TRUST[k].label)}</span>`;
}
export function umdTag(ties = []) {
  if (!ties.length) return '';
  const strong = ties.find(t => t.type !== 'near') || ties[0];
  return `<span class="lj-tag umd" title="${esc(ties.map(t => t.detail).join(' '))}">${esc(strong.label)}</span>`;
}
export function clearanceTag(a) {
  if (!a?.clearance) return a?.citizenshipRequired ? '<span class="lj-tag" title="U.S. citizenship required">U.S. citizens only</span>' : '';
  const tip = a.clearance.obtainable ? 'The employer can sponsor this clearance after you’re hired.' : a.clearance.activeRequired ? 'You must already hold this clearance.' : '';
  return `<span class="lj-tag" title="${esc(tip)}">${esc(a.clearance.level)}${a.clearance.activeRequired ? ' (already held)' : ''}</span>`;
}
/** Who can apply, compared with you: "Open to freshmen", "Not yet for freshmen", "After you graduate". */
export function whoTag(w) {
  if (!w?.tag || ['unknown', 'nome'].includes(w.status)) return '';
  const ok = w.status === 'open';
  return `<span class="lj-tag ${ok ? 'who-ok' : 'who-no'}" title="${esc(w.text)}">${ok ? '✓ ' : ''}${esc(w.tag)}</span>`;
}
export const levelTag = a => (a?.level && a.level !== 'unspecified' ? `<span class="lj-tag plain">${esc(LEVEL_LABELS[a.level])}</span>` : '');

/** Skills as stickers: a gold star when it's on your resume or profile, a dashed outline when it's missing. */
export function skillStickers(list, { have = new Set(resumeSkills()), empty = '' } = {}) {
  if (!list.length) return empty;
  return `<div class="chips">${list.map(s => have.has(s)
    ? `<span class="star" title="On your resume">${STAR}${esc(s)}</span>`
    : `<span class="${have.size ? 'todo' : 'chip'}"${have.size ? ' title="Not on your resume yet"' : ''}>${esc(s)}</span>`).join('')}</div>`;
}
export const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z" fill="#F7B32B" stroke="#B57F10" stroke-width="1.2" stroke-linejoin="round"/></svg>';

/** The match score, circled in red pen. */
export function matchCircle(score, label = 'match') {
  return `<span class="lj-match" role="img" aria-label="${score}% ${esc(label)}"><svg viewBox="0 0 80 60" aria-hidden="true"><path d="M44 5C22 3 5 14 6 31c1 16 20 25 39 23 19-2 31-13 29-27C72 13 57 4 38 6" fill="none" stroke-width="2.6" stroke-linecap="round"/></svg><b>${score}</b><small>${esc(label)}</small></span>`;
}

// ---- job cards
export function jobCard({ job, fit }) {
  const a = job.analysis || {};
  const saved = store.tracker[job.id];
  const p = jobProfile();
  const plats = platformList(job.sources);
  const req = a.skills?.required || [], pref = a.skills?.preferred || [];
  const skills = [...req, ...pref.filter(s => !req.includes(s))].slice(0, 6);
  return `<article class="card lj-card${job.status && job.status !== 'active' ? ' closed' : ''}">
    <div class="lj-main">
      <h3 class="t-head3"><a href="/launch/jobs/${encodeURIComponent(job.id)}" data-link>${esc(job.title)}</a></h3>
      <p class="lj-co">${esc(job.company)}${job.demo ? ' <span class="lj-tag plain">Sample data</span>' : ''}</p>
      <p class="lj-meta">
        <span>${esc(job.location || 'Location not listed')}</span>
        ${a.salary ? `<span>${salaryText(a.salary)}</span>` : ''}
        ${WORK[a.workMode] ? `<span>${esc(WORK[a.workMode])}</span>` : ''}
        <span>Posted ${timeAgo(job.postedAt || job.firstSeenAt)}</span>
        ${a.deadline ? `<span class="due">Apply by ${fmtDate(a.deadline)}</span>` : ''}
      </p>
      ${a.summary ? `<p class="lj-sum">${esc(a.summary)}</p>` : ''}
      ${skillStickers(skills)}
      <div class="lj-tags">${whoTag(fit?.who)}${trustTag(job.trust)}${umdTag(job.ties)}${clearanceTag(a)}${levelTag(a)}${plats.length ? `<span class="lj-from">Listed on ${esc(plats.join(' · '))}</span>` : ''}</div>
      ${p && fit ? `<ul class="lj-why">${fit.reasons.filter(r => r !== fit.who?.tag).slice(0, 3).map(r => `<li class="pos">${esc(r)}</li>`).join('')}${fit.flags.filter(f => !['year', 'gpa'].includes(f.type)).slice(0, 2).map(f => `<li class="neg">${esc(f.text)}</li>`).join('')}</ul>` : ''}
    </div>
    <div class="lj-side">
      ${p && fit ? matchCircle(fit.score) : ''}
      <button type="button" class="btn small ${saved ? '' : 'line'}" data-save="${esc(job.id)}" aria-pressed="${!!saved}">${saved ? esc(stageLabel(saved.stage)) : 'Save'}</button>
    </div>
  </article>`;
}

/** Save / unsave buttons inside `root`. jobsById: Map of the jobs on screen. */
export function bindSave(root, jobsById) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-save]');
    if (!b) return;
    const id = b.dataset.save;
    if (store.tracker[id]) { untrack(id); b.classList.add('line'); b.textContent = 'Save'; b.setAttribute('aria-pressed', 'false'); toast('Removed from your tracker'); }
    else { track(jobsById.get(id), 'saved'); b.classList.remove('line'); b.textContent = 'Saved'; b.setAttribute('aria-pressed', 'true'); toast('Saved to your tracker'); }
  });
}

// ---- events
export function eventCard(e, rel) {
  const sameDay = e.endsAt && new Date(e.endsAt).toDateString() === new Date(e.startsAt).toDateString();
  const src = [...new Set(e.sources.map(x => ({ terplink: 'TerpLink', 'umd-calendar': 'calendar.umd.edu', tribe: 'Department website', ics: 'Club calendar', submitted: 'Submitted by organizer' }[x.source] || x.source)))].join(', ');
  const cd = countdown(e.startsAt, e.endsAt);
  const tags = e.tags.slice(0, 5).map(t => esc(TAG_LABELS[t] || t));
  return `<article class="card ev-card">
    <div class="ev-date"><span class="label">${fmtDate(e.startsAt, { month: 'short' })}</span><b>${fmtDate(e.startsAt, { day: 'numeric' })}</b><span class="label">${fmtDate(e.startsAt, { weekday: 'short' })}</span></div>
    <div class="ev-main">
      <h3 class="t-head3">${esc(e.name)}${e.demo ? ' <span class="lj-tag plain">Sample data</span>' : ''}</h3>
      <p class="lj-meta">${cd ? `<span class="tminus ${cd.tone}">${cd.text}</span>` : ''}<span>${fmtTime(e.startsAt)}${e.endsAt ? '–' + (sameDay ? fmtTime(e.endsAt) : fmtDate(e.endsAt) + ' ' + fmtTime(e.endsAt)) : ''}</span>${e.location ? `<span>${esc(e.location)}</span>` : ''}${e.organization ? `<span>${esc(e.organization)}</span>` : ''}</p>
      ${e.description ? `<p class="lj-sum">${esc(e.description)}</p>` : ''}
      ${rel?.why?.length ? `<p class="t-note ev-why">${esc(rel.why[0])}</p>` : ''}
      <p class="lj-from">${tags.length ? `<span class="ev-tags-line">${tags.join(', ')}</span>` : ''}<span>From ${esc(src)}</span></p>
    </div>
    <div class="ev-act">
      <button type="button" class="btn small line" data-remind="${esc(e.id)}">Remind me</button>
      ${e.url ? `<a class="ev-link" href="${esc(e.url)}" target="_blank" rel="noopener">Details<span class="sr-only"> (opens in a new tab)</span></a>` : ''}
    </div>
  </article>`;
}

export const eventReminder = ev => ({ kind: 'event', id: ev.id, title: ev.name, when: ev.startsAt, icsUrl: `/api/events/${encodeURIComponent(ev.id)}/ics`, googleUrl: ev.googleCalendarUrl, location: ev.location });

// ---- "Remind me": by email (verified once; texts too when the server can send them), or add to a calendar
const OFFSETS = {
  event: [[10080, '1 week before'], [1440, '1 day before'], [180, '3 hours before'], [60, '1 hour before'], [30, '30 minutes before']],
  job: [[10080, '1 week before the deadline'], [4320, '3 days before'], [1440, '1 day before']],
  // UMD career fairs, registrar dates and your own dates: at 8 a.m. on the day, or days before.
  fair: [[20160, '2 weeks before'], [10080, '1 week before'], [4320, '3 days before'], [1440, '1 day before'], [0, 'That morning']],
};
OFFSETS.term = OFFSETS.fair;
OFFSETS.milestone = OFFSETS.fair;
const DEFAULTS = { event: [1440, 60], job: [4320, 1440], fair: [1440], term: [1440], milestone: [1440] };
const CHECK = '<span class="box"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 L11 24 L27 2" stroke-width="4" fill="none" stroke-linecap="round"/></svg></span>';
export const checkbox = (attrs, text) => `<label class="check"><input type="checkbox" ${attrs}>${CHECK}<span>${text}</span></label>`;

export async function openReminder(item) {
  const meta = await getMeta();
  const notify = meta?.notify || { email: 'log', sms: 'log' };
  // Reminders go by email. Texting is offered only when this server can send texts.
  const smsOk = notify.sms && notify.sms !== 'log';
  const devNote = notify.email === 'log' ? `<p class="muted lj-fine">This server isn’t connected to an email account yet, so reminder emails are written to its log instead of sent. Calendar reminders always work.</p>` : '';
  const usable = store.contactToken && (store.contactChannel === 'email' || smsOk);
  let step = usable ? 'offsets' : 'channel';
  let channel = smsOk && store.contactChannel === 'sms' ? 'sms' : 'email';
  let contactId = null, masked = '';
  const dayOnly = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' });
  const whenText = item.kind === 'event' ? `${fmtDate(item.when, { weekday: 'short', month: 'short', day: 'numeric' })} at ${fmtTime(item.when)}` : item.kind === 'job' ? `Deadline ${fmtDate(item.when, { month: 'long', day: 'numeric' })}` : dayOnly(item.when);

  const body = () => {
    if (step === 'channel') return `
      ${smsOk ? `<div class="choice-row" role="group" aria-label="Send reminders by">
        <button type="button" class="choice-chip" data-ch="email" aria-pressed="${channel === 'email'}">Email</button>
        <button type="button" class="choice-chip" data-ch="sms" aria-pressed="${channel === 'sms'}">Text message</button>
      </div>` : ''}
      <label class="field"><span class="label">${channel === 'sms' ? 'Mobile number' : 'Email address'}</span><input class="blank" name="address" ${channel === 'sms' ? 'type="tel" inputmode="tel" autocomplete="tel" placeholder="(301) 555-0123"' : 'type="email" autocomplete="email" placeholder="you@example.com"'} required></label>
      ${checkbox('name="consent" required', `Send me the reminder ${channel === 'sms' ? 'texts' : 'emails'} I ask for. ${channel === 'sms' ? 'Message and data rates may apply. Reply STOP to stop.' : 'Every email has a one-click unsubscribe.'}`)}
      <button class="btn">Send a code</button>
      <p class="muted lj-fine">Only used for reminders you ask for. No marketing.</p>`;
    if (step === 'code') return `
      <p>We sent a 6-digit code to <b>${esc(masked)}</b>.</p>
      <label class="field"><span class="label">Code</span><input class="blank code-input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="\\d{6}" required></label>
      <div class="row"><button class="btn">Check the code</button><button type="button" class="linkish" data-back>Use a different ${channel === 'sms' ? 'number' : 'email'}</button></div>`;
    return `
      <p>Reminders go to your ${store.contactChannel === 'email' ? 'email' : 'phone'}. <button type="button" class="linkish" data-switch>Change</button></p>
      <fieldset class="lj-fs"><legend class="label">When?</legend>
      ${OFFSETS[item.kind].map(([v, l]) => checkbox(`name="off" value="${v}" ${DEFAULTS[item.kind].includes(v) ? 'checked' : ''}`, l)).join('')}</fieldset>
      ${item.kind === 'event' || item.kind === 'job' ? '' : '<p class="muted lj-fine">Emails go out at 8 a.m. College Park time.</p>'}
      <button class="btn">Schedule reminders</button>`;
  };
  const html = () => `<div class="head"><span class="label">Remind me</span><button type="button" class="btn small line" data-close>Close</button></div>
    <form class="modal-body">
      <p><b>${esc(item.title)}</b><br><span class="muted">${esc(whenText)}${item.location ? ' · ' + esc(item.location) : ''}</span></p>
      ${body()}
      ${item.icsUrl || item.googleUrl ? `<p class="label lj-or">Or add it to your calendar</p>
      <div class="row">${item.icsUrl ? `<a class="btn small line" href="${esc(item.icsUrl)}" download>Apple / Outlook (.ics)</a>` : ''}${item.googleUrl ? `<a class="btn small line" href="${esc(item.googleUrl)}" target="_blank" rel="noopener">Google Calendar ↗</a>` : ''}</div>` : ''}
      ${devNote}
    </form>`;

  const mount = m => {
    m.innerHTML = html();
    m.querySelector('form input:not([type=checkbox]), form .btn')?.focus({ preventScroll: true });
    m.querySelectorAll('[data-ch]').forEach(b => b.addEventListener('click', () => { channel = b.dataset.ch; mount(m); }));
    m.querySelector('[data-back]')?.addEventListener('click', () => { step = 'channel'; mount(m); });
    m.querySelector('[data-switch]')?.addEventListener('click', () => { store.contactToken = null; saveStore(); step = 'channel'; mount(m); });
    m.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target.elements;
      const btn = m.querySelector('form > .btn, form .row > .btn');
      if (btn) btn.disabled = true;
      try {
        if (step === 'channel') {
          if (!f.consent.checked) throw new Error('Check the box to agree first.');
          const r = await api('/notify/start', { method: 'POST', body: { channel, address: f.address.value, consent: true } });
          contactId = r.contactId; masked = r.masked; step = 'code'; mount(m);
        } else if (step === 'code') {
          const r = await api('/notify/confirm', { method: 'POST', body: { contactId, code: f.code.value } });
          store.contactToken = r.token; store.contactChannel = r.channel; saveStore();
          step = 'offsets'; mount(m); toast('Verified');
        } else {
          const offsets = [...m.querySelectorAll('input[name="off"]:checked')].map(i => parseInt(i.value, 10));
          if (!offsets.length) throw new Error('Pick at least one time.');
          const r = await api('/reminders', { method: 'POST', body: { kind: item.kind, itemId: item.id, offsets, ...(item.extra ? { extra: item.extra } : {}) } });
          closeModal();
          item.onDone?.(r);
          toast(`${r.created.length} reminder${r.created.length > 1 ? 's' : ''} set by ${r.channel === 'sms' ? 'text' : 'email'}`, { ms: 2600 });
        }
      } catch (err) {
        if (err.status === 401) { store.contactToken = null; saveStore(); step = 'channel'; mount(m); }
        toast(err.message, { ms: 3200 });
        if (btn?.isConnected) btn.disabled = false;
      }
    });
  };
  openModal('', { label: 'Remind me', onMount: mount });
}
