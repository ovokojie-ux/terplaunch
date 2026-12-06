// Launch → Offer comparison (L3). One main thing: up to three job offers side by side, and what each leaves
// you each month after taxes, rent and getting to work. Taxes from the IRS and the MD, DC and VA tax offices
// (shared/data/taxes.js), typical rent from the Census, driving at the IRS mileage rate. Side note: typical
// pay for your dream job (BLS) and offers already in your tracker. Kept in this browser.
import { escapeHtml as esc } from '/shared/text.js';
import { figureOffer, offerVerdict, taxPlaceFor, taxPlaceLabel, COUNTIES } from '/shared/offers.js';
import { TAX_SOURCES, FEDERAL, FICA, K401_LIMIT, MARYLAND, DC, VIRGINIA, MILEAGE_RATE } from '/shared/data/taxes.js';
import { store } from '../state/launch.js';
import { dreamJob } from '../state/dreamJob.js';

const KEY = 'tl.offers';
const MAX = 3;
const BEDS = [['studio', 'Studio'], ['one', '1 bedroom'], ['two', '2 bedrooms'], ['all', 'All sizes']];
const MODES = [['drive', 'Drive'], ['transit', 'Bus or train'], ['walk', 'Walk or bike'], ['none', 'Work from home']];
const money = n => `${n < -0.5 ? '−' : ''}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
const minus = n => (Math.round(n) > 0 ? `−${money(n)}` : '$0');
const num = v => (v === '' || v == null || !Number.isFinite(Number(v)) ? '' : String(v));
const pct = r => +(r * 100).toFixed(3);
const cents = pct(MILEAGE_RATE);

// An offer from the tracker goes by its company (the job title when there's none).
const trackerName = t => String(t.company || t.title || 'Offer').slice(0, 60);
const blank = i => ({ id: `o${Date.now().toString(36)}${i}`, name: `Offer ${i + 1}`, salary: '', bonus: '', k401Pct: '', matchPct: '', place: null, beds: 'one', rent: '', rentMine: false, taxPlace: null, commute: { mode: 'drive', minutes: '', days: 5, miles: '', perDay: '' } });
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (Array.isArray(d?.offers) && d.offers.length) return d.offers.slice(0, MAX).map((o, i) => ({ ...blank(i), ...o, commute: { ...blank(i).commute, ...(o.commute || {}) } }));
  } catch { /* private mode */ }
  return [blank(0), blank(1)];
}
const save = offers => { try { localStorage.setItem(KEY, JSON.stringify({ offers })); } catch { /* private mode */ } };
/** Census rent for the size picked; all sizes when the Census doesn't report that size there. */
const censusRent = o => (o.place ? o.place[o.beds] ?? o.place.all : null);

export function renderOffers(main) {
  let offers = load();
  main.innerHTML = `<div class="of-page" data-of>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Compare job offers</h1><span class="label">Take-home, rent and commute</span></div>
    <p class="page-lede">Put your offers side by side and see what each one leaves you every month after taxes, rent and getting to work.</p>
    <div class="of-layout">
      <div class="of-main">
        <div data-verdict aria-live="polite"></div>
        <div class="of-cards" data-cards></div>
        <div data-add-wrap></div>
        <section class="of-results" data-results aria-live="polite"></section>
        <section class="of-how" aria-labelledby="of-how-h">
          <h2 class="t-head2" id="of-how-h">How we figure it</h2>
          <ul class="small">
            <li>Taxes are for one person filing alone with the standard deduction, on pay only. Your own 401(k) money comes out before income tax, but not before Social Security and Medicare.</li>
            <li>Federal: tax year ${TAX_SOURCES.federal.year} brackets and the $${FEDERAL.standardDeduction.toLocaleString('en-US')} standard deduction. Social Security is ${pct(FICA.socialSecurity)}% of pay up to $${FICA.socialSecurityCap.toLocaleString('en-US')} (the ${TAX_SOURCES.fica.year} limit), Medicare ${pct(FICA.medicare)}%, plus ${pct(FICA.additionalMedicare)}% on pay over $${FICA.additionalOver.toLocaleString('en-US')}.</li>
            <li>State tax is for where you’d live. Maryland doesn’t tax the pay of people who live in DC or Virginia (Form MW507). Maryland: ${TAX_SOURCES.md.year} rates, the $${MARYLAND.standardDeduction.toLocaleString('en-US')} standard deduction and the personal exemption, which shrinks above $100,000, plus your county’s tax. DC: ${TAX_SOURCES.dc.year} rates and its $${DC.standardDeduction.toLocaleString('en-US')} standard deduction. Virginia: its rates, the $${VIRGINIA.standardDeduction.toLocaleString('en-US')} standard deduction for ${TAX_SOURCES.va.year} and the $${VIRGINIA.exemption} exemption. ${TAX_SOURCES.md.year} is the newest year Maryland and DC have published.</li>
            <li>Signing bonus: what you keep once you file. Your paycheck may hold back a flat 22% for federal tax on it (IRS Publication 15).</li>
            <li>The 401(k) limit for ${TAX_SOURCES.k401.year} is $${K401_LIMIT.toLocaleString('en-US')}. Driving costs the IRS standard mileage rate, ${cents} cents a mile, there and back. A month is 52 weeks ÷ 12.</li>
            <li>Rent is the Census median gross rent (rent plus utilities) where you’d live: half of renters pay less, half more. Type your own if you know it.</li>
          </ul>
          <p class="small muted">Sources: ${['federal', 'fica', 'k401', 'md', 'dc', 'va', 'mileage'].map(k => `<a href="${esc(TAX_SOURCES[k].url)}" target="_blank" rel="noopener">${esc(TAX_SOURCES[k].label)} ↗</a>`).join('; ')}; <a href="https://data.census.gov/table/ACSDT1Y2025.B25031" target="_blank" rel="noopener">U.S. Census Bureau, American Community Survey 2025, table B25031 ↗</a>. This is an estimate, not tax advice.</p>
        </section>
      </div>
      <aside class="of-side" data-side></aside>
    </div>
  </div>`;
  const root = main.querySelector('[data-of]');
  const $ = s => root.querySelector(s);
  const find = id => offers.find(o => o.id === id);
  const persist = () => save(offers);

  // ---------------------------------------------------------------- one offer's inputs
  const field = (o, k, label, attrs = '') => `<label class="field"><span class="label">${label}</span><input class="blank" type="number" inputmode="decimal" min="0" data-k="${k}" value="${esc(num(k.startsWith('c.') ? o.commute[k.slice(2)] : o[k]))}" ${attrs}></label>`;
  function taxSelect(o) {
    const v = o.taxPlace ? (o.taxPlace.kind === 'md' ? `md:${o.taxPlace.county}` : o.taxPlace.kind) : '';
    const opt = (val, label) => `<option value="${esc(val)}" ${val === v ? 'selected' : ''}>${esc(label)}</option>`;
    return `<select class="blank" data-tax>
      ${opt('', 'Pick one…')}
      <optgroup label="Maryland">${COUNTIES.map(c => opt(`md:${c}`, c === 'Baltimore City' || c === 'Baltimore County' ? c : `${c} County`)).join('')}</optgroup>
      ${opt('dc', 'Washington, DC')}${opt('va', 'Virginia')}${opt('other', 'Another state')}
    </select>`;
  }
  function cardHtml(o, i) {
    const c = o.commute;
    const census = censusRent(o);
    const sizeMissing = o.place && o.place[o.beds] == null;
    const auto = o.place && taxPlaceFor(o.place);
    return `<article class="card of-card" data-offer="${esc(o.id)}" style="--r:${[-0.2, 0.15, -0.1][i % 3]}deg"><div class="body">
      <div class="of-top"><label class="field of-name"><span class="sr-only">Name of this offer</span><input class="blank" data-k="name" maxlength="60" value="${esc(o.name)}"></label>
        ${offers.length > 1 ? `<button type="button" class="linkish small" data-remove>Remove</button>` : ''}</div>
      <div class="of-two">${field(o, 'salary', 'Salary ($ a year)', 'step="1000" placeholder="75000"')}${field(o, 'bonus', 'Signing bonus ($)', 'step="500" placeholder="0"')}</div>
      <div class="of-two">${field(o, 'k401Pct', 'Your 401(k) (%)', 'max="100" step="1" placeholder="0"')}${field(o, 'matchPct', 'Employer adds (%)', 'max="100" step="0.5" placeholder="0"')}</div>

      <h3 class="label of-h">Where you’d live</h3>
      ${o.place ? `<p class="of-place"><b>${esc(o.place.via ? `${o.place.via} (${o.place.label})` : o.place.label)}</b> <button type="button" class="linkish small" data-change-place>Change</button></p>` : ''}
      <div class="of-search" ${o.place ? 'hidden' : ''}><label class="field"><span class="sr-only">Search for a county, city or metro area</span>
        <input class="blank" type="search" data-place-q maxlength="80" autocomplete="off" placeholder="City, county or metro area: Silver Spring, Arlington…"></label>
        <div class="of-places" data-places></div></div>
      <div class="of-two">
        <label class="field"><span class="label">Size</span><select class="blank" data-beds>${BEDS.map(([k, l]) => `<option value="${k}" ${k === o.beds ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        ${field(o, 'rent', 'Rent ($ a month)', 'step="25" placeholder="1500"')}
      </div>
      <p class="small muted of-hint" data-rent-hint>${census != null ? (o.rentMine ? `You typed your own. The Census median here is ${money(census)}. <button type="button" class="linkish small" data-use-census>Use it</button>` : `Census median${sizeMissing ? ' for all sizes (it has no figure for this size here)' : ''}, rent plus utilities.`) : o.place ? '' : 'Pick a place to fill in typical rent, or type your own.'}</p>

      <label class="field"><span class="label">Income tax where you’d live</span>${taxSelect(o)}</label>
      ${o.taxPlace?.kind === 'other' ? field(o, 'taxRate', 'That state’s tax (% of pay)', 'max="20" step="0.1" placeholder="5"') : ''}
      ${auto && o.taxPlace && taxPlaceLabel(auto) === taxPlaceLabel(o.taxPlace) ? '<p class="small muted of-hint">Set from where you’d live.</p>' : ''}

      <h3 class="label of-h">Getting to work</h3>
      <label class="field"><span class="sr-only">How you’d get to work</span><select class="blank" data-mode>${MODES.map(([k, l]) => `<option value="${k}" ${k === c.mode ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${c.mode === 'none' ? '' : `<div class="of-two">${field(o, 'c.minutes', 'Minutes one way', 'step="5" placeholder="30"')}${field(o, 'c.days', 'Days a week', 'max="7" step="1"')}</div>`}
      ${c.mode === 'drive' ? `<div class="of-two">${field(o, 'c.miles', 'Miles one way', 'step="1" placeholder="10"')}${field(o, 'c.perDay', 'Parking, tolls ($ a day)', 'step="1" placeholder="0"')}</div>` : ''}
      ${c.mode === 'transit' ? field(o, 'c.perDay', 'Fares ($ a day, both ways)', 'step="0.25" placeholder="4"') : ''}
    </div></article>`;
  }
  function drawCards() {
    $('[data-cards]').innerHTML = offers.map(cardHtml).join('');
    $('[data-add-wrap]').innerHTML = offers.length < MAX ? '<button type="button" class="btn line small of-add" data-add>+ Add an offer</button>' : '';
  }
  function redrawCard(id, focusSel) {
    const i = offers.findIndex(o => o.id === id);
    const el = root.querySelector(`[data-offer="${CSS.escape(id)}"]`);
    if (i < 0 || !el) return;
    el.outerHTML = cardHtml(offers[i], i);
    if (focusSel) root.querySelector(`[data-offer="${CSS.escape(id)}"] ${focusSel}`)?.focus();
  }

  // ---------------------------------------------------------------- the comparison
  function figured() {
    return offers.map(o => ({ id: o.id, name: o.name.trim() || 'This offer', has: Number(o.salary) > 0,
      ...figureOffer({ ...o, rent: o.rent, taxPlace: o.taxPlace?.kind === 'other' ? { kind: 'other', rate: o.taxRate } : o.taxPlace }) }));
  }
  function drawResults() {
    const box = $('[data-results]');
    const all = figured();
    const ready = all.filter(x => x.has);
    const v = ready.length ? offerVerdict(ready) : null;
    $('[data-verdict]').innerHTML = v ? `<div class="card of-verdict" style="--r:-.15deg"><div class="body"><p class="of-big">${esc(v.text)}</p>${v.buts.length ? `<ul class="of-buts">${v.buts.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}<p class="small muted"><a href="#of-table">See the numbers</a></p></div></div>` : '';
    if (!ready.length) { box.innerHTML = '<p class="muted of-empty">Type a salary to see what an offer leaves you each month.</p>'; return; }
    const missing = ready.filter(x => !find(x.id).taxPlace).map(x => x.name);
    const bestLeft = ready.length > 1 && v?.best ? Math.max(...ready.map(x => x.left)) : null;
    const cell = (x, f) => `<td>${x.has ? f(x) : '<span class="muted">–</span>'}</td>`;
    const row = (label, f, cls = '') => `<tr class="${cls}"><th scope="row">${label}</th>${all.map(x => cell(x, f)).join('')}</tr>`;
    const stateLabel = x => { const t = find(x.id).taxPlace; return t?.kind === 'dc' ? 'DC' : t?.kind === 'va' ? 'Virginia' : t?.kind === 'md' ? 'Maryland' : t?.kind === 'other' ? 'State' : 'State (pick a place)'; };
    box.innerHTML = `
      ${missing.length ? `<p class="form-error">Pick where you’d pay income tax for ${esc(missing.join(' and '))}; state tax isn’t counted until you do.</p>` : ''}
      <div class="card" id="of-table"><div class="body"><div class="cj-scroll"><table class="cj-table of-table">
        <thead><tr><td></td>${all.map(x => `<th scope="col">${esc(x.name)}</th>`).join('')}</tr></thead>
        <tbody>
          ${row('Pay a year', x => money(x.pay))}
          ${row('Into your 401(k)', x => `${minus(x.k401)}${x.k401Capped ? '<span class="small muted">the yearly limit</span>' : ''}`)}
          ${row('Federal income tax', x => minus(x.federal))}
          ${row('Social Security and Medicare', x => minus(x.fica))}
          ${row('State income tax', x => `${minus(x.state)}<span class="small muted">${esc(stateLabel(x))}</span>`)}
          ${row('County income tax', x => (find(x.id).taxPlace?.kind === 'md' ? minus(x.local) : '<span class="muted">None</span>'))}
          ${row('Take-home a month', x => `<b>${money(x.takeHomeMonth)}</b><span class="small muted">${money(x.takeHome)} a year</span>`, 'of-sum')}
          ${row('Rent a month', x => minus(x.rent))}
          ${row('Getting to work a month', x => minus(x.commuteCost))}
          ${row('Left each month', x => `<b class="${bestLeft != null && Math.round(x.left) === Math.round(bestLeft) ? 'of-best' : ''}">${money(x.left)}</b>`, 'of-sum')}
          ${row('Time commuting a month', x => `${Math.round(x.commuteHours)} hours`)}
          ${row('Employer’s 401(k) money a year', x => money(x.k401Employer))}
          ${row('Signing bonus, after taxes', x => (x.bonus ? `${money(x.bonusKept)}<span class="small muted">of ${money(x.bonus)}, year one only</span>` : '<span class="muted">None</span>'))}
        </tbody>
      </table></div></div></div>`;
  }

  // ---------------------------------------------------------------- side note
  let pay = null;
  function drawSide() {
    const d = dreamJob();
    const offered = Object.values(store.tracker).filter(t => t.stage === 'offer');
    const named = new Set(offers.map(o => o.name.trim()));
    const fromTracker = offered.filter(t => !named.has(trackerName(t)));
    const p = pay?.code === d?.code ? pay : null;
    $('[data-side]').innerHTML = `<div class="sticky rc-note" style="--r:1deg"><span class="tape"></span>
      ${d ? `<span class="label">Typical pay</span>
        <p class="small">${p?.md || p?.us ? `${esc(d.title)}: <b>${money(p.md || p.us)}</b> a year in ${p.md ? 'Maryland' : 'the U.S.'}${p.md && p.us ? ` (${money(p.us)} in the U.S.)` : ''}. That’s the middle for everyone in the job, at every experience level, not just new graduates. From the Bureau of Labor Statistics.` : p ? `The Bureau of Labor Statistics doesn’t publish a yearly figure for ${esc(d.title)}.` : 'Loading…'}</p>`
        : '<span class="label">Typical pay</span><p class="small">Pick a <a href="/plan/dream-job" data-link>dream job</a> to see what it typically pays next to your offers.</p>'}
      ${fromTracker.length ? `<p class="small"><b>Offers in your tracker</b></p><ul class="of-tracker">${fromTracker.slice(0, 4).map(t => `<li><button type="button" class="linkish small" data-from-tracker="${esc(t.id)}">${esc(trackerName(t))}</button><span class="small"> ${esc(t.company ? t.title : '')}</span></li>`).join('')}</ul>`
        : offered.length ? '' : '<p class="small">When a job in your <a href="/launch/tracker" data-link>tracker</a> reaches Offer, it shows up here to add.</p>'}
    </div>`;
  }
  async function loadPay() {
    const d = dreamJob();
    if (!d?.code) return;
    try {
      const res = await fetch(`/api/careers/${encodeURIComponent(d.code)}`);
      const c = res.ok ? await res.json() : null;
      pay = { code: d.code, md: c?.pay?.md?.median || null, us: c?.pay?.us?.median || null };
    } catch { pay = { code: d.code, md: null, us: null }; }
    if (root.isConnected) drawSide();
  }

  // ---------------------------------------------------------------- place search (as you type)
  let timer, asked = 0;
  async function searchPlaces(card) {
    const box = card.querySelector('[data-places]');
    const q = card.querySelector('[data-place-q]').value.trim();
    const n = ++asked;
    if (q.length < 2) { box.innerHTML = ''; return; }
    box.innerHTML = '<p class="small muted">Loading…</p>';
    try {
      const res = await fetch(`/api/rent?q=${encodeURIComponent(q)}&limit=8`);
      const r = await res.json();
      if (n !== asked) return;
      if (!res.ok) throw new Error(r.error || 'Something went wrong. Try again.');
      box.innerHTML = r.results.length ? `<ul class="of-list">${r.results.map((p, i) => `<li><button type="button" class="cj-opt" data-pick="${i}"><b>${esc(p.via ? `${p.via}` : p.label)}</b><span class="small muted">${p.via ? `${esc(p.label)} · ` : ''}${money(p.one ?? p.all)} a month for ${p.one != null ? 'a 1-bedroom' : 'all sizes'}</span></button></li>`).join('')}</ul>${r.total > r.results.length ? `<p class="small muted">${r.total} match. Add a word to narrow it down.</p>` : ''}`
        : '<p class="small muted">No match. The Census table covers counties and metro areas of 65,000 people or more: try the county’s name.</p>';
      box._places = r.results;
    } catch (err) { if (n === asked) box.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; }
  }

  // ---------------------------------------------------------------- events
  root.addEventListener('input', e => {
    const card = e.target.closest('[data-offer]');
    if (!card) return;
    const o = find(card.dataset.offer);
    if (e.target.matches('[data-place-q]')) { clearTimeout(timer); timer = setTimeout(() => searchPlaces(card), 180); return; }
    const k = e.target.dataset.k;
    if (!k) return;
    const v = e.target.value;
    if (k.startsWith('c.')) o.commute[k.slice(2)] = v;
    else o[k] = v;
    if (k === 'rent') {
      o.rentMine = v !== '' && Number(v) !== censusRent(o);
      const hint = card.querySelector('[data-rent-hint]');
      const census = censusRent(o);
      if (hint && census != null) hint.innerHTML = o.rentMine ? `You typed your own. The Census median here is ${money(census)}. <button type="button" class="linkish small" data-use-census>Use it</button>` : 'Census median, rent plus utilities.';
    }
    persist();
    drawResults();
    if (k === 'name') drawSide();
  });
  root.addEventListener('change', e => {
    const card = e.target.closest('[data-offer]');
    if (!card) return;
    const o = find(card.dataset.offer);
    if (e.target.matches('[data-beds]')) {
      o.beds = e.target.value;
      if (!o.rentMine && o.place) o.rent = censusRent(o);
      redrawCard(o.id, '[data-beds]');
    } else if (e.target.matches('[data-tax]')) {
      const v = e.target.value;
      o.taxPlace = !v ? null : v.startsWith('md:') ? { kind: 'md', county: v.slice(3) } : { kind: v };
      redrawCard(o.id, '[data-tax]');
    } else if (e.target.matches('[data-mode]')) {
      o.commute.mode = e.target.value;
      redrawCard(o.id, '[data-mode]');
    } else return;
    persist();
    drawResults();
  });
  root.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    const card = t.closest('[data-offer]');
    const o = card && find(card.dataset.offer);
    if (t.matches('[data-add]')) {
      offers.push(blank(offers.length));
      persist(); drawCards(); drawResults();
      root.querySelector(`[data-offer="${CSS.escape(offers.at(-1).id)}"] [data-k="salary"]`)?.focus();
    } else if (t.matches('[data-remove]') && o) {
      offers = offers.filter(x => x !== o);
      persist(); drawCards(); drawResults(); drawSide();
    } else if (t.matches('[data-pick]') && o) {
      const p = card.querySelector('[data-places]')._places?.[Number(t.dataset.pick)];
      if (!p) return;
      o.place = p;
      if (!o.rentMine || o.rent === '') { o.rent = censusRent(o); o.rentMine = false; }
      const tax = taxPlaceFor(p);
      if (tax) o.taxPlace = tax;
      persist(); redrawCard(o.id, '[data-change-place]'); drawResults();
    } else if (t.matches('[data-change-place]') && o) {
      card.querySelector('.of-search').hidden = false;
      card.querySelector('[data-place-q]').focus();
    } else if (t.matches('[data-use-census]') && o) {
      o.rent = censusRent(o); o.rentMine = false;
      persist(); redrawCard(o.id, '[data-k="rent"]'); drawResults();
    } else if (t.matches('[data-from-tracker]')) {
      const tr = store.tracker[t.dataset.fromTracker];
      if (!tr) return;
      const name = trackerName(tr);
      let target = offers.find(x => !(Number(x.salary) > 0) && /^Offer \d$/.test(x.name));
      if (!target && offers.length < MAX) { target = blank(offers.length); offers.push(target); }
      if (!target) { t.insertAdjacentHTML('afterend', '<span class="small muted"> Remove an offer first (three at most).</span>'); return; }
      target.name = name;
      persist(); drawCards(); drawResults(); drawSide();
      root.querySelector(`[data-offer="${CSS.escape(target.id)}"] [data-k="salary"]`)?.focus();
    }
  });

  drawCards();
  drawResults();
  drawSide();
  loadPay();
}
