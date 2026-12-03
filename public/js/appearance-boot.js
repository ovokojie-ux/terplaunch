// Runs before first paint (loaded without defer in <head>) so the page never flashes the wrong theme.
(function () {
  var DEFAULTS = { paper: 'grid', theme: 'auto', hand: 'some', palette: 'classic', size: 'm', tilt: 'on', motion: 'auto' };
  var s = {};
  try { s = JSON.parse(localStorage.getItem('tl.appearance') || '{}') || {}; } catch (e) { s = {}; }
  var cfg = {};
  for (var k in DEFAULTS) cfg[k] = s[k] || DEFAULTS[k];
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function apply(c) {
    var r = document.documentElement;
    r.dataset.theme = c.theme === 'auto' ? (mq && mq.matches ? 'chalk' : 'paper') : c.theme;
    r.dataset.paper = c.paper; r.dataset.hand = c.hand; r.dataset.palette = c.palette;
    r.dataset.size = c.size; r.dataset.tilt = c.tilt;
    if (c.motion === 'auto') delete r.dataset.motion; else r.dataset.motion = c.motion;
  }
  apply(cfg);
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (window.TLAppearance.get().theme === 'auto') apply(window.TLAppearance.get()); });
  window.TLAppearance = {
    DEFAULTS: DEFAULTS,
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
