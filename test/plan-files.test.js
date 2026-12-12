// "Actually import the plan" (asked Dec 11): each major's official 4-year plan file is copied semester by semester
// (scripts/data/plan-files.js reads it, scripts/data/plan-parse.js finds the grid). These check the reader on small
// made-up grids, and that every copied plan is whole and clean.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePlan, UNIT } from '../scripts/data/plan-parse.js';
import { PLAN_FILES } from '../shared/data/plan-files.js';
import { FOUR_YEAR_PLANS } from '../shared/data/four-year-plans.js';

/** A sheet: rows of cells → positioned cells (x = column, y = row). */
const sheet = rows => rows.flatMap((r, y) => r.map((t, x) => (t === '' ? null : { p: 1, x0: x, x1: x, y0: y, y1: y, t: String(t) })).filter(Boolean));

function fourYears({ note = false } = {}) {
  const rows = [];
  for (let y = 1; y <= 4; y++) {
    rows.push([`Year ${y}`, 'Fall', '', '', 'Spring', '', ...(note ? ['', 'Notes:'] : [])]);
    rows.push(['', 'Course', 'Credit', '', 'Course', 'Credit']);
    rows.push([y === 1 ? 'Benchmark: ECON200' : '', `ECON${y}00`, 3, '', `ECON${y}01`, 4, ...(note && y === 1 ? ['', '', '1. Benchmark requirements: ECON200 by 30 credits'] : [])]);
    rows.push(['', 'Elective', 3, '', 'DSHU*', 3]);
    rows.push(['', 'MATH140 or 141', 4, '', 'Elective', 3]);
    rows.push(['', 'Elective', 5, '', 'Elective', 5]);
    rows.push(['', 'Total', 15, '', 'Total', 15]);
  }
  return sheet(rows);
}

test('plan reader: a sheet grid gives eight semesters with credits, and leaves side notes out', () => {
  const r = parsePlan(fourYears(), UNIT.sheet);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.terms.map(t => t.label), ['Year 1 Fall', 'Year 1 Spring', 'Year 2 Fall', 'Year 2 Spring', 'Year 3 Fall', 'Year 3 Spring', 'Year 4 Fall', 'Year 4 Spring']);
  assert.deepEqual(r.terms[0].items, [{ text: 'ECON100', credits: '3' }, { text: 'Elective', credits: '3' }, { text: 'MATH140 or 141', credits: '4' }, { text: 'Elective', credits: '5' }]);
  assert.equal(r.terms[0].total, 15);
  assert.ok(!JSON.stringify(r.terms).includes('Benchmark'), 'the benchmark column is not a class');
  // A notes column to the right of Spring isn't part of Spring.
  const n = parsePlan(fourYears({ note: true }), UNIT.sheet);
  assert.deepEqual(n.problems, []);
  assert.ok(!JSON.stringify(n.terms).includes('Benchmark requirements'));
});

test('plan reader: anything it can’t check is refused, never guessed', () => {
  // A semester whose classes don't add up to the plan's own total.
  const bad = fourYears().map(c => (c.t === '5' && c.y0 === 5 ? { ...c, t: '1' } : c));
  assert.match(parsePlan(bad, UNIT.sheet).problems.join(), /Year 1 Fall: classes add to 11, plan says 15/);
  // A plan with only three years.
  const short = fourYears().filter(c => c.y0 < 21);
  assert.match(parsePlan(short, UNIT.sheet).problems.join(), /missing Year 4 Fall, Year 4 Spring/);
  assert.match(parsePlan(sheet([['Course', 'Credits'], ['ENGL101', 3]]), UNIT.sheet).problems.join(), /no Fall\/Spring headers/);
});

test('plan reader (PDF): a class written on two lines is one class, and its credit is found', () => {
  // Fall column at x=100 (credits at 260), Spring at x=300 (credits at 460); 14pt rows.
  const cells = [{ p: 1, x0: 40, x1: 70, y0: 10, y1: 22, t: 'Year 1' }, { p: 1, x0: 160, x1: 180, y0: 10, y1: 22, t: 'Fall' }, { p: 1, x0: 360, x1: 390, y0: 10, y1: 22, t: 'Spring' }];
  let y = 30;
  const row = (a, ac, b, bc) => {
    if (a) cells.push({ p: 1, x0: 100, x1: 100 + a.length * 5, y0: y, y1: y + 11, t: a, w: [100] });
    if (ac) cells.push({ p: 1, x0: 260, x1: 266, y0: y, y1: y + 11, t: ac });
    if (b) cells.push({ p: 1, x0: 300, x1: 300 + b.length * 5, y0: y, y1: y + 11, t: b, w: [300] });
    if (bc) cells.push({ p: 1, x0: 460, x1: 466, y0: y, y1: y + 11, t: bc });
    y += 14;
  };
  row('ENGL 101 (AW)', '3', 'MATH 141', '4');
  row('ENGL 1xx-4xx (Historical Course #1 &', '', 'PHYS 161', '3');
  cells.push({ p: 1, x0: 100, x1: 140, y0: y - 3, y1: y + 8, t: 'Methods)' }); cells.push({ p: 1, x0: 260, x1: 266, y0: y - 10, y1: y + 1, t: '3' });
  y += 14;
  row('ARHU 158', '3', 'Elective', '3');
  const r = parsePlan(cells, UNIT.pdf);
  assert.deepEqual(r.terms[0].items, [{ text: 'ENGL 101 (AW)', credits: '3' }, { text: 'ENGL 1xx-4xx (Historical Course #1 & Methods)', credits: '3' }, { text: 'ARHU 158', credits: '3' }]);
  assert.deepEqual(r.terms[1].items.map(i => i.text), ['MATH 141', 'PHYS 161', 'Elective']);
});

test('copied plans: every one is four whole years of clean lines, from a file the college links', () => {
  const links = new Set(Object.values(FOUR_YEAR_PLANS).flat().map(l => l.url));
  const majors = Object.keys(PLAN_FILES);
  assert.ok(majors.length >= 60, `${majors.length} majors have a copied plan`);
  const want = [1, 2, 3, 4].flatMap(y => [`Year ${y} Fall`, `Year ${y} Spring`]);
  for (const [m, plans] of Object.entries(PLAN_FILES)) {
    for (const p of plans) {
      assert.ok(links.has(p.url), `${m}: ${p.url} is one of the college's links`);
      for (const l of want) assert.ok(p.terms.some(t => t.label === l), `${m} (${p.label}) has ${l}`);
      for (const t of p.terms) {
        assert.ok(t.items.length >= 3 && t.items.length <= 9, `${m} ${t.label}: ${t.items.length} lines`);
        for (const [text, cr] of t.items) {
          assert.ok(text.length > 1 && text.length < 200, `${m} ${t.label}: "${text}"`);
          assert.doesNotMatch(text, /benchmark\s*\d*\s*requirements?|must be completed|^year\s*\d|^total\b|^;|credits must be/i, `${m} ${t.label}: "${text}" is a note, not a class`);
          if (cr != null) assert.match(cr, /^\d/, `${m} ${t.label}: credits "${cr}"`);
        }
        if (typeof t.total === 'number' && t.items.every(i => i[1] != null && /^\d+$/.test(i[1]))) {
          assert.equal(t.items.reduce((n, i) => n + +i[1], 0), t.total, `${m} (${p.label}) ${t.label} adds up`);
        }
      }
    }
  }
});

test('copied plans: served one major at a time, listed with the majors', async () => {
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    const r = await (await fetch(`${base}/plan-files/economics`)).json();
    assert.ok(r.plans.length >= 1 && r.read);
    assert.equal(r.plans[0].terms.length >= 8, true);
    assert.equal((await fetch(`${base}/plan-files/constructor`)).status, 404);
    assert.equal((await fetch(`${base}/plan-files/not-a-major`)).status, 404);
    const req = await (await fetch(`${base}/requirements`)).json();
    assert.ok(req.others.find(o => o.id === 'economics').copied >= 1);
  } finally { server.close(); }
});
