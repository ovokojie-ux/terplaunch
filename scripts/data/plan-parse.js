// Reads a semester-by-semester plan out of a plan document's positioned text.
//
// Input: "cells", each a piece of text with where it sits: { p: page, x0, x1, y0, y1, t: text }.
//   PDF  → one cell per run of words on a line (a wide gap starts a new cell), in points.
//   Sheet → one cell per spreadsheet cell, with x = column and y = row.
// Output: { terms: [{ label, year, season, items: [{ text, credits }], total }], total, problems: [] }.
//
// How: plans are grids. Season headers ("Fall", "Spring", "Year 1: Fall", "Fall Semester") mark the columns;
// "Year 1"…"Year 4" labels or repeated header rows mark the rows. Each column's classes share a left edge, so the
// column starts at the left edge most of its lines share. Numbers in a column are credits for the line they sit on.
// A semester ends at its "Total" line, the next header, or the next year. Nothing is guessed: text is kept as
// written, and the result says what it couldn't check (see `problems`).

const SEASON = /^(?:(?:year\s*(\d|one|two|three|four|five)\s*[:\-–]?\s*)|(?:(first|second|third|fourth|freshman|sophomore|junior|senior)(?:\s+year)?\s*[:\-–]?\s*))?(fall|spring|winter|summer)(?:\s+(?:semester|term))?(?:\s*\(?(?:optional|\d{4}|\d{1,2}\s*credits?)\)?)?\s*(\d)?:?$/i;
const SEM_N = /^semester\s*(\d{1,2})$/i;
const YEAR = /^(?:year\s*(\d|one|two|three|four|five)|(first|second|third|fourth|freshman|sophomore|junior|senior)(?:\s+year)?)\s*\**\s*:?$/i;
const WORD_N = { one: 1, two: 2, three: 3, four: 4, five: 5, first: 1, second: 2, third: 3, fourth: 4, freshman: 1, sophomore: 2, junior: 3, senior: 4 };
const yearNum = (a, b) => (a ? (/^\d$/.test(a) ? +a : WORD_N[a.toLowerCase()]) : b ? WORD_N[b.toLowerCase()] : null);

const CREDIT = /^(?:\d{1,2}(?:\.\d)?|\d{1,2}\s*-\s*\d{1,2}|\d\s*\/\s*\d(?:\s*\/\s*\d)*|\d\s*(?:&|\+|or)\s*\d|\(\d\))$/i;
const SKIP = /^(?:course(?:s|\s*#|\s*numbers?|\s*codes?|\s*title)?|credits?|credit\(s\)|cr\.?|crs\.?|grade|course\s+credits?|course\s+credit\s+grade|credit\s+grade|sem\.?|term|completed|notes?:?|required benchmarks|benchmarks?)$/i;
const TOTAL = /^(?:semester\s+)?total(?:\s+(?:semester\s+|term\s+)?(?:credits?|hours))?(?:\s+(?:for\s+)?(?:the\s+)?semester)?:?\s*(\d{1,2}(?:\s*-\s*\d{1,2})?)?$|^(?:credits?|total)\s*[:=]\s*(\d{1,2})$|^credit\s+total:?$/i;
const STOP = /^(?:;|[^a-z]*\d+\s+credits\s+must\s+be|total\s+(?:credits?\s+)?(?:for\s+)?(?:the\s+)?degree|final\s+credit\s+total|total\s+degree\s+credits|total\s+credits?\s*(?:=|:)?\s*1[0-4]\d|minimum\s+(?:of\s+)?1[0-4]\d|notes?:|general\s+education\s+requirements|requirements\s+for\s+graduation|\*|²)/i;

// A line that starts a new class or slot (a course code, an elective, a Gen Ed), never the rest of the line before.
const NEW_LINE = /^(?:[A-Z]{4}\s?\d|[A-Z]{4}\s+(?:\d|[A-Z][a-z]|[A-Z]{2,4}\b)|elective|gen\s?ed|upper|lower|natural|humanities|history|oral|professional|scholarship|math)/i;

// A banner across a semester ("YEARLONG INTERNSHIP"), not a class.
const BANNER = /^(?:year\s*-?\s*long(?:\s+internship)?|internship)$/i;

const norm = s => String(s || '').replace(/&apos;/g, "'").replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Header cells: every season header and year label, with its numbers. */
function headers(cells) {
  const seasons = [], years = [];
  for (const c of cells) {
    const t = norm(c.t);
    if (t.length > 40) continue;
    let m = t.match(SEASON);
    if (m) { seasons.push({ ...c, season: m[3][0].toUpperCase() + m[3].slice(1).toLowerCase(), year: yearNum(m[1], m[2]) || (m[4] ? null : null), total: +(t.match(/\((\d{1,2})\s*credits?\)/i)?.[1]) || null }); continue; }
    m = t.match(SEM_N);
    if (m) { seasons.push({ ...c, season: null, sem: +m[1], year: null }); continue; }
    m = t.match(YEAR);
    if (m) years.push({ ...c, year: yearNum(m[1], m[2]) });
  }
  // Plain "Fall"/"Spring" headings with one dated "Spring 2024" among them: the dated one is a legend, not a semester.
  const dated = seasons.filter(x => /\d{4}/.test(x.t)), plain = seasons.filter(x => !/\d{4}/.test(x.t));
  return { seasons: plain.length >= 4 && dated.length <= 1 ? plain : seasons, years };
}

const mid = c => (c.y0 + c.y1) / 2;
const sameRow = (a, b, tol) => Math.abs(mid(a) - mid(b)) <= tol;

/** Group season headers that sit on one line into header rows, top to bottom. */
function headerRows(seasons, tol) {
  const rows = [];
  for (const s of [...seasons].sort((a, b) => a.p - b.p || mid(a) - mid(b) || a.x0 - b.x0)) {
    const r = rows.find(r => r.p === s.p && sameRow(r.cells[0], s, tol));
    if (r) r.cells.push(s); else rows.push({ p: s.p, cells: [s] });
  }
  for (const r of rows) r.cells.sort((a, b) => a.x0 - b.x0);
  return rows;
}

/**
 * Parse one document's cells. `unit` says how far apart things are: { lineTol, edgeTol, gapLines } in the cells'
 * own units (points for PDFs, 1 for sheets).
 */
export function parsePlan(cells, unit = UNIT.pdf) {
  cells = cells.map(c => ({ ...c, t: norm(c.t) })).filter(c => c.t);
  // Footnote numbers set as raised digits come out as "BMGT110 1" / "(DSNS) 2 non-major". When the page has the
  // footnote itself ("1 BMGT110 is only required…"), write the number as the raised mark it is: "BMGT110¹".
  const marks = new Set(cells.filter(c => c.t.length > 30 && /^[1-9] [A-Z]/.test(c.t)).map(c => c.t[0]));
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const footmark = s => (marks.size ? s.replace(/(\)|\b[A-Z]{4}\d{3}[A-Z]?) ([1-9])(?= |$)/g, (m, a, d) => (marks.has(d) ? a + SUP[d] : m)) : s);
  cells = cells.flatMap(splitLeadingCredit);
  const { seasons, years } = headers(cells);
  const rows = headerRows(seasons, unit.lineTol).filter(r => r.cells.length >= 1);
  const problems = [];
  if (!rows.length) return { terms: [], total: null, problems: ['no Fall/Spring headers'] };

  // Bands: a header row and the area under it, down to the next header row (or the page end).
  const bands = [];
  rows.forEach((r, i) => {
    const next = rows[i + 1];
    // Below the header's middle (a tall header box can overlap the first row of classes by a point or two).
    const top = Math.max(...r.cells.map(c => mid(c) + unit.lineTol / 4));
    const bottom = next && next.p === r.p ? Math.min(...next.cells.map(c => c.y0)) : Infinity;
    // The year: in the header itself, else a "Year N" label on the header's line or just above it.
    let year = r.cells.find(c => c.year)?.year || null;
    if (!year) {
      const above = years.filter(y => y.p === r.p && y.y0 <= top + unit.lineTol && y.y1 >= Math.min(...r.cells.map(c => c.y0)) - unit.lineTol * 4)
        .sort((a, b) => b.y0 - a.y0);
      year = above[0]?.year || null;
    }
    // Year labels under one header row split it into one band per year (a single Fall/Spring header on top).
    const under = years.filter(y => y.p === r.p && y.y0 >= Math.min(...r.cells.map(c => c.y0)) - unit.lineTol && y.y0 < bottom).sort((a, b) => a.y0 - b.y0);
    if (under.length >= 2 && !r.cells.some(c => c.year)) {
      under.forEach((y, k) => bands.push({ p: r.p, row: r, top: y.y0 - unit.lineTol / 2, bottom: under[k + 1] ? under[k + 1].y0 - unit.lineTol / 2 : bottom, year: y.year, split: true }));
    } else {
      bands.push({ p: r.p, row: r, top, bottom, year });
    }
  });

  // Number the years in order when the plan doesn't say.
  let lastYear = 0;
  for (const b of bands) {
    if (b.row.cells.some(c => c.year) && b.row.cells.length > 1 && new Set(b.row.cells.map(c => c.year)).size > 1) continue; // each header has its own year
    if (!b.year) b.year = lastYear + 1;
    lastYear = b.year;
  }

  // A plan that starts at "Year 2" with no Year 1 heading anywhere: Year 1 is the rows straight above, in the same
  // columns (the title sits where its heading would be). Read them when there's a run of credits there.
  const first = bands[0];
  if (first && first.year === 2 && !bands.some(b => b.year === 1)) {
    const headY = Math.min(...first.row.cells.map(c => c.y0));
    const left = Math.min(...first.row.cells.map(c => c.x0));
    const above = cells.filter(c => c.p === first.p && c.y1 < headY && c.x0 > left && CREDIT.test(c.t)).sort((a, b) => b.y0 - a.y0);
    const run = [];
    for (const c of above) { if ((run.length ? run[run.length - 1].y0 : headY) - c.y1 > unit.line * 2) break; run.push(c); }
    if (new Set(run.map(c => Math.round(c.y0))).size >= 3) {
      const top = run[run.length - 1].y0 - unit.lineTol;
      bands.push({ p: first.p, row: { p: first.p, cells: first.row.cells.map(c => ({ ...c, y0: top - unit.lineTol, y1: top - 1, total: null })) }, top, bottom: headY, year: 1 });
    }
  }

  // Each column's left edge: the most common left edge of text lines at or left of the header's middle, right of
  // the previous column. Bands on one page with the same headers share their columns, so they're counted together
  // (a side note in one year can't outvote the classes in all four).
  const sig = b => `${b.p}:${b.row.cells.map(h => Math.round((h.x0 + h.x1) / 2 / (unit.edgeTol * 4))).join(',')}`;
  const bandCells = b => cells.filter(c => c.p === b.p && c.y0 >= b.top - unit.lineTol / 4 && mid(c) < b.bottom);
  const edgesFor = new Map();
  function edges(b) {
    const key = sig(b);
    if (edgesFor.has(key)) return edgesFor.get(key);
    const group = bands.filter(x => sig(x) === key);
    const heads = b.row.cells;
    const cols = [];
    heads.forEach((h, k) => {
      const hMid = (h.x0 + h.x1) / 2;
      // The first column starts right of a label on the header's line ("Year 1", "Requirements"): the side column
      // under it holds notes.
      const yearLeft = k ? [] : cells.filter(y => y.p === h.p && sameRow(y, h, unit.lineTol * 1.5) && y.x1 < h.x0 - unit.edgeTol && /^[A-Za-z][A-Za-z\s\d:]{2,30}$/.test(y.t)).map(y => y.x1);
      const prevEdge = k ? cols[k - 1].edge : yearLeft.length ? Math.max(...yearLeft) : -Infinity;
      const prevMid = k ? (heads[k - 1].x0 + heads[k - 1].x1) / 2 : -Infinity;
      const counts = new Map();
      for (const g of group) {
        const top = Math.max(...g.row.cells.map(x => x.y0));
        for (const c of bandCells(g)) {
          if (CREDIT.test(c.t) || SKIP.test(c.t) || headers([c]).seasons.length || headers([c]).years.length || c.y0 <= top - unit.lineTol / 4) continue;
          if (!(c.x0 > prevEdge + unit.edgeTol && c.x0 <= hMid + unit.edgeTol && c.x0 > prevMid - (hMid - prevMid) && c.x1 > Math.max(prevMid, prevEdge))) continue;
          const key = Math.round(c.x0 / unit.edgeTol);
          const e = counts.get(key) || { n: 0, min: Infinity };
          e.n++; e.min = Math.min(e.min, c.x0);
          counts.set(key, e);
        }
      }
      let best = null;
      for (const [key, e] of counts) {
        // Prefer the edge with the most lines; ties go to the one nearest the header.
        if (!best || e.n > best.n || (e.n === best.n && Math.abs(key * unit.edgeTol - hMid) < Math.abs(best.key * unit.edgeTol - hMid))) best = { key, ...e };
      }
      cols.push({ edge: best && best.n >= 2 ? best.min : h.x0, k });
    });
    edgesFor.set(key, cols);
    return cols;
  }

  const terms = [];
  for (const b of bands) {
    const inBand = bandCells(b);
    const heads = b.row.cells;
    const cols = edges(b).map((e, k) => ({ h: heads[k], edge: e.edge }));
    cols.forEach((col, k) => {
      // The last column is about as wide as the one before it (a notes column to its right isn't part of the plan).
      col.right = cols[k + 1] ? cols[k + 1].edge - unit.edgeTol / 2 : k ? col.edge + (col.edge - cols[k - 1].edge) * unit.lastWiden + unit.edgeTol : Infinity;
    });
    // Text that runs across a column's left edge (a side note set close to the first class): cut it at the edge.
    const pieces = [];
    for (const c of inBand) {
      const cut = c.w && !STOP.test(c.t) && cols.find(col => c.x0 < col.edge - unit.edgeTol && c.x1 > col.edge + unit.edgeTol);
      if (!cut) { pieces.push(c); continue; }
      const words = c.t.split(' ');
      const k = c.w.findIndex(x => x >= cut.edge - unit.edgeTol / 2);
      if (k <= 0 || words.length !== c.w.length) { pieces.push(c); continue; }
      pieces.push({ ...c, t: words.slice(0, k).join(' '), x1: cut.edge - unit.edgeTol, w: c.w.slice(0, k) });
      pieces.push({ ...c, t: words.slice(k).join(' '), x0: c.w[k], w: c.w.slice(k) });
    }

    // The plan ends for every column at a notes heading or footnote anywhere in the band, or at a line that runs
    // across two columns (a footnote set the full width of the page).
    const headTop = Math.max(...heads.map(h => h.y0));
    const span = cols.length > 1 ? cols[1].edge - cols[0].edge : Infinity;
    const stopY = Math.min(...inBand.filter(c => c.y0 > headTop + unit.lineTol / 4 && !headers([c]).seasons.length
      && (/^notes?\s*:?$/i.test(c.t) || (unit.wraps && c.x1 - c.x0 > span * 1.15 && c.x1 > cols[0].edge + span / 2))).map(c => c.y0));

    for (const col of cols) {
      const own = pieces.filter(c => c !== col.h && c.x0 >= col.edge - unit.edgeTol / 2 && c.x0 < col.right && c.y0 > col.h.y0 + unit.lineTol / 4 && c.y0 < stopY - unit.lineTol / 4)
        .sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
      // Where classes are written left of their credits, text right of the credits is a side note ("Total credits by
      // the end of this year"), not part of this semester.
      const numsAll = own.filter(c => CREDIT.test(c.t));
      if (numsAll.length >= 3) {
        const xs = numsAll.map(n => n.x1).sort((a, b) => a - b), credX = xs[Math.floor(xs.length / 2)];
        const words = own.filter(c => !CREDIT.test(c.t));
        // Text-then-credit layout: most credits have their class on the same line, to the left.
        const leftOf = numsAll.filter(n => words.some(w => w.x1 <= n.x0 && sameRow(w, n, unit.lineTol))).length;
        if (leftOf >= numsAll.length * 0.7) {
          // (A semester's total can sit further right: numbers on a "Total" line that starts in the column stay.)
          const totals = words.filter(w => TOTAL.test(w.t) && w.x0 <= credX);
          for (let k = own.length - 1; k >= 0; k--) {
            const c = own[k];
            if (c.x0 > credX + unit.edgeTol / 2 && !(CREDIT.test(c.t) && totals.some(w => sameRow(w, c, unit.lineTol * 1.5)))) own.splice(k, 1);
          }
        }
      }
      const nums = own.filter(c => CREDIT.test(c.t));
      const items = [];
      let total = null, lastY = null, end = Infinity;
      for (const c of own) {
        if (CREDIT.test(c.t)) continue;
        if (headers([c]).seasons.length) { end = c.y0; break; } // another header in this column: a band we didn't split
        if (STOP.test(c.t) && c.x0 < col.edge + unit.edgeTol * 3) { end = c.y0; break; }
        const tm = c.t.match(TOTAL);
        if (tm) {
          const n = tm[1] || tm[2];
          if (n) total = /-/.test(n) ? n.replace(/\s+/g, '') : +n;
          else {
            const num = nums.find(d => sameRow(d, c, unit.lineTol * 1.5) && d.x0 > c.x0 && /^\d{1,2}(\s*-\s*\d{1,2})?$/.test(d.t));
            if (num) total = /-/.test(num.t) ? num.t.replace(/\s+/g, '') : +num.t;
          }
          end = c.y0;
          break;
        }
        if (SKIP.test(c.t)) continue;
        if (lastY != null && c.y0 - lastY > unit.gapLines * unit.line && items.length) { end = c.y0; break; } // a big gap: the plan ended
        const prev = items[items.length - 1];
        if (prev && sameRow(prev.cell, c, unit.lineTol) && c.x0 > prev.cell.x1) {
          // More text on the same line within the column (a sheet's second text cell, a note): join it.
          prev.text = `${prev.text} ${c.t}`; prev.cell = { ...prev.cell, x1: c.x1 }; continue;
        }
        // A wrapped line: no credits beside the line before or this one, and it reads as the rest of that line.
        // A credit "beside" this line only counts when it's nearer this line than the one above (a credit centred on a
        // two-line class sits between them).
        const ownCredit = prev && nums.some(n => n.x0 > c.x0 && sameRow(n, c, unit.lineTol * 1.5) && Math.abs(mid(n) - mid(c)) < Math.abs(mid(n) - mid(prev.lines[prev.lines.length - 1])));
        // The line before has no credit of its own and this one does (a credit set at the bottom of a two-line class).
        const bare = prev && !nums.some(n => n.x0 > prev.cell.x0 && (prev.lines.some(l => sameRow(n, l, unit.lineTol * 1.5)) || (mid(n) >= prev.lines[0].y0 && mid(n) <= prev.lines[prev.lines.length - 1].y1)));
        const wrapped = unit.wraps && prev && c.y0 - prev.cell.y1 < unit.line * 0.8 && ((bare && ownCredit && !NEW_LINE.test(c.t) && !SKIP.test(prev.text) && !/\b\d$/.test(prev.text)) || (!ownCredit
          && (/[&,(\-/:]$|\b(or|and|of|in|to|the|for|with)$/i.test(prev.text) || /^[a-z)]/.test(c.t) || /^\([^()]*\)\**$/.test(c.t)
            // "Scholarship & Practice Outside" / "Major (DSSP)": the code that ends the class, on its own line
            || (/\([A-Z]{2,5}\)\**$/.test(c.t) && !/\(|[A-Z]{4}\s?\d/.test(prev.text) && !NEW_LINE.test(c.t) && nums.some(n => sameRow(n, prev.lines[0], unit.lineTol)) && !nums.some(n => sameRow(n, c, unit.lineTol * 1.5) && n.x0 > c.x0)) || (unbalanced(prev.text) && !NEW_LINE.test(c.t))
            // a credit set halfway between the two lines: one class written on two lines
            || nums.some(n => mid(n) > mid(prev.lines[prev.lines.length - 1]) + 1 && mid(n) < mid(c) - 1 && n.x0 > c.x0))));
        if (wrapped) { prev.text = `${prev.text} ${c.t}`; prev.cell = { ...prev.cell, y1: c.y1 }; prev.lines.push(c); lastY = c.y1; continue; }
        items.push({ text: c.t, credits: null, cell: c, lines: [c] });
        lastY = c.y1;
      }
      // Numbers: the credits for the class on their line (the nearest line, left of the number).
      for (const n of nums) {
        if (n.y0 >= end - unit.lineTol / 2) continue;
        let best = null;
        for (const it of items) {
          if (it.cell.x0 >= n.x0) continue;
          const d = Math.min(Math.abs(mid(it.cell) - mid(n)), ...it.lines.map(l => Math.abs(mid(l) - mid(n))));
          if (d <= unit.creditTol && (!best || d < best.d)) best = { it, d };
        }
        if (best && best.it.credits == null) best.it.credits = n.t.replace(/\s*(or|&|\+)\s*/gi, ' $1 ').replace(/\s*([-/])\s*/g, '$1').replace(/\s+/g, ' ').trim();
      }
      const season = col.h.season || (col.h.sem ? null : null);
      const year = col.h.year || b.year;
      terms.push({ year, season, sem: col.h.sem || null, total: total ?? col.h.total ?? null, items: items.map(({ text, credits }) => ({ text: footmark(tidy(text)), credits })).filter(i => i.text && !(i.credits == null && BANNER.test(i.text))) });
    }
  }

  // Keep the semesters with classes, in order; label them.
  const order = { Fall: 0, Winter: 1, Spring: 2, Summer: 3 };
  const out = terms.filter(t => t.items.length)
    .sort((a, b) => (a.sem && b.sem ? a.sem - b.sem : (a.year || 0) - (b.year || 0) || (order[a.season] ?? 9) - (order[b.season] ?? 9)));
  for (const t of out) t.label = t.sem ? `Semester ${t.sem}` : `Year ${t.year} ${t.season}`;

  // Checks: each semester's credits add up to its stated total, and the plan has at least 6 semesters.
  for (const t of out) {
    const sum = sumCredits(t.items);
    t.sum = sum;
    if (typeof t.total === 'number' && sum != null && Math.abs(sum - t.total) > 0.01 && !t.items.some(i => /[-/&]|or/.test(i.credits || ''))) problems.push(`${t.label}: classes add to ${sum}, plan says ${t.total}`);
  }
  const main = out.filter(t => t.season === 'Fall' || t.season === 'Spring');
  const want = [1, 2, 3, 4].flatMap(y => [`Year ${y} Fall`, `Year ${y} Spring`]);
  const missing = want.filter(l => !main.some(t => t.label === l));
  if (missing.length) problems.push(`missing ${missing.join(', ')}`);
  const extra = out.filter(t => !want.includes(t.label) && t.season !== 'Winter' && t.season !== 'Summer');
  if (extra.length) problems.push(`unexpected ${extra.map(t => t.label).join(', ')}`);
  for (const t of main) if (t.items.length < 3 || t.items.length > 9) problems.push(`${t.label} has ${t.items.length} lines`);
  // Side notes that belong to another column (benchmark lists, year labels) mean the columns were misread.
  for (const t of out) for (const i of t.items) if (/benchmark\s*(\d|i+)?\s*requirements?|must be completed|gateway requirements?|successfully complete|directly admitted|requirements include|^year\s*\d\b|^(fall|spring)$/i.test(i.text)) problems.push(`${t.label} has "${i.text.slice(0, 40)}"`);
  // A plan that lists credits: nearly every line has them, and the four years add up to a degree.
  // (Skipped when every semester states its total and the lines match it: the copy is exact, even where the plan
  // itself leaves credits blank.)
  const all = main.flatMap(t => t.items);
  const withCr = all.filter(i => i.credits != null).length;
  const exact = main.every(t => typeof t.total === 'number' && Math.abs((t.sum ?? 0) - t.total) < 0.01);
  if (withCr && !exact) {
    if (withCr < all.length * 0.85) problems.push(`only ${withCr} of ${all.length} lines have credits`);
    const sum = sumCredits(all);
    if (sum < 110 || sum > 135) problems.push(`the semesters add to ${sum} credits`);
  }
  const seen = new Set();
  for (const t of out) { if (seen.has(t.label)) problems.push(`${t.label} appears twice`); seen.add(t.label); }
  return { terms: out.map(({ sum, ...t }) => t), problems };
}

/** "3 MATH 141": a credit for the column to the left set right against the next column's class. Split it. */
function splitLeadingCredit(c) {
  const words = c.t.split(' ');
  if (!c.w || c.w.length !== words.length || words.length < 2 || CREDIT.test(c.t) || !/^\d{1,2}(-\d)?$/.test(words[0]) || !/^[A-Za-z]/.test(words[1])) return [c];
  return [{ ...c, t: words[0], x1: c.w[1] - 1, w: [c.w[0]] }, { ...c, t: words.slice(1).join(' '), x0: c.w[1], w: c.w.slice(1) }];
}

function unbalanced(s) {
  return (s.match(/\(/g) || []).length > (s.match(/\)/g) || []).length;
}

function tidy(s) {
  return norm(s).replace(/^[•·▪-]\s*/, '').replace(/\s+([,;)])/g, '$1');
}

export function sumCredits(items) {
  let sum = 0;
  for (const i of items) {
    if (i.credits == null) continue;
    const m = String(i.credits).match(/^\d+(?:\.\d)?/);
    if (m) sum += +m[0];
  }
  return items.some(i => i.credits != null) ? sum : null;
}

/** Distances for each kind of source. */
export const UNIT = {
  pdf: { lineTol: 3, edgeTol: 6, line: 11, gapLines: 5, wraps: true, creditTol: 6.5, lastWiden: 1.3 },
  sheet: { lineTol: 0.1, edgeTol: 0.5, line: 1, gapLines: 3, wraps: false, creditTol: 0.15, lastWiden: 1 },
};
