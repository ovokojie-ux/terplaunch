// Find it → Field explorer (E2). Two pages, one main thing each:
//   /find/fields       every field, as cards (sorted by your "About you" answers when you have them)
//   /find/fields/:id   one field: pick a subfield, see its UMD majors and the careers it leads to
// A career opens in a side sheet: what people do all day (O*NET), pay (BLS), how many people do it in
// the DC area, and who is hiring for it near campus on our jobs board right now. A major opens in a
// sheet too: what it is, where its graduates work (Census), and UMD graduates' earnings (Scorecard).
import { FIELDS, FIELDS_STATUS } from '/shared/data/fields.js';
import { rankFields } from '/shared/aboutYou.js';
import { currentProfile } from '../state/profile.js';
import { escapeHtml as esc } from '/shared/text.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { careerPanels, SOURCES_HTML } from '../ui/careerPanels.js';

const LEVEL = { strong: 'Strong fit', good: 'Good fit', some: 'Some fit' };
const money = n => `$${Math.round(n).toLocaleString('en-US')}`;
const tilt = i => ['-.35deg', '.3deg', '-.2deg', '.4deg'][i % 4];

async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
const fitFor = () => {
  const ranked = rankFields(currentProfile()?.find);
  return Object.fromEntries(ranked.map((r, i) => [r.id, { ...r, rank: i }]));
};
const draftNote = () => (FIELDS_STATUS.draft ? '<p class="small muted fx-draft">This map is a draft: we grouped UMD’s majors into fields by hand, and it’s waiting for review.</p>' : '');

// ------------------------------------------------------------------ the map
export function renderFields(main) {
  const fit = fitFor();
  const played = Object.keys(fit).length > 0;
  const list = [...FIELDS].sort((a, b) => (a.id === 'own-path') - (b.id === 'own-path') || (played ? (fit[a.id]?.rank ?? 99) - (fit[b.id]?.rank ?? 99) : 0));
  const majors = f => new Set(f.subfields.flatMap(s => s.majors)).size;
  main.innerHTML = `<div class="fx-page" data-fx>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Fields, subfields and careers</h1><span class="label">Every UMD major, by field</span></div>
    <p class="page-lede">Every UMD major sits in one of these fields. Open one to see its subfields, the majors in each, and the jobs people do with them.</p>
    ${played ? '<p class="fx-sorted"><span class="star">★</span> Sorted by your <a href="/find/about-you" data-link>About you</a> answers. Best fits first.</p>'
      : '<p class="fx-sorted muted">Play <a href="/find/about-you" data-link>About you</a> and we’ll put the fields that fit you first.</p>'}
    <div class="fx-grid">${list.map((f, i) => `<a class="card fx-field" href="/find/fields/${f.id}" data-link style="--r:${tilt(i)}">
      <span class="fx-field-top"><b class="t-head3">${esc(f.name)}</b>${fit[f.id] ? `<span class="chip fx-fit fx-${fit[f.id].level}">${LEVEL[fit[f.id].level]}</span>` : ''}</span>
      <span class="fx-study">${esc(f.study)}</span>
      <span class="label fx-count">${f.subfields.length} subfield${f.subfields.length === 1 ? '' : 's'} · ${majors(f)} major${majors(f) === 1 ? '' : 's'}</span>
    </a>`).join('')}</div>
    ${draftNote()}
  </div>`;
}

// ------------------------------------------------------------------ one field
let lastSub = {}; // which subfield was open in each field, kept while you move around the site

export function renderField(main, id) {
  const f = FIELDS.find(x => x.id === id);
  if (!f) {
    main.innerHTML = `<div class="empty"><p>We don’t have a field called “${esc(id)}”.</p><a class="btn small" href="/find/fields" data-link>See every field</a></div>`;
    return;
  }
  const fit = fitFor()[f.id];
  let sub = f.subfields.find(s => s.id === lastSub[f.id]) || f.subfields[0];
  let detail = null; // /api/fields/:id, with major summaries and pay

  main.innerHTML = `<div class="fx-page" data-fx>
    <p class="fx-crumb"><a href="/find/fields" data-link>← All fields</a></p>
    <div class="page-head"><h1 class="t-head" tabindex="-1">${esc(f.name)}</h1>${fit ? `<span class="chip fx-fit fx-${fit.level}">${LEVEL[fit.level]} for you</span>` : '<span class="label">Field</span>'}
      <span class="fx-head-more">${popButton('fx-more', 'More', { align: 'right' })}</span></div>
    <p class="page-lede"><b>What you’d study:</b> ${esc(f.study)}<br><b>What people do:</b> ${esc(f.work)}</p>
    ${f.subfields.length > 1 ? `<div class="choice-row fx-subs" role="group" aria-label="Subfields">${f.subfields.map(s => `<button type="button" class="choice-chip" data-sub="${s.id}" aria-pressed="${s.id === sub.id}">${esc(s.name)}</button>`).join('')}</div>` : ''}
    <div data-sub-body></div>
    ${draftNote()}
  </div>`;
  const root = main.querySelector('[data-fx]');
  const body = root.querySelector('[data-sub-body]');

  function drawSub() {
    const d = detail?.subfields.find(s => s.id === sub.id);
    const majors = d ? d.majors : sub.majors.map(id => ({ id, name: id }));
    const careers = d?.careers || [];
    body.innerHTML = `<section class="fx-sub" aria-labelledby="fx-sub-h">
      <div class="card fx-sub-card" style="--r:-.25deg"><span class="tape"></span><div class="body">
        <h2 class="t-head2" id="fx-sub-h">${esc(sub.name)}</h2>
        <p><b>What you’d study:</b> ${esc(sub.study)}</p>
        <p><b>What people do:</b> ${esc(sub.work)}</p>
      </div></div>
      <div class="fx-cols">
        <div>
          <h3 class="t-head3">UMD majors <span class="muted fx-n">${majors.length}</span></h3>
          <ul class="fx-list">${majors.map(m => `<li><button type="button" class="fx-item" data-major="${esc(m.id)}">
            <span class="fx-item-name">${esc(m.name)}${m.lep ? ' <span class="chip fx-lep">Limited Enrollment</span>' : ''}</span>
            ${m.summary ? `<span class="fx-item-sub">${esc(m.summary)}</span>` : ''}</button></li>`).join('') || '<li class="muted">No UMD majors listed yet.</li>'}</ul>
        </div>
        <div>
          <h3 class="t-head3">Careers <span class="muted fx-n">${detail ? careers.length : ''}</span></h3>
          ${!detail ? '<p class="muted" data-loading>Loading…</p>' : careers.length ? `<ul class="fx-list">${careers.map(c => `<li><button type="button" class="fx-item" data-career="${esc(c.code)}">
            <span class="fx-item-name">${esc(c.title)}</span>
            <span class="fx-item-sub">${[c.medianPay?.annual ? `Typical pay ${money(c.medianPay.annual)}` : c.medianPay?.hourly ? `Typical pay $${c.medianPay.hourly.toFixed(2)}/hr` : '', c.education ? `Usually: ${c.education.toLowerCase()}` : ''].filter(Boolean).map(esc).join(' · ')}</span></button></li>`).join('')}</ul>`
            : '<p class="muted">Careers depend on the plan you design.</p>'}
        </div>
      </div>
    </section>`;
  }

  const { openCareer, openMajor } = careerPanels();
  const aboutSheet = sheet({ title: 'Where this comes from', kicker: 'Sources' });
  aboutSheet.body.innerHTML = `<p><b>Fields and subfields:</b> our own grouping of UMD’s majors (a draft, waiting for review).</p>${SOURCES_HTML}`;

  root.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.sub) {
      sub = f.subfields.find(s => s.id === t.dataset.sub) || sub;
      lastSub[f.id] = sub.id;
      root.querySelectorAll('[data-sub]').forEach(b => b.setAttribute('aria-pressed', String(b === t)));
      drawSub();
    } else if (t.dataset.career) openCareer(t.dataset.career, t);
    else if (t.dataset.major) openMajor(t.dataset.major, t);
  });

  const played = () => !!currentProfile()?.find?.doneAt;
  bindPop(root, 'fx-more', () => [
    { label: 'Where this comes from', sub: 'O*NET, BLS, Census, College Scorecard', act: () => aboutSheet.open(root.querySelector('[data-pop="fx-more"]')) },
    { label: 'About you', sub: played() ? 'See the fields that fit you' : 'Find the fields that fit you', href: '/find/about-you' },
    { label: 'All fields', href: '/find/fields' },
  ]);

  drawSub();
  getJson(`/api/fields/${encodeURIComponent(f.id)}`).then(d => { detail = d; if (root.isConnected) drawSub(); })
    .catch(err => { const l = body.querySelector('[data-loading]'); if (l) l.textContent = err.message; });
}
