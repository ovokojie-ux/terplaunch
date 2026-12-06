// Route map (S1) layout: majors are subway lines, careers are stations. Pure geometry, no DOM, so it's tested.
//
//   layoutRoutes(lines, stations) → { width, height, lines: [{ id, row, y, path, points }], stations: [{ code, x, y, lines, shared }] }
//   lines: [{ id, stops: [code] }]   stations: { [code]: { lines: [lineId] } }
//
// Each line runs along its own row. Careers only one line leads to sit on that row, split before and after a
// middle block. Transfer stations (careers two or more lines lead to) each get a column in the middle block, on
// the row of the member line nearest the middle of its members; the other members bend to reach it. So a line
// never passes through a station it doesn't stop at, and bends only happen between columns.
export const GEOM = { col: 112, row: 128, left: 290, top: 150, right: 130, bottom: 40, sep: 7 };

export function layoutRoutes(lines = [], stations = {}, g = GEOM) {
  const ids = new Set(lines.map(l => l.id));
  const isShared = code => (stations[code]?.lines || []).filter(id => ids.has(id)).length > 1;
  // Rows: the line that shares the most with the others goes in the middle, so transfers sit between rows.
  const sharing = l => l.stops.filter(isShared).length;
  const order = lines.map((l, i) => i);
  if (lines.length === 3) { const mid = order.reduce((a, b) => (sharing(lines[b]) > sharing(lines[a]) ? b : a), 0); order.splice(order.indexOf(mid), 1); order.splice(1, 0, mid); }
  const rowOf = new Map(order.map((i, r) => [lines[i].id, r]));
  // Transfer stations: those shared by more lines first, then ordered by where their members sit, top to bottom.
  const sharedCodes = [...new Set(lines.flatMap(l => l.stops.filter(isShared)))];
  const members = code => stations[code].lines.filter(id => rowOf.has(id)).map(id => rowOf.get(id)).sort((a, b) => a - b);
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  sharedCodes.sort((a, b) => members(b).length - members(a).length || mean(members(a)) - mean(members(b)) || a.localeCompare(b));
  const own = lines.map(l => l.stops.filter(c => !isShared(c)));
  const leftN = own.map(o => Math.ceil(o.length / 2));
  const c0 = Math.max(0, ...leftN);
  const at = new Map(); // code → { col, row }
  sharedCodes.forEach((code, k) => {
    const m = members(code), mid = mean(m);
    // Between its members' rows when no other line runs there; else on the member row nearest the middle.
    const clear = !lines.some((_, r) => r > m[0] && r < m.at(-1) && !m.includes(r));
    const row = clear ? mid : m.reduce((best, r) => (Math.abs(r - mid) < Math.abs(best - mid) ? r : best), m[0]);
    at.set(code, { col: c0 + k, row });
  });
  // Lines that share a transfer station pass through it side by side, in row order, `sep` apart.
  const offset = (code, lineRow) => { const m = members(code); return m.length > 1 ? (m.indexOf(lineRow) - (m.length - 1) / 2) * g.sep : 0; };
  const cAfter = c0 + sharedCodes.length;
  const X = col => g.left + col * g.col, Y = row => g.top + row * g.row;
  const outLines = lines.map((l, li) => {
    const i = rowOf.get(l.id), mine = own[li];
    const stops = [
      ...mine.slice(0, leftN[li]).map((code, k) => ({ code, col: c0 - leftN[li] + k, row: i })),
      ...sharedCodes.filter(c => l.stops.includes(c)).map(code => ({ code, ...at.get(code) })),
      ...mine.slice(leftN[i]).map((code, k) => ({ code, col: cAfter + k, row: i })),
    ];
    for (const s of stops) if (!at.has(s.code)) at.set(s.code, { col: s.col, row: s.row });
    const pts = stops.map(s => [X(s.col), Y(s.row) + (isShared(s.code) ? offset(s.code, i) : 0)]);
    // Every line starts at its letter badge, at the left edge on its own row.
    const start = [g.left - g.col * 0.9, Y(i)];
    return { id: l.id, row: i, y: Y(i), start, points: pts, path: metroPath([start, ...pts], { col: g.col, home: Y(i) }) };
  });
  const cols = Math.max(1, ...[...at.values()].map(p => p.col + 1));
  return {
    width: g.left + (cols - 1) * g.col + g.right,
    height: g.top + Math.max(0, lines.length - 1) * g.row + g.bottom,
    lines: outLines,
    stations: [...at.entries()].map(([code, p]) => {
      const sh = isShared(code), m = sh ? members(code) : [];
      return { code, x: X(p.col), y: Y(p.row), col: p.col, row: p.row, shared: sh, span: sh ? [offset(code, m[0]), offset(code, m.at(-1))] : [0, 0], lines: (stations[code]?.lines || []).filter(id => rowOf.has(id)) };
    }),
  };
}

/**
 * Straight along the row, bending only in the gap next to a station: a line leaving a transfer station goes
 * back to its own row (`home`) right away and rides it until the gap before its next stop. Its own row holds
 * only its own stops, so it never runs through a station it doesn't stop at.
 */
export function metroPath(pts, { col = GEOM.col, home = null } = {}) {
  if (!pts.length) return '';
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  const bend = (x1, y1, x2, y2) => {
    if (y1 === y2) return ` L${x2} ${y2}`;
    const h = Math.min((x2 - x1) * 0.18, col * 0.18);
    return ` L${(x1 + h).toFixed(1)} ${y1} L${(x2 - h).toFixed(1)} ${y2} L${x2} ${y2}`;
  };
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
    if (x2 - x1 > col * 1.5 && home != null && (y1 !== home || y2 !== home)) {
      const a = x1 + col, b = x2 - col;
      d += bend(x1, y1, a, home) + ` L${b} ${home}` + bend(b, home, x2, y2);
    } else d += bend(x1, y1, x2, y2);
  }
  return d;
}
