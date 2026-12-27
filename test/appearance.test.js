// Appearance settings: the new cursor and holiday options, and which holiday is on for a date.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { sanitizeAppearance, APPEARANCE_OPTIONS } from '../shared/appearance.js';

// Run the real boot script (it runs in the browser before the page paints) with a fake page.
function boot(saved = {}) {
  const store = { 'tl.appearance': JSON.stringify(saved) };
  const root = { dataset: {}, classList: { add() {}, remove() {} } };
  const ctx = {
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
    sessionStorage: { getItem: () => '1', setItem() {} },
    document: { documentElement: root, dispatchEvent() {} },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
  };
  ctx.window = ctx;
  ctx.window.matchMedia = () => ({ matches: false, addEventListener() {} });
  vm.runInNewContext(fs.readFileSync(new URL('../public/js/appearance-boot.js', import.meta.url), 'utf8'), ctx);
  return { api: ctx.window.TLAppearance, root };
}

test('holiday looks switch on around each holiday', () => {
  const { api } = boot();
  const on = (y, m, d) => api.holidayOn(new Date(y, m - 1, d, 12));
  assert.equal(on(2026, 12, 4), 'christmas');
  assert.equal(on(2026, 12, 26), 'christmas');
  assert.equal(on(2026, 12, 31), 'newyear');
  assert.equal(on(2027, 1, 2), 'newyear');
  assert.equal(on(2027, 1, 3), null);
  assert.equal(on(2027, 2, 14), 'valentines');
  assert.equal(on(2027, 3, 17), 'stpatricks');
  assert.equal(on(2027, 7, 4), 'july4');
  assert.equal(on(2026, 10, 31), 'halloween');
  assert.equal(on(2026, 11, 1), null);
  // Thanksgiving 2026 is Thursday, Nov 26: on from Monday to Sunday (Nov 23–29).
  assert.equal(on(2026, 11, 23), 'thanksgiving');
  assert.equal(on(2026, 11, 29), 'thanksgiving');
  assert.equal(on(2026, 11, 30), null);
  // Thanksgiving 2027 is Nov 25, so its week ends Nov 28.
  assert.equal(on(2027, 11, 28), 'thanksgiving');
  assert.equal(on(2027, 5, 1), null);
});

test('settings pick the holiday, the cursor, or turn holidays off', () => {
  assert.equal(boot({ look: 'notebook' }).root.dataset.cursor, 'pencil');
  assert.equal(boot({ look: 'notebook', cursor: 'rocket' }).root.dataset.cursor, 'rocket');
  assert.equal(boot({ holiday: 'halloween' }).root.dataset.holiday, 'halloween');
  assert.equal(boot({ holiday: 'off' }).root.dataset.holiday, undefined);
  const { api, root } = boot({ look: 'notebook' });
  api.set('holiday', 'valentines');
  assert.equal(root.dataset.holiday, 'valentines');
  api.set('cursor', 'system');
  assert.equal(root.dataset.cursor, 'system');
});

test('Graphite is the default look: always dark, flat, normal cursor', () => {
  const { api, root } = boot({ theme: 'paper', paper: 'lined', hand: 'more', tilt: 'on', cursor: 'rocket' });
  assert.equal(root.dataset.look, 'graphite');
  assert.equal(root.dataset.theme, 'chalk');
  assert.equal(root.dataset.paper, 'plain');
  assert.equal(root.dataset.hand, 'none');
  assert.equal(root.dataset.tilt, 'off');
  assert.equal(root.dataset.cursor, 'system');
  api.set('look', 'notebook');
  assert.equal(root.dataset.look, 'notebook');
  assert.equal(root.dataset.theme, 'paper', 'the notebook look keeps the saved notebook settings');
  assert.equal(root.dataset.paper, 'lined');
  assert.equal(root.dataset.cursor, 'rocket');
  assert.equal(sanitizeAppearance({}).look, 'graphite');
  assert.equal(sanitizeAppearance({ look: 'neon' }).look, 'graphite');
});

test('Graphite has an ink color you can pick; Notebook ignores it', () => {
  const { api, root } = boot({});
  assert.equal(root.dataset.ink, 'blue', 'blue is the default ink');
  for (const ink of ['pink', 'yellow', 'clay', 'white']) { api.set('ink', ink); assert.equal(root.dataset.ink, ink); }
  api.set('look', 'notebook');
  assert.equal(root.dataset.ink, undefined);
  assert.equal(sanitizeAppearance({ ink: 'clay' }).ink, 'clay');
  assert.equal(sanitizeAppearance({ ink: 'neon' }).ink, 'blue');
  const css = fs.readFileSync(new URL('../public/css/graphite.css', import.meta.url), 'utf8');
  for (const ink of ['pink', 'yellow', 'clay', 'white']) assert.match(css, new RegExp(`data-ink="${ink}"`));
  const drawer = fs.readFileSync(new URL('../public/js/ui/appearance.js', import.meta.url), 'utf8');
  assert.match(drawer, /\['ink', 'Ink color'/);
});

test('synced settings are cleaned on the server', () => {
  const a = sanitizeAppearance({ cursor: 'laser', holiday: 'christmas', theme: 'chalk' });
  assert.equal(a.cursor, 'pencil');
  assert.equal(a.holiday, 'christmas');
  assert.equal(a.theme, 'chalk');
  // Every cursor has a picture, plus a "clickable" one used over links and buttons, and the styles use both.
  const css = fs.readFileSync(new URL('../public/css/header.css', import.meta.url), 'utf8');
  for (const c of APPEARANCE_OPTIONS.cursor.filter(c => c !== 'system')) {
    for (const f of [`${c}.svg`, `${c}-go.svg`]) {
      assert.ok(fs.existsSync(new URL(`../public/img/cursors/${f}`, import.meta.url)), f);
      assert.ok(css.includes(`/img/cursors/${f}`), `header.css uses ${f}`);
    }
  }
});
