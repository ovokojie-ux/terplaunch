// Allowed Appearance settings. Used by the server to clean synced settings (the browser's
// /js/appearance-boot.js keeps its own copy of the defaults so it can run before anything loads).
export const APPEARANCE_OPTIONS = {
  look: ['graphite', 'notebook'],
  ink: ['blue', 'pink', 'yellow', 'clay', 'white'],
  paper: ['grid', 'lined', 'dots', 'plain'],
  theme: ['auto', 'paper', 'chalk'],
  hand: ['more', 'some', 'none'],
  palette: ['classic', 'terps', 'highlighter'],
  size: ['s', 'm', 'l'],
  tilt: ['on', 'off'],
  motion: ['auto', 'on', 'off'],
  cursor: ['pencil', 'pen', 'highlighter', 'crayon', 'rocket', 'candycane', 'system'],
  holiday: ['auto', 'off', 'christmas', 'newyear', 'valentines', 'stpatricks', 'july4', 'halloween', 'thanksgiving'],
};
export const APPEARANCE_DEFAULTS = { look: 'graphite', ink: 'blue', paper: 'grid', theme: 'auto', hand: 'some', palette: 'classic', size: 'm', tilt: 'on', motion: 'auto', cursor: 'pencil', holiday: 'auto' };

export function sanitizeAppearance(input) {
  const a = input && typeof input === 'object' ? input : {};
  const out = {};
  for (const [k, allowed] of Object.entries(APPEARANCE_OPTIONS)) out[k] = allowed.includes(a[k]) ? a[k] : APPEARANCE_DEFAULTS[k];
  return out;
}
