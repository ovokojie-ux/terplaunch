// Runs before first paint (loaded without defer in <head>) so the page never flashes the wrong theme.
(function () {
  var DEFAULTS = { look: 'graphite', ink: 'blue', paper: 'grid', theme: 'auto', hand: 'some', palette: 'classic', size: 'm', tilt: 'on', motion: 'auto', cursor: 'pencil', holiday: 'auto' };
  // Holiday looks switch on by themselves around these dates (local time), unless turned off.
  function holidayOn(now) {
    var m = now.getMonth() + 1, d = now.getDate(), y = now.getFullYear();
    var nov1 = new Date(y, 10, 1).getDay();
    var tg = 1 + ((4 - nov1 + 7) % 7) + 21; // Thanksgiving: 4th Thursday of November
    var tgStart = new Date(y, 10, tg - 3), tgEnd = new Date(y, 10, tg + 3, 23, 59);
    if (now >= tgStart && now <= tgEnd) return 'thanksgiving';
    if ((m === 12 && d >= 30) || (m === 1 && d <= 2)) return 'newyear';
    if (m === 12 && d <= 26) return 'christmas';
    if (m === 2 && d >= 7 && d <= 14) return 'valentines';
    if (m === 3 && d >= 14 && d <= 17) return 'stpatricks';
    if ((m === 6 && d === 30) || (m === 7 && d <= 4)) return 'july4';
    if (m === 10 && d >= 17) return 'halloween';
    return null;
  }
  var s = {};
  try { s = JSON.parse(localStorage.getItem('tl.appearance') || '{}') || {}; } catch (e) { s = {}; }
  var cfg = {};
  for (var k in DEFAULTS) cfg[k] = s[k] || DEFAULTS[k];
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function apply(c) {
    var r = document.documentElement;
    // Graphite (the default look) is always dark, flat and typeset; the notebook settings apply only to the Notebook look.
    var g = c.look !== 'notebook';
    r.dataset.look = g ? 'graphite' : 'notebook';
    if (g) r.dataset.ink = c.ink; else delete r.dataset.ink; // Graphite's one accent color
    r.dataset.theme = g ? 'chalk' : c.theme === 'auto' ? (mq && mq.matches ? 'chalk' : 'paper') : c.theme;
    r.dataset.paper = g ? 'plain' : c.paper; r.dataset.hand = g ? 'none' : c.hand; r.dataset.palette = g ? 'classic' : c.palette;
    r.dataset.size = c.size; r.dataset.tilt = g ? 'off' : c.tilt;
    if (c.motion === 'auto') delete r.dataset.motion; else r.dataset.motion = c.motion;
    r.dataset.cursor = g ? 'system' : c.cursor;
    var h = c.holiday === 'auto' ? holidayOn(new Date()) : c.holiday === 'off' ? null : c.holiday;
    if (h) r.dataset.holiday = h; else delete r.dataset.holiday;
  }
  apply(cfg);
  // First visit this session: cover the page with the launch pad until the rocket takes off (ui/loader.js).
  try {
    var calm = cfg.motion === 'off' || (cfg.motion === 'auto' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!calm && sessionStorage.getItem('tl.launched') !== '1') document.documentElement.classList.add('prelaunch');
  } catch (e) { /* storage blocked: no launch */ }
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (window.TLAppearance.get().theme === 'auto') apply(window.TLAppearance.get()); });
  window.TLAppearance = {
    DEFAULTS: DEFAULTS,
    holidayOn: holidayOn,
    get: function () { return cfg; },
    set: function (key, value) {
      cfg[key] = value;
      try {
        localStorage.setItem('tl.appearance', JSON.stringify(cfg));
        localStorage.setItem('tl.appearanceAt', new Date().toISOString()); // lets sign-in sync pick the newest settings
      } catch (e) { /* private mode: applies for this visit only */ }
      apply(cfg);
      document.dispatchEvent(new CustomEvent('tl:appearance', { detail: cfg }));
    },
    reset: function () {
      cfg = {}; for (var k in DEFAULTS) cfg[k] = DEFAULTS[k];
      try { localStorage.removeItem('tl.appearance'); localStorage.removeItem('tl.appearanceAt'); } catch (e) { /* ignore */ }
      apply(cfg);
      document.dispatchEvent(new CustomEvent('tl:appearance', { detail: cfg }));
    },
    // Replace every setting at once (used when settings arrive from the student's account).
    load: function (next, at) {
      cfg = {}; for (var k in DEFAULTS) cfg[k] = (next && next[k]) || DEFAULTS[k];
      try {
        localStorage.setItem('tl.appearance', JSON.stringify(cfg));
        if (at) localStorage.setItem('tl.appearanceAt', at);
      } catch (e) { /* ignore */ }
      apply(cfg);
      document.dispatchEvent(new CustomEvent('tl:appearance', { detail: cfg }));
    },
  };
})();
