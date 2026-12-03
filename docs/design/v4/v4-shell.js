// Shared header, Appearance drawer, loader, and checkbox behavior for the v4 mockups.
const DEFAULTS = { paper: 'grid', theme: 'paper', hand: 'some', palette: 'classic', size: 'm', tilt: 'on', motion: 'on' };
const KEY = 'tl.appearance';
function readSettings() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* storage blocked */ }
  const q = new URLSearchParams(location.search);
  for (const k of Object.keys(DEFAULTS)) if (q.get(k)) s[k] = q.get(k);
  return { ...DEFAULTS, ...s };
}
function apply(s) {
  const r = document.documentElement;
  const theme = s.theme === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'chalk' : 'paper') : s.theme;
  Object.assign(r.dataset, { paper: s.paper, theme, hand: s.hand, palette: s.palette, size: s.size, tilt: s.tilt, motion: s.motion });
}
let settings = readSettings();
apply(settings);

const OPTIONS = [
  ['paper', 'Paper', [['grid', 'Grid', '<span class="sw grid"></span>'], ['lined', 'Lined', '<span class="sw lined"></span>'], ['dots', 'Dots', '<span class="sw dots"></span>'], ['plain', 'Plain', '<span class="sw"></span>']]],
  ['theme', 'Theme', [['paper', 'Paper', '<span class="sw paper"></span>'], ['chalk', 'Chalkboard', '<span class="sw chalk"></span>'], ['auto', 'Match device', '<span class="sw auto"></span>']]],
  ['hand', 'Handwriting', [['more', 'More', '<span class="aa" style="font:700 26px Caveat">Aa</span>'], ['some', 'Some', '<span class="aa"><span style="font:700 22px \'Atkinson Hyperlegible\'">A</span><span style="font:700 26px Caveat">a</span></span>'], ['none', 'None', '<span class="aa" style="font:700 22px \'Atkinson Hyperlegible\'">Aa</span>']]],
  ['palette', 'Colors', [['classic', 'Classic', '<span class="dots3"><i style="background:#FFE98A"></i><i style="background:#FFC9CF"></i><i style="background:#CFE6FA"></i></span>'], ['terps', 'Terps', '<span class="dots3"><i style="background:#FFD45C"></i><i style="background:#F7A8AC"></i><i style="background:#F3F0E6"></i></span>'], ['highlighter', 'Highlighter', '<span class="dots3"><i style="background:#F6EE63"></i><i style="background:#A6EBA9"></i><i style="background:#FFC27A"></i></span>']]],
  ['size', 'Text size', [['s', 'Smaller', '<span class="aa" style="font-size:16px">A</span>'], ['m', 'Normal', '<span class="aa" style="font-size:21px">A</span>'], ['l', 'Bigger', '<span class="aa" style="font-size:27px">A</span>']]],
  ['tilt', 'Tilted cards', [['on', 'On', ''], ['off', 'Straight', '']]],
  ['motion', 'Motion', [['on', 'On', ''], ['off', 'Off', '']]],
];

function drawer() {
  return `<div class="drawer-bg" data-close></div>
  <aside class="drawer" role="dialog" aria-label="Appearance">
    <div class="dhead"><h2>Appearance</h2><span class="t-note">make it yours</span></div>
    ${OPTIONS.map(([k, label, opts]) => `<div class="opt"><span class="label">${label}</span><div class="choices">${opts.map(([v, name, sw]) => `<button class="choice ${settings[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}">${sw}${name}</button>`).join('')}</div></div>`).join('')}
    <div class="dfoot">Saved on this device. Sign in to keep it on all your devices.<br><a href="#" data-reset>Reset to default</a> · <a href="#" data-close>Done</a></div>
  </aside>`;
}

function header(active) {
  const tabs = [['find', 'Find it', '11-v4-find.html'], ['plan', 'Plan it', '10-v4-home.html'], ['launch', 'Launch', '']];
  return `<header>
    <div class="logo">TerpLaunch<svg width="190" height="14" viewBox="0 0 190 14"><path d="M2 9 C 40 2, 80 13, 120 6 S 170 4, 188 8" stroke="currentColor" style="color:var(--pen)" stroke-width="3" fill="none" stroke-linecap="round"/></svg></div>
    <div class="tagline">Find it. Plan it. Launch.</div>
    <nav>${tabs.map(([k, name, href]) => `<a class="tab-${k} ${k === active ? 'on' : ''}" ${href && k !== active ? `data-go="${href}" data-name="${name}"` : ''}>${name}</a>`).join('')}</nav>
    <button class="hbtn" data-open><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="2"/></svg>Appearance</button>
    <button class="hbtn">Sign in</button>
  </header>`;
}

function loader() {
  return `<div class="loader" id="loader"><div class="sticky"><div class="tape"></div>
    <svg width="240" height="70" viewBox="0 0 240 70"><path d="M10 50 C 50 10, 90 64, 130 34 S 200 14, 230 30" stroke="rgba(34,48,79,.25)" stroke-width="3" stroke-dasharray="9 8" fill="none" stroke-linecap="round"/><path class="ink" d="M10 50 C 50 10, 90 64, 130 34 S 200 14, 230 30" stroke="#C2272D" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="10" cy="50" r="6" fill="#fff" stroke="#22304F" stroke-width="2.5"/><circle cx="230" cy="30" r="7" fill="#FFE98A" stroke="#22304F" stroke-width="2.5"/></svg>
    <div class="msg" id="loaderMsg">Opening…</div></div></div>`;
}

window.mount = function mount(active) {
  document.body.insertAdjacentHTML('afterbegin', loader() + `<div class="zoom">${header(active)}</div>`);
  document.body.insertAdjacentHTML('beforeend', drawer());
  // the page content lives in .page; wrap it for text-size zoom
  const page = document.querySelector('.page');
  if (page) page.classList.add('zoom');
  if (new URLSearchParams(location.search).get('open')) document.body.classList.add('open');
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-open]')) document.body.classList.add('open');
    if (t.closest('[data-close]')) { e.preventDefault(); document.body.classList.remove('open'); }
    const c = t.closest('.choice');
    if (c) {
      settings = { ...settings, [c.dataset.k]: c.dataset.v };
      try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* fine */ }
      apply(settings);
      document.querySelectorAll(`.choice[data-k="${c.dataset.k}"]`).forEach(b => b.classList.toggle('on', b === c));
    }
    if (t.closest('[data-reset]')) {
      e.preventDefault(); settings = { ...DEFAULTS };
      try { localStorage.removeItem(KEY); } catch { /* fine */ }
      apply(settings);
      document.querySelectorAll('.choice').forEach(b => b.classList.toggle('on', settings[b.dataset.k] === b.dataset.v));
    }
    const chk = t.closest('.check');
    if (chk) chk.classList.toggle('done');
    const go = t.closest('[data-go]');
    if (go) {
      document.getElementById('loaderMsg').textContent = `Opening ${go.dataset.name}…`;
      const motionOff = document.documentElement.dataset.motion === 'off';
      if (motionOff) { location.href = go.dataset.go; return; }
      document.getElementById('loader').classList.add('show');
      setTimeout(() => { location.href = go.dataset.go; }, 750);
    }
  });
}
