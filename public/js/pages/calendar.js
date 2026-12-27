// Plan it → Campus calendar (/plan/calendar), the old Events page. One main thing: upcoming events by
// day, with filters as chips. Submitting an event sits in the More menu.
import { findMajor } from '/shared/umd.js';
import { eventRelevance } from '/shared/recommend.js';
import { keywordScorer } from '/shared/search.js';
import { isOngoing } from '/shared/countdown.js';
import { store, api, jobProfile, loadEvents, getMeta } from '../state/launch.js';
import { esc, timeAgo, fmtDate, TAG_LABELS, eventCard, eventReminder, openReminder } from '../ui/launch.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { openModal, closeModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';

export async function renderCalendar(main) {
  const p = jobProfile() || {};
  const major = findMajor(p.majorId);
  const fams = p.families?.length ? p.families : major?.roleFamilies || [];
  const active = new Set();
  let forMe = !!jobProfile();
  let q = '';
  main.innerHTML = `<div class="lj-page">
    <div class="page-head"><h1 class="t-head" tabindex="-1">Campus calendar</h1><span class="label">Clubs, departments, and career events</span></div>
    <p class="lj-counts muted" data-fresh></p>
    <form class="lj-bar" role="search" data-search>
      <label class="field lj-q"><span class="label">Search by topic, club or place</span><input class="blank" type="search" name="q" placeholder="Try accounting, sales, research, free food…" autocomplete="off"></label>
      <div class="row lj-actions">${popButton('more', 'More', { cls: 'btn line', align: 'right' })}</div>
    </form>
    <p class="small muted ev-hint" data-hint aria-live="polite"></p>
    <div class="choice-row ev-tags" data-tags></div>
    <div data-list><p class="muted">Loading events…</p></div>
  </div>`;
  const root = main.querySelector('.lj-page');
  bindPop(root, 'more', () => [
    { label: 'Submit an event', sub: 'For clubs that post mostly on Instagram or flyers. A moderator checks it first.', act: openSubmitEvent },
    { label: 'Clubs and offices', sub: 'Every club and campus office, sorted for you.', href: '/plan/clubs' },
  ]);

  let data;
  try { data = await loadEvents(true); }
  catch (e) { root.querySelector('[data-list]').innerHTML = `<div class="card empty"><p>${esc(e.message)}</p></div>`; return; }
  if (!root.isConnected) return;
  getMeta().then(m => {
    const tl = m?.sources?.find(s => s.source === 'terplink');
    root.querySelector('[data-fresh]').innerHTML = `<b>${data.total}</b> upcoming events${m?.counts?.eventsUpdatedAt ? ` · updated ${timeAgo(m.counts.eventsUpdatedAt)}` : ''}${tl && !tl.ok ? ' · <span class="due">the last TerpLink update failed</span>' : ''}`;
  });

  // How well each event fits the student: worked out once per visit, not on every tap.
  const rels = new Map();
  const relOf = e => {
    if (!rels.has(e)) rels.set(e, eventRelevance(e, { families: fams, missingSkills: store.resume?.missing || [], majorName: major?.name }));
    return rels.get(e);
  };
  const draw = () => {
    root.querySelector('[data-tags]').innerHTML = (jobProfile() ? `<button type="button" class="choice-chip" data-forme aria-pressed="${forMe}">Picked for me</button>` : '')
      + Object.entries(data.tags).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<button type="button" class="choice-chip" data-tag="${esc(t)}" aria-pressed="${active.has(t)}">${esc(TAG_LABELS[t] || t)} <span class="muted">${n}</span></button>`).join('');
    let items = data.items.map(e => ({ e, rel: relOf(e) }));
    if (active.size) items = items.filter(x => [...active].every(t => x.e.tags.includes(t)));
    if (q) {
      // Topic search (asked Dec 11): "computer science" also finds hackathons and coding nights, "free food"
      // finds pizza. Best matches first, each saying why it matched; "accounting or sales" finds either.
      const score = keywordScorer(q);
      items = items.map(x => ({ ...x, hit: score({ title: x.e.name, org: x.e.organization, tags: [...(x.e.categories || []), ...x.e.tags.map(t => TAG_LABELS[t] || t)].join(' · '), body: `${x.e.description || ''} ${x.e.location || ''}` }) }))
        .filter(x => x.hit.score > 0)
        .sort((a, b) => b.hit.score - a.hit.score || new Date(a.e.startsAt) - new Date(b.e.startsAt));
    }
    root.querySelector('[data-hint]').textContent = q ? `${items.length} event${items.length === 1 ? ' matches' : 's match'} “${q}”, best matches first.` : 'Results update as you type. Search a topic, like coding, free food or mental health. Use “or” for more than one: accounting or sales.';
    if (forMe) items = items.filter(x => x.rel.score > 0);
    const list = root.querySelector('[data-list]');
    if (!items.length) { list.innerHTML = `<div class="card empty"><p>${!data.total ? 'No upcoming events have been loaded yet.' : q ? `No upcoming events match “${esc(q)}”. Try a broader word, or “or” for more than one topic.` : 'No events match. Try turning off a filter.'}</p></div>`; return; }
    if (q) { list.innerHTML = `<div class="lj-list">${items.map(x => eventCard(x.e, { why: [`Matches because ${x.hit.why}.`] })).join('')}</div>`; return; }
    // Semester-long club programs that started weeks ago would otherwise sit at the top under an old date;
    // they go in their own folded list at the bottom so this week's events come first.
    const ongoing = items.filter(x => isOngoing(x.e.startsAt, x.e.endsAt));
    items = items.filter(x => !isOngoing(x.e.startsAt, x.e.endsAt));
    const byDay = new Map();
    for (const x of items) { const k = new Date(x.e.startsAt).toDateString(); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(x); }
    const today = new Date().toDateString(), tomorrow = new Date(Date.now() + 86400000).toDateString();
    list.innerHTML = [...byDay.entries()].map(([k, xs]) => `<section class="ev-day"><h2 class="ev-dayhead"><span class="t-head3">${k === today ? 'Today' : k === tomorrow ? 'Tomorrow' : fmtDate(xs[0].e.startsAt, { weekday: 'long' })}</span> <span class="label">${fmtDate(xs[0].e.startsAt, { month: 'long', day: 'numeric' })}</span></h2>
      <div class="lj-list">${xs.map(x => eventCard(x.e, forMe ? x.rel : null)).join('')}</div></section>`).join('')
      + (ongoing.length ? `<details class="ev-ongoing"><summary><span class="t-head3">Running now</span> <span class="label">${ongoing.length} ongoing club program${ongoing.length === 1 ? '' : 's'}</span></summary>
        <div class="lj-list">${ongoing.map(x => eventCard(x.e, forMe ? x.rel : null)).join('')}</div></details>` : '');
  };
  draw();
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-tag]');
    if (t) { const v = t.dataset.tag; active.has(v) ? active.delete(v) : active.add(v); draw(); return; }
    if (e.target.closest('[data-forme]')) { forMe = !forMe; draw(); return; }
    const r = e.target.closest('[data-remind]');
    if (r) openReminder(eventReminder(data.items.find(x => x.id === r.dataset.remind)));
  });
  const form = root.querySelector('[data-search]');
  let typing;
  form.addEventListener('submit', e => e.preventDefault());
  form.elements.q.addEventListener('input', e => { clearTimeout(typing); typing = setTimeout(() => { q = e.target.value.trim(); draw(); }, 120); });
}

function openSubmitEvent() {
  openModal(`<div class="head"><span class="label">Submit an event</span><button type="button" class="btn small line" data-close>Close</button></div>
    <form class="modal-body">
      <p class="muted">Run a UMD club or office that posts events mostly on Instagram or flyers? Send them here. A moderator checks each one before it’s listed. Events already on TerpLink show up on their own.</p>
      <label class="field"><span class="label">Event name</span><input class="blank" name="name" required maxlength="200"></label>
      <label class="field"><span class="label">Club or office</span><input class="blank" name="organization" required maxlength="200"></label>
      <div class="lj-two"><label class="field"><span class="label">Starts</span><input class="blank" type="datetime-local" name="startsAt" required></label><label class="field"><span class="label">Ends</span><input class="blank" type="datetime-local" name="endsAt"></label></div>
      <label class="field"><span class="label">Where</span><input class="blank" name="location" maxlength="200" placeholder="Building and room"></label>
      <label class="field"><span class="label">Link (Instagram post, RSVP, or website)</span><input class="blank" type="url" name="url" placeholder="https://"></label>
      <label class="field"><span class="label">Description</span><textarea class="blank lj-paste" name="description" maxlength="4000" rows="4"></textarea></label>
      <label class="field"><span class="label">Your email, if the moderator has a question</span><input class="blank" type="email" name="submitterEmail" maxlength="200"></label>
      <button class="btn">Send for review</button>
    </form>`, {
    label: 'Submit an event',
    onMount: m => m.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target.elements;
      try {
        const r = await api('/events/submit', { method: 'POST', body: { name: f.name.value, organization: f.organization.value, startsAt: new Date(f.startsAt.value).toISOString(), endsAt: f.endsAt.value ? new Date(f.endsAt.value).toISOString() : null, location: f.location.value, url: f.url.value, description: f.description.value, submitterEmail: f.submitterEmail.value } });
        closeModal(); toast(r.message, { ms: 3200 });
      } catch (err) { toast(err.message, { ms: 3200 }); }
    }),
  });
}
