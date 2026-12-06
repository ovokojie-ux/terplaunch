// S1 Route map: majors are lines, careers are stations, shared careers are transfer stations.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutRoutes, metroPath, GEOM } from '../shared/routeLayout.js';

const stations = { s1: { lines: ['a', 'b'] }, s2: { lines: ['a', 'b', 'c'] }, s3: { lines: ['b', 'c'] }, a1: { lines: ['a'] }, a2: { lines: ['a'] }, b1: { lines: ['b'] }, c1: { lines: ['c'] }, c2: { lines: ['c'] } };
const lines = [{ id: 'a', stops: ['s1', 's2', 'a1', 'a2'] }, { id: 'b', stops: ['s1', 's2', 's3', 'b1'] }, { id: 'c', stops: ['s2', 's3', 'c1', 'c2'] }];

test('route map layout: transfers in the middle, own stops on own rows, no line through a station it skips', () => {
  const L = layoutRoutes(lines, stations);
  const at = Object.fromEntries(L.stations.map(s => [s.code, s]));
  assert.deepEqual(['s2', 's1', 's3'].map(c => at[c].shared), [true, true, true]);
  assert.ok(at.s2.col < at.s1.col && at.s1.col < at.s3.col, 'shared by more lines first, then top to bottom');
  assert.equal(L.lines.find(l => l.id === 'b').row, 1, 'the line that shares the most goes in the middle');
  for (const l of L.lines) {
    const own = L.stations.filter(s => !s.shared && s.lines[0] === l.id);
    for (const s of own) assert.equal(s.y, l.y, `${s.code} sits on its line's row`);
  }
  // Each station's position is only on the paths of lines that stop there (no ghost stops).
  for (const s of L.stations) for (const l of L.lines) {
    const passes = new RegExp(`[ML]${s.x} (${s.y}|${s.y - GEOM.sep}|${s.y + GEOM.sep}|${s.y - GEOM.sep / 2}|${s.y + GEOM.sep / 2})(?![\\d.])`).test(l.path);
    assert.equal(passes, s.lines.includes(l.id), `${l.id} at ${s.code}`);
  }
  assert.ok(L.width > 0 && L.height > 0);
  for (const l of L.lines) assert.equal(l.start[1], l.y, 'each line starts at its badge on its own row');
});

test('route map layout: one line, and lines that share nothing', () => {
  const one = layoutRoutes([{ id: 'a', stops: ['a1', 'a2'] }], stations);
  assert.equal(one.stations.length, 2);
  assert.ok(one.stations.every(s => !s.shared));
  const apart = layoutRoutes([{ id: 'a', stops: ['a1'] }, { id: 'c', stops: ['c1'] }], stations);
  assert.ok(apart.stations.every(s => !s.shared));
  assert.equal(metroPath([[0, 0], [100, 0]]), 'M0 0 L100 0');
  assert.match(metroPath([[0, 0], [112, 128]]), /L20.2 0 L91.8 128 L112 128$/, 'bends only between stations');
});

test('route map API: lines, transfer stations, majors to add', async () => {
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal((await fetch(`${base}/find/route-map`)).status, 200);
    for (const f of ['/js/pages/routemap.js', '/shared/routeLayout.js']) assert.equal((await fetch(base + f)).status, 200, f);
    const r = await (await fetch(`${base}/api/route-map?majors=computer-science,information-science,mathematics,economics`)).json();
    assert.deepEqual(r.lines.map(l => l.id), ['computer-science', 'information-science', 'mathematics'], 'three lines at most');
    const shared = Object.values(r.stations).filter(s => s.lines.length > 1);
    assert.ok(shared.some(s => s.title === 'Software Developers'), 'CS and Information Science both lead to software jobs');
    for (const l of r.lines) {
      assert.ok(l.stops.length && l.stops.every(c => r.stations[c].lines.includes(l.id)), `${l.id} only stops where it leads`);
      assert.ok(!l.stops.some(c => / All Other$/.test(r.stations[c].title)), 'no catch-all stations');
      assert.equal(l.stops.length + l.more.length <= l.total, true);
    }
    assert.ok(r.neighbors.length && !r.neighbors.some(n => r.lines.some(l => l.id === n.id)), 'majors to add are not already lines');
    assert.match(r.about.crosswalk.url, /onetcenter\.org/);
    assert.equal((await fetch(`${base}/api/route-map`)).status, 400);
    assert.equal((await fetch(`${base}/api/route-map?majors=not-a-major`)).status, 404);
  } finally { server.close(); }
  const { SECTIONS } = await import('../public/js/features.js');
  const s1 = SECTIONS.find.groups.flatMap(([, l]) => l).find(f => f.id === 'S1');
  assert.equal(s1.href, '/find/route-map');
});
