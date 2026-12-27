// Appearance drawer: look (Graphite or Notebook), Graphite's ink color, then for the notebook look: paper, theme, handwriting, colors, text size, tilt, motion.
const OPTIONS = [
  ['look', 'Look', [['graphite', 'Graphite (dark)', '<span class="sw graphite"></span>'], ['notebook', 'Notebook (classic)', '<span class="sw grid"></span>']]],
  ['ink', 'Ink color', [['blue', 'Ballpoint blue', '<span class="swatches"><i style="background:#8DB0EE"></i></span>'], ['pink', 'Eraser pink', '<span class="swatches"><i style="background:#EBA3B0"></i></span>'], ['yellow', 'Highlighter yellow', '<span class="swatches"><i style="background:#E9CF6E"></i></span>'], ['clay', 'Clay', '<span class="swatches"><i style="background:#DE9473"></i></span>'], ['white', 'Chalk white', '<span class="swatches"><i style="background:#EEEAE3"></i></span>']]],
  ['paper', 'Paper', [['grid', 'Grid', '<span class="sw grid"></span>'], ['lined', 'Lined', '<span class="sw lined"></span>'], ['dots', 'Dots', '<span class="sw dots"></span>'], ['plain', 'Plain', '<span class="sw"></span>']]],
  ['theme', 'Theme', [['auto', 'Match device', '<span class="sw auto"></span>'], ['paper', 'Paper', '<span class="sw"></span>'], ['chalk', 'Chalkboard', '<span class="sw chalk"></span>']]],
  ['hand', 'Handwriting', [['more', 'More', '<span class="aa" style="font-family:Caveat;font-weight:700;font-size:1.6rem">Aa</span>'], ['some', 'Some', '<span class="aa"><b>A</b><span style="font-family:Caveat;font-weight:700;font-size:1.6rem">a</span></span>'], ['none', 'None', '<span class="aa"><b>Aa</b></span>']]],
  ['palette', 'Colors', [['classic', 'Classic', '<span class="swatches"><i style="background:#FFE98A"></i><i style="background:#FFC9CF"></i><i style="background:#CFE6FA"></i></span>'], ['terps', 'Terps', '<span class="swatches"><i style="background:#FFD45C"></i><i style="background:#F7A8AC"></i><i style="background:#F3F0E6"></i></span>'], ['highlighter', 'Highlighter', '<span class="swatches"><i style="background:#F6EE63"></i><i style="background:#A6EBA9"></i><i style="background:#FFC27A"></i></span>']]],
  ['size', 'Text size', [['s', 'Smaller', '<span class="aa" style="font-size:1rem"><b>A</b></span>'], ['m', 'Normal', '<span class="aa" style="font-size:1.3rem"><b>A</b></span>'], ['l', 'Bigger', '<span class="aa" style="font-size:1.65rem"><b>A</b></span>']]],
  ['tilt', 'Tilted cards', [['on', 'On', ''], ['off', 'Straight', '']]],
  ['motion', 'Motion', [['auto', 'Match device', ''], ['on', 'On', ''], ['off', 'Off', '']]],
  ['cursor', 'Cursor', [['pencil', 'Pencil'], ['pen', 'Pen'], ['highlighter', 'Highlighter'], ['crayon', 'Crayon'], ['rocket', 'Rocket'], ['candycane', 'Candy cane'], ['system', 'Normal']]
    .map(([v, name]) => [v, name, v === 'system' ? '<span class="cur-sw"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 8-6 1.6L10 19z" fill="#fff" stroke="#22304F" stroke-width="1.6" stroke-linejoin="round"/></svg></span>' : `<span class="cur-sw"><img src="/img/cursors/${v}.svg" alt=""></span>`])],
  ['holiday', 'Holiday looks', [['auto', 'On holidays', '<span class="hol-sw auto"></span>'], ['off', 'Never', '<span class="hol-sw off"></span>'], ['christmas', 'Christmas', '<span class="hol-sw christmas"></span>'], ['newyear', 'New Year', '<span class="hol-sw newyear"></span>'], ['valentines', 'Valentine’s', '<span class="hol-sw valentines"></span>'], ['stpatricks', 'St. Patrick’s', '<span class="hol-sw stpatricks"></span>'], ['july4', 'July 4th', '<span class="hol-sw july4"></span>'], ['halloween', 'Halloween', '<span class="hol-sw halloween"></span>'], ['thanksgiving', 'Thanksgiving', '<span class="hol-sw thanksgiving"></span>']]],
];

// Settings that only change the Notebook look; Graphite hides them.
const NOTEBOOK_ONLY = new Set(['paper', 'theme', 'hand', 'palette', 'tilt', 'cursor']);
// Settings that only change the Graphite look; Notebook hides them.
const GRAPHITE_ONLY = new Set(['ink']);

let drawer, scrim, lastFocus;

function render() {
  const cfg = window.TLAppearance.get();
  return `<div class="dhead"><h2 class="t-head3" id="ap-title">Appearance</h2><span class="t-note">make it yours</span></div>
    ${OPTIONS.filter(([k]) => (cfg.look === 'notebook' ? !GRAPHITE_ONLY.has(k) : !NOTEBOOK_ONLY.has(k))).map(([k, label, opts]) => `<div class="opt" role="radiogroup" aria-label="${label}"><span class="label">${label}</span><div class="choices">${opts.map(([v, name, sw]) =>
      `<button type="button" class="choice" role="radio" aria-checked="${cfg[k] === v}" data-k="${k}" data-v="${v}">${sw}${name}</button>`).join('')}</div></div>`).join('')}
    <div class="dfoot"><p>Saved on this device. Sign in to keep it on all your devices.</p>
      <p class="row" style="margin-top:.6rem"><button type="button" class="btn small line" data-ap-reset>Reset to default</button><button type="button" class="btn small" data-ap-close>Done</button></p></div>`;
}

export function openAppearance() {
  if (!drawer) {
    scrim = Object.assign(document.createElement('div'), { className: 'scrim', hidden: true });
    drawer = Object.assign(document.createElement('aside'), { className: 'drawer', hidden: true });
    drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true'); drawer.setAttribute('aria-labelledby', 'ap-title');
    document.body.append(scrim, drawer);
    scrim.addEventListener('click', closeAppearance);
    drawer.addEventListener('click', e => {
      const c = e.target.closest('.choice');
      if (c) { window.TLAppearance.set(c.dataset.k, c.dataset.v); if (c.dataset.k === 'look') { drawer.innerHTML = render(); drawer.querySelector('[data-k="look"][aria-checked="true"]')?.focus(); } else refresh(); }
      if (e.target.closest('[data-ap-reset]')) { window.TLAppearance.reset(); drawer.innerHTML = render(); }
      if (e.target.closest('[data-ap-close]')) closeAppearance();
    });
    drawer.addEventListener('keydown', e => { if (e.key === 'Escape') closeAppearance(); });
  }
  lastFocus = document.activeElement;
  drawer.innerHTML = render();
  scrim.hidden = false; drawer.hidden = false;
  drawer.querySelector('[aria-checked="true"]')?.focus();
}

function refresh() {
  const cfg = window.TLAppearance.get();
  drawer.querySelectorAll('.choice').forEach(b => b.setAttribute('aria-checked', String(cfg[b.dataset.k] === b.dataset.v)));
}

export function closeAppearance() {
  if (!drawer) return;
  scrim.hidden = true; drawer.hidden = true;
  lastFocus?.focus?.();
}
