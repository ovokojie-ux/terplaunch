// Plan it → Recruiting calendar (P5). One main thing: the next four months, month by month: application
// deadlines from real listings for your dream job and the kinds of jobs you want, and career events and
// fairs on campus (the campus calendar). Side note: when those jobs start and how many need a security
// clearance, from the same listings. Nothing is guessed: listings without a deadline are counted, not dated.
// UMD's own career fairs (from the Career Center's page) are added and marked when they fit your major or the
// kinds of jobs you want; the side note adds how long clearance investigations take (federal progress report).
import { escapeHtml as esc } from '/shared/text.js';
import { ROLE_FAMILIES } from '/shared/roles.js';
import { googleDayUrl, googleTimedUrl, datesIcs } from '/shared/share.js';
import { dreamJob } from '../state/dreamJob.js';
import { currentProfile, updateProfile } from '../state/profile.js';
import { downloadText } from '../ui/share.js';
import { plainSelect } from '../ui/fields.js';
import { MAJOR_BY_ID } from '/shared/umd.js';
import { CAREER_FAIRS, FAIRS_SOURCE, fairFits, weekdayOf } from '/shared/data/careerFairs.js';
import { CLEARANCE_TIMES } from '/shared/data/clearanceTimes.js';
import { easternIso } from '/shared/time.js';

const DAYS_AHEAD = 120;
const SHOW = 8;
const MAX_FAMILIES = 4;
const FAIR = /\b(career|job|internship|employer|recruiting)s?\s+(fair|expo)\b/i;
const TZ = 'America/New_York';
const LEVEL = { intern: 'Internship', entry: 'Entry level', early: 'Early career', mid: 'Mid level', senior: 'Senior', unspecified: '' };
async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
const campusDate = iso => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso));
const timeText = iso => new Date(iso).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
const dayText = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
const monthText = k => new Date(`${k}-15T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'a.m.' : 'p.m.'}`; };
const shortDay = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });

export async function renderRecruiting(main) {
  const d = dreamJob();
  let families = (currentProfile()?.goals?.families || []).filter(f => ROLE_FAMILIES[f]).slice(0, MAX_FAMILIES);
  let kind = 'all';
  const open = new Set(); // months showing everything
  let facts = null, events = [], eventsError = '';
  const majorName = MAJOR_BY_ID[currentProfile()?.school?.majorIds?.[0]]?.name || '';
  const fits = f => fairFits(f, { families, majorName });

  main.innerHTML = `<div class="rc-page" data-rc>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Recruiting calendar</h1><span class="label">The next four months</span></div>
    <p class="page-lede">Application deadlines from real listings for the jobs you want, and career events and fairs on campus, month by month.</p>
    <div class="rc-for" data-for></div>
    <div class="rc-layout">
      <section class="rc-main" aria-labelledby="rc-h"><h2 class="sr-only" id="rc-h">Month by month</h2>
        <div class="rc-kinds" role="group" aria-label="Show">${[['all', 'Everything'], ['deadline', 'Deadlines'], ['fair', 'Career fairs'], ['event', 'Career events']].map(([v, l]) => `<button type="button" class="choice-chip" data-kind="${v}" aria-pressed="${v === kind}">${l}</button>`).join('')}</div>
        <div data-months aria-live="polite"><p class="muted">Loading…</p></div>
      </section>
      <aside class="rc-side" data-side></aside>
    </div>
  </div>`;
  const root = main.querySelector('[data-rc]');
  const $ = s => root.querySelector(s);

  // ---------------------------------------------------------------- what it's for
  function drawFor() {
    const left = Object.entries(ROLE_FAMILIES).filter(([id]) => !families.includes(id)).map(([id, f]) => [id, f.label]).sort((a, b) => a[1].localeCompare(b[1]));
    $('[data-for]').innerHTML = `<span class="label">For</span>
      ${d ? `<span class="rc-tag">${esc(d.title)} <span class="small muted">(your dream job)</span></span>` : '<a class="small" href="/plan/dream-job" data-link>Pick a dream job</a>'}
      ${families.map(f => `<span class="rc-tag">${esc(ROLE_FAMILIES[f].label)}<button type="button" class="fy-x" data-drop="${f}" aria-label="Remove ${esc(ROLE_FAMILIES[f].label)}">×</button></span>`).join('')}
      ${families.length < MAX_FAMILIES ? `<label class="rc-add"><span class="sr-only">Add a kind of job</span>${plainSelect({ name: 'rcAdd', id: 'rc-add', options: left, placeholder: '+ Add a kind of job' })}</label>` : ''}
      <span class="small muted rc-saved">Kinds of jobs are saved to your profile, and the jobs board uses them too.</span>`;
  }
  function saveFamilies() { updateProfile({ goals: { families } }); }

  // ---------------------------------------------------------------- loading
  let asked = 0;
  async function load() {
    const n = ++asked;
    $('[data-months]').innerHTML = '<p class="muted">Loading…</p>';
    const to = new Date(Date.now() + DAYS_AHEAD * 86400000).toISOString();
    const qs = new URLSearchParams({ ...(d ? { code: d.code } : {}), ...(families.length ? { families: families.join(',') } : {}) });
    const [f, ev] = await Promise.all([
      d || families.length ? getJson(`/api/recruiting?${qs}`).catch(err => ({ error: err.message })) : Promise.resolve(null),
      getJson(`/api/events?tag=career&to=${encodeURIComponent(to)}&limit=400`).catch(err => ({ error: err.message })),
    ]);
    if (n !== asked || !root.isConnected) return;
    facts = f?.error ? null : f;
    eventsError = ev?.error || '';
    events = ev?.items || [];
    if (f?.error) { $('[data-months]').innerHTML = `<p class="form-error">${esc(f.error)}</p>`; return; }
    draw();
  }

  // ---------------------------------------------------------------- the calendar
  function items() {
    const today = facts?.today || campusDate(new Date().toISOString());
    const end = campusDate(new Date(Date.now() + DAYS_AHEAD * 86400000).toISOString());
    const out = [];
    for (const j of facts?.deadlines || []) {
      if (j.deadline > end) continue;
      out.push({ kind: 'deadline', date: j.deadline, id: `dl-${j.id}`, title: `Apply: ${j.title}`, sub: [j.company, LEVEL[j.level]].filter(Boolean).join(' · '), href: `/launch/jobs/${encodeURIComponent(j.id)}`, inside: true,
        cal: { id: `dl-${j.id}`, title: `Apply: ${j.title} (${j.company})`, from: j.deadline, details: `Application deadline from the listing. ${location.origin}/launch/jobs/${j.id}` } });
    }
    const official = new Set();
    for (const f of CAREER_FAIRS) {
      if (!f.start || f.start < today || f.start > end) continue;
      official.add(f.start);
      const days = f.end ? `${shortDay(f.start)}–${shortDay(f.end)}, ` : '';
      const wrongDay = f.pageSays && !f.pageSays.startsWith(weekdayOf(f.start)) ? `UMD’s page says “${f.pageSays}”, but ${shortDay(f.start)} is a ${weekdayOf(f.start)}. Check before you go.` : '';
      out.push({ kind: 'fair', date: f.start, time: f.from ? `${clock(f.from)}–${clock(f.to)}` : '', id: `uf-${f.id}`, title: f.name, official: true, all: !!f.all, fits: fits(f), only: f.only ? f.who : '',
        sub: [days ? `${days.slice(0, -2)}` : '', f.place, f.only ? '' : f.who].filter(Boolean).join(' · '), note: [f.note, wrongDay].filter(Boolean).join(' '), href: FAIRS_SOURCE.url, inside: false,
        cal: { id: `uf-${f.id}`, title: f.name, ...(f.from && !f.end ? { startsAt: easternIso(f.start, f.from), endsAt: easternIso(f.start, f.to) } : { from: f.start, to: f.end || f.start }),
          details: [f.end && f.from ? `${clock(f.from)} to ${clock(f.to)} each day` : '', f.place, f.who, f.note, FAIRS_SOURCE.url].filter(Boolean).join('\n') } });
    }
    for (const e of events) {
      const date = campusDate(e.startsAt);
      if (date < today || date > end) continue;
      const fair = FAIR.test(e.name);
      if (fair && official.has(date)) continue; // the same fair, already listed from UMD's page
      out.push({ kind: fair ? 'fair' : 'event', date, time: timeText(e.startsAt), id: `ev-${e.id}`, title: e.name, sub: [e.organization, e.location].filter(Boolean).join(' · '), href: e.url, inside: false, gcalUrl: e.googleCalendarUrl,
        cal: { id: `ev-${e.id}`, title: e.name, startsAt: e.startsAt, endsAt: e.endsAt, details: [e.organization, e.location, e.url].filter(Boolean).join('\n') } });
    }
    return out.sort((a, b) => a.date.localeCompare(b.date) || (a.time ? 1 : 0) - (b.time ? 1 : 0) || a.title.localeCompare(b.title));
  }
  // Department fairs that don't fit you show only under "Career fairs".
  const shown = () => items().filter(i => (kind === 'all' ? !i.official || i.fits : i.kind === kind));
  const hiddenFairs = () => (kind === 'all' ? items().filter(i => i.official && !i.fits).length : 0);
  const BADGE = { deadline: 'Deadline', fair: 'Career fair', event: 'Career event' };
  function itemHtml(i) {
    const gcal = i.gcalUrl || (i.cal.startsAt ? googleTimedUrl(i.cal) : googleDayUrl(i.cal));
    return `<li class="rc-item rc-${i.kind}">
      <span class="rc-when"><b>${esc(dayText(i.date))}</b>${i.time ? `<span class="small">${esc(i.time)}</span>` : ''}</span>
      <div class="rc-what"><span class="rc-badge">${BADGE[i.kind]}${i.official ? ' · UMD Career Center' : ''}</span>${i.official && i.fits && !i.all ? '<span class="rc-fit">Fits you</span>' : ''}
        ${i.href ? `<a href="${esc(i.href)}"${i.inside ? ' data-link' : ' target="_blank" rel="noopener"'}>${esc(i.title)}${i.inside ? '' : ' ↗'}</a>` : `<b>${esc(i.title)}</b>`}
        ${i.only ? `<span class="small"><b>Only for:</b> ${esc(i.only.replace(/ only$/, ''))}</span>` : ''}
        ${i.sub ? `<span class="small muted">${esc(i.sub)}</span>` : ''}
        ${i.note ? `<span class="small">${esc(i.note)}</span>` : ''}</div>
      <a class="small rc-gcal" href="${esc(gcal)}" target="_blank" rel="noopener" aria-label="Add ${esc(i.title)} to Google Calendar">Google Calendar ↗</a>
    </li>`;
  }
  function draw() {
    const list = shown();
    const months = new Map();
    for (const i of list) { const k = i.date.slice(0, 7); if (!months.has(k)) months.set(k, []); months.get(k).push(i); }
    const box = $('[data-months]');
    const none = kind === 'deadline' ? (d || families.length ? 'No listings for these jobs give a deadline in the next four months.' : 'Pick a dream job or add a kind of job above to see application deadlines.')
      : kind === 'fair' ? 'No career fairs in the next four months yet.'
        : kind === 'event' ? 'No career events on the campus calendar in the next four months yet.' : 'Nothing dated in the next four months yet.';
    box.innerHTML = `${months.size ? [...months].map(([k, arr]) => {
      const all = open.has(k) || arr.length <= SHOW + 1;
      return `<section class="rc-month" aria-labelledby="rc-m-${k}">
        <h3 class="t-head3" id="rc-m-${k}">${esc(monthText(k))} <span class="small muted">${plural(arr.length, 'date')}</span></h3>
        <ul class="rc-list">${(all ? arr : arr.slice(0, SHOW)).map(itemHtml).join('')}</ul>
        ${arr.length > SHOW + 1 ? `<button type="button" class="btn small line" data-month="${k}" aria-expanded="${all}">${all ? 'Show fewer' : `Show ${arr.length - SHOW} more`}</button>` : ''}
      </section>`;
    }).join('') : `<p class="muted rc-none">${none}</p>`}
      ${eventsError ? `<p class="form-error">Campus events didn’t load: ${esc(eventsError)}</p>` : ''}
      ${list.length ? `<button type="button" class="btn small line rc-ics" data-ics>Add ${list.length === 1 ? 'it' : `all ${list.length}`} to my calendar</button>` : ''}
      ${hiddenFairs() ? `<p class="small">${plural(hiddenFairs(), 'department fair')} for other majors ${hiddenFairs() === 1 ? 'isn’t' : 'aren’t'} shown. <button type="button" class="linkish" data-kind-go="fair">See all career fairs</button></p>` : ''}
      <p class="small muted rc-src">UMD’s fairs are from the University Career Center’s <a href="${esc(FAIRS_SOURCE.url)}" target="_blank" rel="noopener">fair page ↗</a> (${esc(FAIRS_SOURCE.term)}, read ${esc(`${shortDay(FAIRS_SOURCE.read)}, ${FAIRS_SOURCE.read.slice(0, 4)}`)}); sign up in Handshake. Deadlines are from the listings on our jobs board that give one. Other events are from the campus calendar (TerpLink and clubs), tagged as career events; there, “Career fair” means its name says career, job or internship fair (or expo).</p>`;
    drawSide();
  }

  // ---------------------------------------------------------------- side note
  // How long clearance investigations take, from the federal government's own progress report.
  function clearanceHtml() {
    const t = CLEARANCE_TIMES;
    return `<p class="small"><b>How long a clearance takes.</b> The background investigation alone averaged <b>${t.topSecret.allCases} days</b> for Top Secret and <b>${t.secret.allCases} days</b> for Secret (${esc(t.quarter)}; the government’s goals are ${t.topSecret.goal} and ${t.secret.goal}). Forms and the final decision add time. About ${t.startBeforeFinal}% of people start work before the final decision, on a preliminary one.</p>
      <p class="small muted">From the government’s <a href="${esc(t.url)}" target="_blank" rel="noopener">Trusted Workforce 2.0 progress report ↗</a> (DCSA cases).</p>`;
  }
  // UMD fairs the Career Center hasn't dated yet, if they're for everyone or fit you.
  function undatedHtml() {
    const tbd = CAREER_FAIRS.filter(f => !f.start && fits(f));
    return tbd.length ? `<p class="small"><b>Not dated yet:</b> ${esc(tbd.map(f => f.name).join('; '))}. See <a href="${esc(FAIRS_SOURCE.url)}" target="_blank" rel="noopener">UMD’s fair page ↗</a>.</p>` : '';
  }

  function drawSide() {
    const f = facts;
    const side = $('[data-side]');
    if (!f) {
      side.innerHTML = `<div class="sticky rc-note" style="--r:1deg"><span class="tape"></span><span class="label">From the listings</span>
        <p class="small">Pick a <a href="/plan/dream-job" data-link>dream job</a> or add a kind of job to see when those jobs start and how many need a security clearance.</p>${undatedHtml()}</div>`;
      return;
    }
    const top = [...f.starts].sort((a, b) => b.count - a.count)[0];
    const c = f.clearance;
    side.innerHTML = `<div class="sticky rc-note" style="--r:1deg"><span class="tape"></span>
      <span class="label">From ${plural(f.total, 'listing')} on our board</span>
      ${f.total ? `
      <p class="small"><b>When they start.</b> ${f.startSaid ? `${f.startSaid} say${f.startSaid === 1 ? 's' : ''} when: ${esc(f.starts.map(s => `${s.label} (${s.count})`).join(', '))}.${top && top.count > 1 ? ` Most start ${esc(top.label)}.` : ''}` : 'None say when they start.'}</p>
      <p class="small"><b>Deadlines.</b> ${f.deadlines.length ? `${plural(f.deadlines.length, 'listing')} give${f.deadlines.length === 1 ? 's' : ''} a deadline still ahead.` : 'None give a deadline still ahead.'} ${f.noDeadline ? `${f.noDeadline} don’t say when applications close.` : ''}</p>
      <p class="small"><b>Security clearance.</b> ${c.total ? `${c.total} of ${f.total} ${c.total === 1 ? 'mentions' : 'mention'} one: ${esc(c.levels.map(l => `${l.level} (${l.count})`).join(', '))}. ${c.obtainable ? `${c.obtainable} ${c.obtainable === 1 ? 'says' : 'say'} you can get it after you’re hired. ` : ''}${c.active ? `${c.active} ${c.active === 1 ? 'needs' : 'need'} one you already have. ` : ''}` : 'None mention one. '}${c.citizenship ? `${c.citizenship} ${c.citizenship === 1 ? 'requires' : 'require'} U.S. citizenship.` : ''}</p>
      ${c.total ? clearanceHtml() : ''}`
      : '<p class="small">No listings on our board match these jobs right now. Try another kind of job, or check back: new listings come in every few hours.</p>'}
      ${undatedHtml()}
      <p class="small"><a href="/launch/jobs" data-link>Open the jobs board</a></p>
    </div>`;
  }

  // ---------------------------------------------------------------- actions
  root.addEventListener('change', e => {
    if (e.target.id !== 'rc-add' || !e.target.value) return;
    families = [...families, e.target.value].slice(0, MAX_FAMILIES);
    saveFamilies(); drawFor(); load();
    $('#rc-add')?.focus();
  });
  root.addEventListener('click', e => {
    const drop = e.target.closest('[data-drop]');
    if (drop) { families = families.filter(f => f !== drop.dataset.drop); saveFamilies(); drawFor(); load(); ($('[data-drop]') || $('#rc-add'))?.focus(); return; }
    const go = e.target.closest('[data-kind-go]');
    if (go) { root.querySelector(`[data-kind="${go.dataset.kindGo}"]`)?.click(); root.querySelector(`[data-kind="${go.dataset.kindGo}"]`)?.focus(); return; }
    const k = e.target.closest('[data-kind]');
    if (k) { kind = k.dataset.kind; root.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-pressed', String(b === k))); draw(); return; }
    const m = e.target.closest('[data-month]');
    if (m) { const key = m.dataset.month; open.has(key) ? open.delete(key) : open.add(key); draw(); $(`[data-month="${key}"]`)?.focus(); return; }
    if (e.target.closest('[data-ics]')) downloadText(datesIcs(shown().map(i => i.cal), { name: 'Recruiting calendar (TerpLaunch)' }), 'recruiting-calendar.ics', 'text/calendar');
  });

  drawFor();
  load();
}
