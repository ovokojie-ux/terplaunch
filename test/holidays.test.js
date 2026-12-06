// Holiday looks: each holiday has its own decorations (lights are only for Christmas), in its own colors.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APPEARANCE_OPTIONS } from '../shared/appearance.js';
import { DECOR } from '../public/js/ui/seasonal.js';

test('holidays: every holiday has its own decorations, and only Christmas has lights', () => {
  const hols = APPEARANCE_OPTIONS.holiday.filter(h => !['auto', 'off'].includes(h));
  const css = readFileSync(new URL('../public/css/holidays.css', import.meta.url), 'utf8');
  const shapes = new Set();
  for (const h of hols) {
    assert.ok(DECOR[h], `${h} has decorations`);
    const first = DECOR[h].item(0);
    const shape = typeof first === 'string' ? 'bulb' : first.shape;
    if (h !== 'christmas') assert.notEqual(shape, 'bulb', `${h} has no lights`);
    shapes.add(shape);
    assert.match(css, new RegExp(`data-holiday="${h}"\\] \\{ --tab1`), `${h} keeps its color palette`);
  }
  assert.equal(shapes.size, hols.length, 'no two holidays hang the same thing');
  assert.equal(DECOR.christmas.falling, 'snow');
});
