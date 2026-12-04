// Holiday looks: a string of lights along the header line, falling snow (Christmas) or confetti
// (New Year), and a handwritten note by the logo. Which holiday is on comes from
// appearance-boot.js (data-holiday on <html>); colors live in holidays.css.
const NOTES = {
  christmas: 'happy holidays!', newyear: 'happy new year!', valentines: 'happy valentine’s!', stpatricks: 'feeling lucky',
  july4: 'happy 4th!', halloween: 'boo!', thanksgiving: 'happy thanksgiving!',
};
const FALLING = { christmas: 'snow', newyear: 'confetti' };
const SPACING = 54; // px between bulbs

const calm = () => document.documentElement.dataset.motion === 'off' || (!document.documentElement.dataset.motion && matchMedia('(prefers-reduced-motion: reduce)').matches);

function draw() {
  const h = document.documentElement.dataset.holiday || '';
  const garland = document.querySelector('.garland');
  const note = document.querySelector('.holiday-note');
  const sky = document.querySelector('.snow');
  if (note) note.textContent = NOTES[h] || '';
  if (garland) {
    const n = h ? Math.ceil(garland.clientWidth / SPACING) : 0;
    garland.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${i * SPACING + SPACING / 2 - 5}px;--d:${((i * 7) % 11) / 10}s"></i>`).join('');
  }
  if (sky) {
    const kind = FALLING[h];
    sky.dataset.kind = kind || '';
    if (!kind || calm()) { sky.innerHTML = ''; return; }
    // Same pattern every visit (no randomness), spread across the width.
    sky.innerHTML = Array.from({ length: 28 }, (_, i) => {
      const left = (i * 37) % 100, dur = 9 + ((i * 13) % 9), delay = -((i * 23) % 17), size = 4 + ((i * 5) % 5);
      return `<i style="left:${left}%;--dur:${dur}s;--delay:${delay}s;--size:${size}px;--drift:${((i % 5) - 2) * 14}px;--c:${i % 4}"></i>`;
    }).join('');
  }
}

export function initSeasonal() {
  draw();
  document.addEventListener('tl:appearance', draw);
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 150); });
}
