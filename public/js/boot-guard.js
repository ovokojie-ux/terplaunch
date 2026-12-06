// Runs before the site's code (a plain script in <head>). If the site can't start, for example because the
// browser kept old copies of some files from before an update, it fetches fresh copies of every script and
// reloads once. If that doesn't help, it replaces the stuck loading screen with a message and a Reload button
// instead of leaving a blank page. main.js calls window.tlBooted() once the first page has drawn.
(function () {
  var booted = false, handled = false, KEY = 'tl.bootRetry';
  var tried = function () { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return true; } };

  window.tlBooted = function () {
    booted = true;
    try { sessionStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
  };

  function scripts() {
    var out = [];
    try {
      performance.getEntriesByType('resource').forEach(function (r) {
        var u = new URL(r.name);
        if (u.origin === location.origin && /\.m?js$/.test(u.pathname) && out.indexOf(u.pathname) < 0) out.push(u.pathname);
      });
    } catch (e) { /* old browser */ }
    if (out.indexOf('/js/main.js') < 0) out.push('/js/main.js');
    return out;
  }

  function showMessage() {
    var root = document.documentElement;
    root.classList.remove('prelaunch');
    var loader = document.querySelector('.loader');
    if (loader) loader.hidden = true;
    var box = document.createElement('div');
    box.setAttribute('role', 'alert');
    box.style.cssText = 'max-width:34rem;margin:15vh auto;padding:1.25rem 1.5rem;font:1.05rem/1.5 system-ui,sans-serif;background:#fffdf5;color:#1d2433;border:2px solid #22304f;border-radius:10px';
    box.innerHTML = '<p style="margin:0 0 .6rem;font-weight:700">TerpLaunch didn’t start.</p>' +
      '<p style="margin:0 0 .9rem">Your browser may still have parts of an older version. Press <b>Ctrl+Shift+R</b> (on a Mac, <b>Cmd+Shift+R</b>) to reload everything. If you run TerpLaunch yourself, stop it and start it again after updating.</p>' +
      '<button type="button" style="font:inherit;padding:.4rem 1rem;border-radius:6px;border:2px solid #22304f;background:#22304f;color:#fff;cursor:pointer">Reload</button>';
    box.querySelector('button').onclick = function () { location.reload(); };
    var main = document.getElementById('main');
    if (main) { main.innerHTML = ''; main.appendChild(box); } else document.body.appendChild(box);
  }

  function fail() {
    if (booted || handled) return;
    handled = true;
    if (tried() || !window.fetch) return showMessage();
    try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* storage blocked */ }
    // cache: 'reload' skips the browser's stored copy and stores the fresh one.
    Promise.all(scripts().map(function (p) { return fetch(p, { cache: 'reload' }).catch(function () {}); }))
      .then(function () { location.reload(); }, showMessage);
  }

  window.addEventListener('error', function (e) {
    // Only errors from the site's own scripts while starting up (not images, extensions or later errors).
    if (booted) return;
    var src = (e && e.filename) || '';
    if (src && src.indexOf(location.origin) !== 0) return;
    fail();
  });
  window.addEventListener('load', function () { setTimeout(function () { if (!booted) fail(); }, 4000); });
})();
