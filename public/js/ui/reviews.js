// TerpLaunch reviews of a class (and the professor who taught it), in an index-card dialog.
// Read: anyone. Write, edit, delete: signed in (one review per class + professor). Report: anyone.
// Reviews are anonymous: no names, not even for moderators. Outside ratings come from PlanetTerp only.
import { openModal, closeModal } from './modal.js';
import { toast } from './toast.js';
import { openSignIn } from './signin.js';
import { escapeHtml as esc } from '/shared/text.js';

async function call(url, { method = 'GET', body } = {}) {
  const res = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { status: res.status });
  return data;
}

export const stars = (n, label = true) => {
  const r = Math.round(n * 2) / 2;
  const full = Math.floor(r), half = r % 1 ? 1 : 0;
  return `<span class="rv-stars"${label ? ` role="img" aria-label="${n} out of 5"` : ' aria-hidden="true"'}>${'★'.repeat(full)}${half ? '<span class="half">★</span>' : ''}<span class="off">${'★'.repeat(5 - full - half)}</span></span>`;
};

// The semesters someone could have taken a class in: this one and the past four years.
function recentTerms() {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const list = [];
  const seasons = [['Winter', 0], ['Spring', 1], ['Summer', 5], ['Fall', 8]];
  for (let yr = y; yr >= y - 4; yr--) for (const [name, start] of [...seasons].reverse()) if (yr < y || start <= m) list.push(`${name} ${yr}`);
  return list;
}
const when = ym => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/**
 * openReviews({ course, title?, professor?, planetTerp? })  reviews of a class, optionally one professor's
 * openReviews({ professor, planetTerp? })                   one professor, across their classes (read only)
 * onChange() runs after you write, edit or delete, so the page can refresh its counts.
 */
export function openReviews({ course = '', title = '', professor = '', planetTerp = '', write = false, onChange } = {}) {
  let data = null;
  let filter = professor;
  const heading = course ? `Reviews · ${course}` : `Reviews · ${professor}`;
  const box = openModal(`<div class="head"><span class="label">${esc(heading)}</span><button type="button" class="btn small line" data-close>Close</button></div>
    <div class="body rv" data-rv><p class="muted">Loading…</p></div>`, { label: heading });
  box.classList.add('rv-modal');
  const body = box.querySelector('[data-rv]');

  async function load() {
    const q = new URLSearchParams({ ...(course ? { course } : {}), ...(filter ? { professor: filter } : {}) });
    try { data = await call(`/api/reviews?${q}`); } catch (e) { body.innerHTML = `<p>${esc(e.message)}</p>`; return; }
    if (write) { write = false; form(); } else list();
  }

  function list() {
    const s = data.summary;
    // With one professor picked, the button edits your review of them; otherwise it starts a new one
    // (your own reviews have their own Edit links).
    const mine = filter ? data.items.find(r => r.mine && r.professor === filter) : null;
    body.innerHTML = `
      ${title ? `<p class="rv-title">${esc(title)}</p>` : ''}
      <div class="rv-sum">${s.count
        ? `${stars(s.rating)} <b>${s.rating.toFixed(1)}</b> <span class="muted">from ${s.count} TerpLaunch review${s.count === 1 ? '' : 's'}${s.difficulty ? ` · difficulty ${s.difficulty.toFixed(1)} of 5` : ''}</span>`
        : `<span class="muted">No TerpLaunch reviews${filter ? ` of ${esc(filter)}` : ''} yet.${course ? ' Took it? Yours could be the first.' : ''}</span>`}</div>
      <div class="row rv-tools">
        ${course && data.professorsTaught.length ? `<label class="field rv-filter"><span class="label">Professor</span><select class="blank" data-filter><option value="">Everyone</option>${data.professorsTaught.map(n => `<option ${n === filter ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
        ${course ? `<button type="button" class="btn small" data-write>${mine ? 'Edit your review' : 'Write a review'}</button>` : ''}
      </div>
      ${data.items.length ? `<ul class="rv-list">${data.items.map(item).join('')}</ul>` : ''}
      <p class="muted rv-fine">Written by UMD students on TerpLaunch. Anonymous: nobody can see who wrote a review. ${planetTerp ? `More reviews on <a href="${esc(planetTerp)}" target="_blank" rel="noopener">PlanetTerp ↗</a>, a student-run site.` : ''}</p>`;
  }

  const item = r => `<li class="rv-item${r.status ? ' held' : ''}" data-id="${r.id}">
      <div class="rv-meta">${stars(r.rating)}${r.professor ? ` <b>${esc(r.professor)}</b>` : ''}${!course ? ` <span class="code">${esc(r.course)}</span>` : ''}
        <span class="muted">${[r.term, r.grade ? `grade ${r.grade}` : '', r.difficulty ? `difficulty ${r.difficulty}/5` : ''].filter(Boolean).map(esc).join(' · ')}</span></div>
      ${r.status ? `<p class="rv-held">${r.status === 'hidden' ? 'Hidden for now: people reported it, and a moderator will look at it.' : 'A moderator removed this review.'} Only you can see it.</p>` : ''}
      <p class="rv-body">${esc(r.body)}</p>
      <div class="rv-foot"><span class="muted">${r.mine ? 'Your review · ' : ''}${esc(when(r.date))}${r.edited ? ' · edited' : ''}</span>
        ${r.mine ? (r.status === 'removed' ? '' : `<button type="button" class="linkish" data-edit="${r.id}">Edit</button> <button type="button" class="linkish" data-del="${r.id}">Delete</button>`)
          : `<button type="button" class="linkish rv-report" data-report="${r.id}">Report</button>`}</div>
    </li>`;

  function form(existing = filter ? data.items.find(r => r.mine && r.professor === filter) : null) {
    if (!data.signedIn) {
      body.innerHTML = `<p>Sign in to write a review. It keeps things fair: one review per person for each class and professor. Reviews are anonymous: your name and email never show, not even to moderators.</p>
        <div class="row"><button type="button" class="btn" data-signin>Sign in</button><button type="button" class="btn line" data-back>Back to reviews</button></div>`;
      return;
    }
    const x = existing || { professor: filter, term: '', rating: 0, difficulty: null, grade: '', body: '' };
    const scale = (name, val, labels) => `<div class="rv-scale" role="radiogroup" aria-label="${esc(labels[0])}">${[1, 2, 3, 4, 5].map(n => `<label class="rv-pt"><input type="radio" name="${name}" value="${n}" ${+val === n ? 'checked' : ''}><span>${name === 'rating' ? '★' : n}</span><span class="sr-only">${n} ${labels[1]}</span></label>`).join('')}</div>`;
    body.innerHTML = `<form class="rv-form" novalidate>
      <p class="rv-title">${existing ? 'Edit your review' : 'Your review'} of <b>${esc(course)}</b>${title ? ` · ${esc(title)}` : ''}</p>
      <div class="rv-grid">
        <label class="field"><span class="label">Professor</span><select class="blank" name="professor" ${existing ? 'disabled' : ''}><option value="">Not about one professor</option>${data.professorsTaught.map(n => `<option ${n === x.professor ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="field"><span class="label">When you took it</span><select class="blank" name="term"><option value="">Rather not say</option>${recentTerms().map(t => `<option ${t === x.term ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="field"><span class="label">Grade (optional)</span><select class="blank" name="grade"><option value="">Rather not say</option>${data.grades.map(g => `<option ${g === x.grade ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
      </div>
      <fieldset class="rv-fs"><legend class="label">Overall</legend>${scale('rating', x.rating, ['Overall rating', 'stars'])}</fieldset>
      <fieldset class="rv-fs"><legend class="label">How hard (1 easy, 5 very hard; optional)</legend>${scale('difficulty', x.difficulty, ['Difficulty', 'of 5'])}</fieldset>
      <label class="field"><span class="label">What should someone know before taking it?</span>
        <textarea class="blank rv-text" name="body" rows="6" maxlength="${data.limits.maxChars}" placeholder="How the class is run, the workload, exams and projects, and tips for doing well.">${esc(x.body)}</textarea></label>
      <p class="muted rv-count" data-count></p>
      <div class="rv-rules"><b>Guidelines.</b> Write about the class and the teaching, from your own experience. No insults, nothing about someone’s looks or private life, no names of other students, no links or contact details. Don’t sign it: reviews are anonymous. In a small class, the semester and grade can hint at who you are, so leave them blank if you like. Reviews that break these are removed. One review per class and professor; you can edit it any time.</div>
      <label class="check"><input type="checkbox" name="agree"><span class="box"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 L11 24 L27 2" stroke-width="4" fill="none" stroke-linecap="round"/></svg></span><span>I took this class, and my review follows the guidelines.</span></label>
      <div class="row"><button class="btn">${existing ? 'Save changes' : 'Post my review'}</button><button type="button" class="btn line" data-back>Cancel</button><span class="form-error" role="alert" data-err></span></div>
    </form>`;
    const f = body.querySelector('form');
    const count = () => { const n = f.body.value.trim().length; body.querySelector('[data-count]').textContent = n < data.limits.minChars ? `${data.limits.minChars - n} more characters to go` : `${n} of ${data.limits.maxChars}`; };
    f.body.addEventListener('input', count);
    count();
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const err = body.querySelector('[data-err]');
      if (!f.rating.value) { err.textContent = 'Pick 1 to 5 stars.'; return; }
      if (!f.agree.checked) { err.textContent = 'Tick the box to agree to the guidelines.'; return; }
      err.textContent = 'Posting…';
      try {
        const r = await call('/api/reviews', { method: 'POST', body: {
          course, professor: existing ? existing.professor || '' : f.professor.value, term: f.term.value, grade: f.grade.value,
          rating: +f.rating.value, difficulty: f.difficulty.value ? +f.difficulty.value : null, body: f.body.value, agree: true,
        } });
        toast(r.updated ? 'Your review is updated.' : 'Thanks! Your review is up.');
        onChange?.();
        await load();
      } catch (e2) {
        if (e2.status === 401) { data.signedIn = false; form(); return; }
        err.textContent = e2.message;
      }
    });
  }

  function report(id) {
    const li = body.querySelector(`[data-id="${id}"]`);
    li.querySelector('.rv-foot').insertAdjacentHTML('afterend', `<form class="rv-report-form"><span class="label">What’s wrong with it?</span>
      ${Object.entries(data.reasons).map(([k, t]) => `<label class="rv-reason"><input type="radio" name="reason" value="${k}"> ${esc(t)}</label>`).join('')}
      <div class="row"><button class="btn small">Report it</button><button type="button" class="linkish" data-cancel-report>Cancel</button><span class="form-error" role="alert"></span></div></form>`);
    li.querySelector('[data-report]').hidden = true;
    const f = li.querySelector('.rv-report-form');
    f.querySelector('[data-cancel-report]').addEventListener('click', () => { f.remove(); li.querySelector('[data-report]').hidden = false; });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const reason = f.reason.value;
      if (!reason) { f.querySelector('.form-error').textContent = 'Pick a reason.'; return; }
      try {
        await call(`/api/reviews/${id}/report`, { method: 'POST', body: { reason } });
        f.outerHTML = '<p class="muted rv-thanks">Thanks. A moderator will look at it. Reviews with several reports are hidden until then.</p>';
      } catch (e2) { f.querySelector('.form-error').textContent = e2.message; }
    });
  }

  body.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('[data-write]')) form();
    else if (t.closest('[data-back]')) list();
    else if (t.closest('[data-edit]')) form(data.items.find(r => r.id === +t.closest('[data-edit]').dataset.edit));
    else if (t.closest('[data-report]')) report(+t.closest('[data-report]').dataset.report);
    else if (t.closest('[data-signin]')) openSignIn({ onSignedIn: () => openReviews({ course, title, professor: filter, planetTerp, write: true, onChange }) });
    else if (t.closest('[data-del]')) {
      const id = +t.closest('[data-del]').dataset.del;
      const btn = t.closest('[data-del]');
      if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Delete for good?'; return; }
      try { await call(`/api/reviews/${id}`, { method: 'DELETE' }); toast('Your review is deleted.'); onChange?.(); await load(); } catch (e2) { toast(e2.message); }
    }
  });
  body.addEventListener('change', e => { if (e.target.matches('[data-filter]')) { filter = e.target.value; load(); } });
  load();
  return { close: closeModal };
}
