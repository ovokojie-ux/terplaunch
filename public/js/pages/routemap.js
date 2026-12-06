// Find it → Route map (S1). Majors are subway lines; the careers each one leads to are its stations.
// A career two or three majors lead to is a transfer station: the lines meet there. Up to three lines, so
// every pair of line colors stays easy to tell apart, also for color-blind readers; each line has a letter too.
// Data: O*NET's program-to-job crosswalk (which jobs a field of study leads to) and BLS pay, via /api/route-map.
import { escapeHtml as esc } from '/shared/text.js';
import { layoutRoutes } from '/shared/routeLayout.js';
import { findMajor, MAJOR_BY_ID } from '/shared/umd.js';
import { currentProfile } from '../state/profile.js';
import { dreamJob, setDreamJob } from '../state/dreamJob.js';
import { majorSelect } from '../ui/fields.js';
import { enhance } from '../ui/dropdown.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { toast } from '../ui/toast.js';
import { setComparePicks } from './compare.js';

const MAX = 3;
const LETTERS = ['A', 'B', 'C'];
const EXAMPLE = ['computer-science', 'information-science', 'mathematics'];
const money = n => (n ? `$${Math.round(n / 1000)}k` : null);
const short = (t, n = 23) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
const json = async url => { const r = await fetch(url); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Couldn’t load the map. Try again.'); return d; };

/** The SVG: lines, then stations on top, labels tilted so long job names don't run into each other. */
function mapSvg(data, L, dreamCode) {
  const lineIdx = new Map(data.lines.map((l, i) => [l.id, i]));
  const lines = L.lines.map((l, i) => `<path class="rm-line l${i}" d="${l.path}"/>`).join('');
  const names = L.lines.map((l, i) => {
    const [bx, y] = l.start, x = bx + 26;
    const name = data.lines[i].name;
    return `<g class="rm-name"><circle class="rm-badge l${i}" cx="${x - 26}" cy="${y}" r="11"/><text class="rm-letter" x="${x - 26}" y="${y + 4.5}">${LETTERS[i]}</text>
      <text class="rm-lname" x="${x - 44}" y="${y + 4.5}">${esc(short(name, 24))}<title>${esc(name)}</title></text></g>`;
  }).join('');
  const stations = L.stations.map(s => {
    const st = data.stations[s.code];
    const dream = s.code === dreamCode;
    const top = s.y + s.span[0];
    const mark = s.shared
      ? `<rect class="rm-transfer" x="${s.x - 9}" y="${top - 9}" width="18" height="${s.span[1] - s.span[0] + 18}" rx="9"/>`
      : `<circle class="rm-stop l${lineIdx.get(s.lines[0])}" cx="${s.x}" cy="${s.y}" r="7.5"/>`;
    const lines = s.lines.map(id => data.lines[lineIdx.get(id)].name).join(', ');
    const label = `${st.title}. ${s.shared ? `Transfer: ${lines}` : lines}${st.medianPay ? `. Median pay ${money(st.medianPay.annual)}` : ''}${dream ? '. Your dream job' : ''}`;
    return `<g class="rm-station${s.shared ? ' shared' : ''}${dream ? ' dream' : ''}" data-code="${esc(s.code)}" tabindex="0" role="button" aria-label="${esc(label)}">
      <circle class="rm-hit" cx="${s.x}" cy="${s.y}" r="18"/>${mark}
      <text class="rm-label" transform="translate(${s.x + 3} ${top - 15}) rotate(-50)">${dream ? '★ ' : ''}${esc(short(st.title))}</text></g>`;
  }).join('');
  return `<svg class="rm-svg" viewBox="0 0 ${L.width} ${L.height}" width="${L.width}" height="${L.height}" role="group" aria-label="Route map: ${esc(data.lines.map(l => l.name).join(', '))}">${lines}${names}${stations}</svg>`;
}

export async function renderRouteMap(main) {
  const params = new URLSearchParams(location.search);
  const p = currentProfile() || {};
  const myMajor = findMajor(p.school?.majorIds?.[0])?.id || null;
  let ids = (params.get('m') || '').split(',').filter(id => MAJOR_BY_ID[id]).slice(0, MAX);
  let why = '';
  main.innerHTML = `<div class="rm-page" data-rm>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Route map</h1><span class="label">Majors are lines · careers are stations</span>
      <span class="rm-head-more">${popButton('rm-more', 'More', { align: 'right' })}</span></div>
    <p class="page-lede">Each UMD major is a line; its stops are the jobs it leads to. Where lines meet, those majors lead to the same job, so you can switch lines there. Tap a station for pay and to make it your dream job.</p>
    <div data-body><p class="muted">Loading…</p></div>
  </div>`;
  const root = main.querySelector('[data-rm]');
  const body = root.querySelector('[data-body]');
  const info = sheet({ title: 'Career', kicker: 'Station', className: 'fx-sheet' });
  const how = sheet({ title: 'How the map is made', kicker: 'Route map', className: 'fx-sheet' });
  let data = null;

  try {
    if (!ids.length && myMajor) {
      // Your major, plus the two majors that lead to the most of the same jobs.
      const first = await json(`/api/route-map?majors=${myMajor}`);
      ids = [myMajor, ...first.neighbors.slice(0, MAX - 1).map(n => n.id)];
      why = `Your major, ${esc(MAJOR_BY_ID[myMajor].name)}, and the two majors that lead to the most of the same jobs.`;
    } else if (!ids.length) {
      ids = EXAMPLE;
      why = 'An example to start with. Swap in your own majors below.';
    }
  } catch { ids = myMajor ? [myMajor] : EXAMPLE; }

  how.body.innerHTML = `<ul class="rd-how">
    <li><b>Lines and stations:</b> which jobs a major leads to comes from O*NET’s crosswalk from fields of study to jobs (<a href="https://www.onetcenter.org/crosswalks.html" target="_blank" rel="noopener">O*NET crosswalks ↗</a>), the same list as each major’s Careers page.</li>
    <li><b>Which stations show:</b> every job two or more of your lines share (up to 8), then each line’s six most common other jobs, by how many people hold them in the U.S. (BLS). The rest are listed under the map.</li>
    <li><b>Pay</b> is the U.S. median from the Bureau of Labor Statistics.</li>
    <li>Up to three lines, so every pair of colors is easy to tell apart, including for color-blind readers. Each line also has a letter.</li>
    <li>It shows where a major <em>can</em> lead, not the only places. Plenty of people work outside their major’s list.</li></ul>`;
  bindPop(root, 'rm-more', () => [
    { label: 'How the map is made', act: () => how.open() },
    { label: 'Copy a link to this map', act: async () => { try { await navigator.clipboard.writeText(location.href); toast('Link copied'); } catch { toast('Couldn’t copy. Copy the address bar instead.'); } } },
    { label: 'Compare these majors', act: () => { setComparePicks(ids); const a = Object.assign(document.createElement('a'), { href: '/find/compare' }); a.dataset.link = ''; root.append(a); a.click(); a.remove(); } },
  ]);

  async function load() {
    const url = new URL(location.href);
    url.searchParams.set('m', ids.join(','));
    history.replaceState(history.state, '', url);
    body.innerHTML = '<p class="muted">Loading…</p>';
    try { data = await json(`/api/route-map?majors=${ids.join(',')}`); }
    catch (e) { body.innerHTML = `<p class="form-error">${esc(e.message)}</p>`; return; }
    if (!root.isConnected) return;
    ids = data.lines.map(l => l.id);
    draw();
  }

  function draw() {
    const L = layoutRoutes(data.lines, data.stations);
    const dream = dreamJob();
    const shared = L.stations.filter(s => s.shared).length;
    body.innerHTML = `
      <div class="rm-controls">
        <ul class="rm-chips" aria-label="Lines on the map">${data.lines.map((l, i) => `<li class="rm-chip"><span class="rm-key l${i}" aria-hidden="true">${LETTERS[i]}</span><span>${esc(l.name)}${l.id === myMajor ? ' <span class="small muted">(your major)</span>' : ''}</span>${data.lines.length > 1 ? `<button type="button" class="linkish small" data-drop="${esc(l.id)}" aria-label="Remove ${esc(l.name)}">Remove</button>` : ''}</li>`).join('')}</ul>
        ${data.lines.length < MAX ? `<label class="field rm-add"><span class="label">Add a line</span>${majorSelect({ name: 'rm-add', id: 'rm-add', placeholder: 'Add a major…' })}</label>` : '<p class="small muted rm-full">Three lines is the most. Remove one to add another.</p>'}
      </div>
      ${why ? `<p class="small muted rm-why">${why}</p>` : ''}
      <div class="card rm-card"><div class="rm-scroll" tabindex="0" aria-label="Route map, scrolls sideways">${mapSvg(data, L, dream?.code)}<div class="rm-tip" role="status" hidden></div></div>
        <p class="small muted rm-key-note"><span class="rm-key-t" aria-hidden="true"></span> Transfer station, a job two or more of these majors lead to${shared ? `: ${data.sharedTotal > shared ? `${shared} of ${data.sharedTotal} shown, the most common first` : `${shared}`}` : '. These majors don’t share any'}. ${dream && L.stations.some(x => x.code === dream.code) ? '★ Your dream job.' : ''}</p></div>
      <div class="rm-below">
        ${data.neighbors.length ? `<section class="sticky rm-next" style="--r:-.6deg"><span class="tape"></span><span class="label">Majors that share jobs with ${esc(data.lines[0].name)}</span>
          <ul class="rm-nb">${data.neighbors.map(n => `<li><button type="button" class="linkish" data-add="${esc(n.id)}">${esc(n.name)}</button> <span class="small">${n.shared} shared job${n.shared === 1 ? '' : 's'}</span></li>`).join('')}</ul>
          <p class="small">${data.lines.length >= MAX ? 'Adding one swaps out the last line.' : 'Tap one to add it as a line.'}</p></section>` : ''}
        <details class="rm-list"><summary>Every station, line by line</summary>
          ${data.lines.map((l, i) => `<h3 class="t-head3"><span class="rm-key l${i}" aria-hidden="true">${LETTERS[i]}</span> ${esc(l.name)} <span class="small muted">${l.total} job${l.total === 1 ? '' : 's'}</span></h3>
            <ul>${l.stops.map(c => `<li><button type="button" class="linkish" data-open="${esc(c)}">${esc(data.stations[c].title)}</button>${data.stations[c].lines.length > 1 ? ' <span class="small muted">(transfer)</span>' : ''}</li>`).join('')}
            ${l.more.length ? `<li class="muted small">Also: ${l.more.map(m => esc(m.title)).join(' · ')}</li>` : ''}</ul>`).join('')}
        </details>
      </div>`;
    const sel = body.querySelector('#rm-add');
    if (sel) { enhance(sel); sel.addEventListener('change', () => { if (sel.value && !ids.includes(sel.value)) { ids = [...ids, sel.value].slice(0, MAX); why = ''; load(); } }); }
    // Start the scroll where the lines meet on narrow screens.
    // Fit the map to the card when it nearly fits; otherwise it scrolls sideways, starting where the lines meet.
    const sc = body.querySelector('.rm-scroll'), svg = sc.querySelector('svg');
    if (sc.clientWidth >= L.width * 0.72) { svg.style.width = `${Math.min(L.width, sc.clientWidth - 8)}px`; svg.style.height = 'auto'; }
    else {
      const firstShared = L.stations.filter(s => s.shared).sort((a, b) => a.x - b.x)[0];
      if (firstShared) sc.scrollLeft = Math.max(0, firstShared.x - 120);
    }
  }

  function openStation(code, from) {
    const st = data.stations[code];
    if (!st) return;
    const dream = dreamJob();
    const lines = data.lines.map((l, i) => ({ ...l, i })).filter(l => st.lines.includes(l.id));
    info.setTitle(st.title, lines.length > 1 ? 'Transfer station' : 'Station');
    info.body.innerHTML = `${st.titles?.length ? `<p class="muted">Also called: ${st.titles.map(esc).join(', ')}</p>` : ''}
      <p>${st.medianPay ? `<b>${money(st.medianPay.annual)}</b> median pay in the U.S. (BLS)` : 'No BLS pay figure for this one.'}${st.education ? ` · Usually needs: ${esc(st.education)}` : ''}</p>
      <p><b>${lines.length > 1 ? 'A transfer station. These majors lead here:' : 'This major leads here:'}</b></p>
      <ul class="rm-st-lines">${lines.map(l => `<li><span class="rm-key l${l.i}" aria-hidden="true">${LETTERS[l.i]}</span> ${esc(l.name)}</li>`).join('')}</ul>
      <div class="row">${dream?.code === code ? '<a class="btn" href="/plan/readiness" data-link>How ready am I?</a>' : `<button type="button" class="btn" data-dream="${esc(code)}">Make it my dream job</button>`}
        <a class="btn line" href="/launch/jobs?q=${encodeURIComponent(st.title.replace(/,.*$/, ''))}" data-link>Jobs like this</a></div>`;
    info.open(from);
  }

  root.addEventListener('click', e => {
    const st = e.target.closest('.rm-station');
    if (st) return openStation(st.dataset.code, st);
    const op = e.target.closest('[data-open]');
    if (op) return openStation(op.dataset.open, op);
    const drop = e.target.closest('[data-drop]');
    if (drop) { ids = ids.filter(x => x !== drop.dataset.drop); why = ''; return load(); }
    const add = e.target.closest('[data-add]');
    if (add) { ids = ids.length >= MAX ? [...ids.slice(0, MAX - 1), add.dataset.add] : [...ids, add.dataset.add]; why = ''; return load(); }
  });
  root.addEventListener('keydown', e => {
    const st = e.target.closest?.('.rm-station');
    if (st && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openStation(st.dataset.code, st); }
  });
  info.body.addEventListener('click', e => {
    const b = e.target.closest('[data-dream]');
    if (b) { const st = data.stations[b.dataset.dream]; setDreamJob({ code: st.code, title: st.title }); toast(`${st.title} is your dream job.`); info.close({ focus: false }); draw(); }
    if (e.target.closest('a[data-link]')) info.close({ focus: false });
  });
  // Hover or focus a station: a small note with its pay and lines (the full details open on tap).
  const tipFor = el => {
    const tip = body.querySelector('.rm-tip'), sc = body.querySelector('.rm-scroll');
    if (!tip) return;
    if (!el) { tip.hidden = true; return; }
    const st = data.stations[el.dataset.code];
    const names = data.lines.filter(l => st.lines.includes(l.id)).map(l => l.name).join(' · ');
    tip.innerHTML = `<b>${esc(st.title)}</b><span>${st.medianPay ? `${money(st.medianPay.annual)} median pay` : 'No BLS pay figure'}</span><span class="small">${esc(names)}</span>`;
    const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect();
    tip.hidden = false;
    const left = Math.min(r.left - s.left + sc.scrollLeft + 20, sc.scrollLeft + sc.clientWidth - tip.offsetWidth - 8);
    tip.style.left = `${Math.max(sc.scrollLeft + 8, left)}px`;
    tip.style.top = `${r.bottom - s.top + 8}px`;
  };
  root.addEventListener('pointerover', e => { const st = e.target.closest?.('.rm-station'); if (st) tipFor(st); });
  root.addEventListener('pointerout', e => { if (e.target.closest?.('.rm-station') && !e.relatedTarget?.closest?.('.rm-station')) tipFor(null); });
  root.addEventListener('focusin', e => tipFor(e.target.closest?.('.rm-station') || null));
  await load();
}
