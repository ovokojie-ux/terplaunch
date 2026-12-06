// Holiday looks: each holiday hangs its own decorations from the header line, some have something
// falling, and there's a handwritten note by the logo. Lights are only for Christmas. Which holiday is
// on comes from appearance-boot.js (data-holiday on <html>); the colors (--b1…--b4) live in holidays.css.
const NOTES = {
  christmas: 'happy holidays!', newyear: 'happy new year!', valentines: 'happy valentine’s!', stpatricks: 'feeling lucky',
  july4: 'happy 4th!', halloween: 'boo!', thanksgiving: 'happy thanksgiving!',
};

// Small shapes, drawn in currentColor so each one takes its holiday color.
const svg = (w, h, body, cls = '') => `<svg class="${cls}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const SHAPES = {
  star: () => svg(16, 16, '<path d="M8 .8l2 4.6 5 .5-3.8 3.3 1.2 4.9L8 11.5l-4.4 2.6 1.2-4.9L1 5.9l5-.5z" fill="currentColor" stroke="rgba(0,0,0,.25)" stroke-width=".6"/>'),
  heart: () => svg(16, 15, '<path d="M8 14C4.8 11.2 1 8.6 1 5.2 1 3 2.7 1.3 4.8 1.3 6.2 1.3 7.3 2 8 3.2 8.7 2 9.8 1.3 11.2 1.3 13.3 1.3 15 3 15 5.2c0 3.4-3.8 6-7 8.8z" fill="currentColor" stroke="rgba(0,0,0,.2)" stroke-width=".6"/>'),
  shamrock: () => {
    const leaf = 'M0 0C-1.4-1.1-4.6-3.1-4.6-5.7-4.6-7.3-3.4-8.3-2.2-8.3-1.2-8.3-.4-7.6 0-6.8.4-7.6 1.2-8.3 2.2-8.3 3.4-8.3 4.6-7.3 4.6-5.7 4.6-3.1 1.4-1.1 0 0z';
    return svg(20, 22, `<g transform="translate(10 9.5)" fill="currentColor" stroke="rgba(0,0,0,.25)" stroke-width=".6">${[0, 120, 240].map(r => `<path d="${leaf}" transform="rotate(${r})"/>`).join('')}</g><path d="M10 10q.6 6 3.4 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`);
  },
  pennant: (i) => svg(22, 18, `<path d="M0 0H22L11 17z" fill="currentColor" stroke="${i % 3 === 1 ? '#9aa3b5' : 'rgba(0,0,0,.2)'}" stroke-width=".8"/>${i % 3 === 2 ? '<path d="M11 3.2l1 2.3 2.5.2-1.9 1.6.6 2.4L11 8.5l-2.2 1.2.6-2.4-1.9-1.6 2.5-.2z" fill="#fff"/>' : ''}`),
  pumpkin: () => svg(20, 18, '<path d="M10 4.5c-1.2-.8-2.6-1-4.2-.6C2.4 4.8 1 8 1.3 11.2c.3 3.4 2.6 5.8 5.4 6 1.2.1 2.2-.3 3.3-.3s2.1.4 3.3.3c2.8-.2 5.1-2.6 5.4-6 .3-3.2-1.1-6.4-4.5-7.3-1.6-.4-3-.2-4.2.6z" fill="currentColor" stroke="rgba(0,0,0,.3)" stroke-width=".7"/><path d="M7 5.5c-1 3-1 8 .4 11.8M13 5.5c1 3 1 8-.4 11.8" fill="none" stroke="rgba(0,0,0,.2)" stroke-width=".7"/><path d="M10 4.6c0-1.4.3-2.6 1.4-3.6" fill="none" stroke="#4f7a2a" stroke-width="1.8" stroke-linecap="round"/><path d="M6 9.5l1.6-1.4 1 1.6zM14 9.5l-1.6-1.4-1 1.6zM6.4 12.6q3.6 2.4 7.2 0-1 1.8-3.6 1.9-2.6-.1-3.6-1.9z" fill="#3a2414"/>'),
  bat: () => svg(26, 13, '<path d="M13 3.4c.5-1 1-1.4 1.4-1.2l.2 1.4c1.6-.8 4.2-1.8 6.6-1.4 1.6.3 2.9 1.4 3.7 2.9-1.2-.5-2.4-.4-3.2.4-.7-.7-1.9-.9-2.7-.2-.7-.6-2-.6-2.6.2-.4 1.4-1.4 3.6-3.4 5.4-2-1.8-3-4-3.4-5.4-.6-.8-1.9-.8-2.6-.2-.8-.7-2-.5-2.7.2-.8-.8-2-.9-3.2-.4.8-1.5 2.1-2.6 3.7-2.9 2.4-.4 5 .6 6.6 1.4l.2-1.4c.4-.2.9.2 1.4 1.2z" fill="currentColor"/><circle cx="12.2" cy="4.6" r=".45" fill="#F2C230"/><circle cx="13.8" cy="4.6" r=".45" fill="#F2C230"/>'),
  spider: () => svg(16, 13, '<g stroke="currentColor" stroke-width="1" fill="none" stroke-linecap="round"><path d="M6.4 5.6L2.6 3.2 1 5M6.4 6.6L2 6.4 1 8.6M6.6 7.6L3 9.6 2.4 12M7 8.2L5 11.4M9.6 5.6l3.8-2.4L15 5M9.6 6.6l4.4-.2 1 2.2M9.4 7.6l3.6 2 .6 2.4M9 8.2l2 3.2"/></g><ellipse cx="8" cy="7" rx="2.6" ry="3" fill="currentColor"/><circle cx="8" cy="3.6" r="1.6" fill="currentColor"/>'),
  leaf: () => svg(18, 18, '<path d="M9 1l1.5 3.1 2.4-.9-.6 3.1 3.1-.7-1.1 2.4 2.4 1.3-3.3 1.5.6 2-3.3-.7-.1 2.9H9.5L9 17l-.4-2.4-.1-.6-3.3.7.6-2-3.3-1.5 2.4-1.3-1.1-2.4 3.1.7-.6-3.1 2.4.9z" fill="currentColor" stroke="rgba(0,0,0,.25)" stroke-width=".6"/><path d="M9 17V6" stroke="rgba(0,0,0,.3)" stroke-width=".7"/>'),
};

// What hangs along the header line for each holiday, and what (if anything) falls.
//   string: the line it hangs from (wire, twine, bunting, none) · spacing in px · item(i): the decoration
export const DECOR = {
  christmas: { string: 'wire', spacing: 54, falling: 'snow', item: () => '<i class="bulb"></i>' },
  newyear: { string: 'none', spacing: 44, falling: 'confetti', item: i => ({ shape: 'star', drop: 4 + ((i * 7) % 4) * 4, color: [1, 2, 3, 1][i % 4] }) },
  valentines: { string: 'twine', spacing: 46, falling: 'hearts', item: i => ({ shape: 'heart', drop: 2 + (i % 2) * 3, color: [1, 2, 3, 2][i % 4] }) },
  stpatricks: { string: 'twine', spacing: 50, falling: null, item: i => ({ shape: 'shamrock', drop: 1 + (i % 2) * 3, color: [1, 2, 1, 4][i % 4] }) },
  july4: { string: 'bunting', spacing: 24, falling: null, item: i => ({ shape: 'pennant', drop: 0, color: [1, 2, 3][i % 3], sway: false }) },
  halloween: { string: 'none', spacing: 56, falling: null, item: i => (i % 5 === 3 ? { shape: 'spider', drop: 10 + (i % 3) * 3, color: 'ink' } : i % 2 ? { shape: 'bat', drop: 3 + (i % 3) * 3, color: 2 } : { shape: 'pumpkin', drop: 5 + (i % 4) * 2, color: 1 }) },
  thanksgiving: { string: 'twine', spacing: 40, falling: 'leaves', item: i => ({ shape: 'leaf', drop: 1 + (i % 3) * 2, color: [1, 2, 3, 4][i % 4], tilt: ((i * 37) % 50) - 25 }) },
};

const calm = () => document.documentElement.dataset.motion === 'off' || (!document.documentElement.dataset.motion && matchMedia('(prefers-reduced-motion: reduce)').matches);

function hangHtml(it, i, left) {
  if (typeof it === 'string') return it.replace('<i class="bulb"', `<i class="bulb" style="left:${left - 5}px;--d:${((i * 7) % 11) / 10}s"`);
  const color = it.color === 'ink' ? 'var(--ink)' : `var(--b${it.color})`;
  const shape = SHAPES[it.shape](i);
  return `<i class="hang h-${it.shape}${it.sway === false ? ' still' : ''}" style="left:${left}px;--drop:${it.drop}px;--tilt:${it.tilt || 0}deg;--d:${-((i * 13) % 30) / 10}s;color:${color}">${shape}</i>`;
}

function draw() {
  const h = document.documentElement.dataset.holiday || '';
  const d = DECOR[h];
  const garland = document.querySelector('.garland');
  const note = document.querySelector('.holiday-note');
  const sky = document.querySelector('.snow');
  if (note) note.textContent = NOTES[h] || '';
  if (garland) {
    garland.dataset.string = d?.string || '';
    garland.dataset.kind = h;
    const n = d ? Math.ceil(garland.clientWidth / d.spacing) : 0;
    garland.innerHTML = Array.from({ length: n }, (_, i) => hangHtml(d.item(i), i, i * d.spacing + d.spacing / 2)).join('');
  }
  if (sky) {
    const kind = d?.falling;
    sky.dataset.kind = kind || '';
    if (!kind || calm()) { sky.innerHTML = ''; return; }
    // Same pattern every visit (no randomness), spread across the width. Hearts and leaves are fewer and bigger.
    const count = { snow: 28, confetti: 28, hearts: 12, leaves: 16 }[kind];
    sky.innerHTML = Array.from({ length: count }, (_, i) => {
      const left = (i * 37) % 100, dur = (kind === 'snow' || kind === 'confetti' ? 9 : 14) + ((i * 13) % 9), delay = -((i * 23) % 17);
      const size = kind === 'hearts' ? 9 + (i % 3) * 2 : kind === 'leaves' ? 12 + (i % 3) * 3 : 4 + ((i * 5) % 5);
      const inner = kind === 'hearts' ? SHAPES.heart() : kind === 'leaves' ? SHAPES.leaf() : '';
      return `<i style="left:${left}%;--dur:${dur}s;--delay:${delay}s;--size:${size}px;--drift:${((i % 5) - 2) * 14}px;color:var(--b${(i % 4) + 1})">${inner}</i>`;
    }).join('');
  }
}

export function initSeasonal() {
  draw();
  document.addEventListener('tl:appearance', draw);
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 150); });
}
