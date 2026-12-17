// "Actually import the plan" (asked Dec 11): each major's official 4-year plan file is copied semester by semester
// (scripts/data/plan-files.js reads it, scripts/data/plan-parse.js finds the grid). These check the reader on small
// made-up grids, and that every copied plan is whole and clean.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePlan, UNIT } from '../scripts/data/plan-parse.js';
import { PLAN_FILES } from '../shared/data/plan-files.js';
import { FOUR_YEAR_PLANS } from '../shared/data/four-year-plans.js';
import { REVIEWED, splitTracks, splitPages } from '../scripts/data/plan-files.js';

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
  assert.ok(majors.length >= 80, `${majors.length} majors have a copied plan`);
  const want = [1, 2, 3, 4].flatMap(y => [`Year ${y} Fall`, `Year ${y} Spring`]);
  for (const [m, plans] of Object.entries(PLAN_FILES)) {
    for (const p of plans) {
      assert.ok(links.has(p.url), `${m}: ${p.url} is one of the college's links`);
      // A plan checked by hand may break a rule only in the ways its review lists (the original's own quirks).
      const ok = REVIEWED[`${m}#${FOUR_YEAR_PLANS[m].findIndex(l => l.url === p.url)}`]?.ok || [];
      const check = (cond, msg) => assert.ok(cond || ok.some(re => re.test(msg)), `${m} (${p.label}): ${msg}`);
      const missing = want.filter(l => !p.terms.some(t => t.label === l));
      check(!missing.length, `missing ${missing.join(', ')}`);
      for (const t of p.terms) {
        check(t.items.length >= 3 && t.items.length <= 9, `${t.label} has ${t.items.length} lines`);
        for (const [text, cr] of t.items) {
          assert.ok(text.length > 1 && text.length < 200, `${m} ${t.label}: "${text}"`);
          assert.doesNotMatch(text, /benchmark\s*\d*\s*requirements?|must be completed|gateway requirements|successfully complete|^year\s*\d|^total\b|^;|credits must be|^year\s*-?\s*long/i, `${m} ${t.label}: "${text}" is a note, not a class`);
          if (cr != null) assert.match(cr, /^\d/, `${m} ${t.label}: credits "${cr}"`);
        }
        if (typeof t.total === 'number' && t.items.every(i => i[1] != null && /^\d+$/.test(i[1]))) {
          const sum = t.items.reduce((n, i) => n + +i[1], 0);
          check(sum === t.total, `${t.label}: classes add to ${sum}, plan says ${t.total}`);
        }
      }
      // Each semester once (a plan with tracks is split into one plan per track).
      assert.equal(new Set(p.terms.map(t => t.label)).size, p.terms.length, `${m} (${p.label}) lists a semester twice`);
    }
  }
});

test('plan reader: a two-track plan becomes one plan per track, sharing the common semesters', () => {
  const term = (label, first, n = 3) => ({ label, items: [{ text: first }, ...Array.from({ length: n }, (_, i) => ({ text: `EDSP 40${i}`, credits: '3' }))] });
  const terms = [term('Year 3 Fall', 'EDSP 300'), term('Year 3 Spring', 'Track 1 - Professional Semester II'), term('Year 3 Spring', 'Track 2 - Professional Semester II'), term('Year 4 Fall', 'EDSP 410')];
  const v = splitTracks(terms);
  assert.deepEqual(v.map(x => [x.track, x.terms.map(t => t.items[0].text)]), [
    ['1', ['EDSP 300', 'Track 1 - Professional Semester II', 'EDSP 410']],
    ['2', ['EDSP 300', 'Track 2 - Professional Semester II', 'EDSP 410']],
  ]);
  // A semester listed twice without track names is not a track plan: it stays refused.
  assert.equal(splitTracks([term('Year 3 Spring', 'EDSP 300'), term('Year 3 Spring', 'EDSP 301')]), null);
  assert.equal(splitTracks([term('Year 3 Spring', 'EDSP 300')]), null);
});

test('plan reader (PDF): a notes column under a label left of the headers, a banner, and a side box are left out', () => {
  // "Requirements" sits on the header line left of "Year 1: Fall"; the notes under it run into the Fall text.
  const cells = [
    { p: 1, x0: 20, x1: 90, y0: 10, y1: 22, t: 'Requirements' },
    { p: 1, x0: 180, x1: 240, y0: 10, y1: 22, t: 'Year 1: Fall' }, { p: 1, x0: 380, x1: 450, y0: 10, y1: 22, t: 'Year 1: Spring' },
    { p: 1, x0: 230, x1: 330, y0: 24, y1: 34, t: 'YEARLONG INTERNSHIP' },
  ];
  let y = 38;
  const notes = ['Benchmark 1 Requirements:', 'ENGL101 must be', 'completed with a C-'];
  for (let i = 0; i < 5; i++) {
    const cls = ['ENGL101 (FSAW)', 'MATH140 (FSMA)', 'CHEM135', 'UNIV100', 'Elective'][i];
    // The PDF's text joins the note and the class into one run; word positions say where the class starts.
    if (notes[i]) cells.push({ p: 1, x0: 20, x1: 150 + cls.length * 5, y0: y, y1: y + 11, t: `${notes[i]} ${cls}`, w: [...notes[i].split(' ').map((_, k) => 20 + k * 30), ...cls.split(' ').map((_, k) => 150 + k * 45)] });
    else cells.push({ p: 1, x0: 150, x1: 150 + cls.length * 5, y0: y, y1: y + 11, t: cls, w: [150] });
    cells.push({ p: 1, x0: 300, x1: 306, y0: y, y1: y + 11, t: '3' });
    cells.push({ p: 1, x0: 350, x1: 350 + 40, y0: y, y1: y + 11, t: ['BSCI170', 'SPHL100', 'FMSC260', 'STAT100', 'Elective'][i], w: [350] });
    cells.push({ p: 1, x0: 500, x1: 506, y0: y, y1: y + 11, t: '3' });
    // A box right of Spring's credits: "Total credits by the end of this year: 30".
    if (i === 3) cells.push({ p: 1, x0: 515, x1: 560, y0: y, y1: y + 11, t: 'Total' }, { p: 1, x0: 562, x1: 572, y0: y, y1: y + 11, t: '30' });
    y += 14;
  }
  cells.push({ p: 1, x0: 230, x1: 280, y0: y, y1: y + 11, t: 'Total' }, { p: 1, x0: 300, x1: 306, y0: y, y1: y + 11, t: '15' });
  cells.push({ p: 1, x0: 430, x1: 480, y0: y, y1: y + 11, t: 'Total' }, { p: 1, x0: 500, x1: 506, y0: y, y1: y + 11, t: '15' });
  const r = parsePlan(cells, UNIT.pdf);
  assert.deepEqual(r.terms.map(t => [t.label, t.items.map(i => i.text), t.total]), [
    ['Year 1 Fall', ['ENGL101 (FSAW)', 'MATH140 (FSMA)', 'CHEM135', 'UNIV100', 'Elective'], 15],
    ['Year 1 Spring', ['BSCI170', 'SPHL100', 'FMSC260', 'STAT100', 'Elective'], 15],
  ]);
});

test('copied plans: served one major at a time, listed with the majors', async () => {
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    const r = await (await fetch(`${base}/plan-files/social-data-science`)).json();
    assert.ok(r.plans.length >= 1 && r.read);
    assert.equal(r.plans[0].terms.length >= 8, true);
    assert.equal((await fetch(`${base}/plan-files/constructor`)).status, 404);
    assert.equal((await fetch(`${base}/plan-files/not-a-major`)).status, 404);
    const req = await (await fetch(`${base}/requirements`)).json();
    assert.ok(req.majors.find(o => o.id === 'social-data-science'), 'a major with requirement data is listed with them');
    assert.equal(req.others.find(o => o.id === 'individual-studies-program').copied, 0);
    assert.ok(req.others.every(o => Number.isInteger(o.copied)));
  } finally { server.close(); }
});

/**
 * One PDF page of a four-year plan: Fall classes at x=100 (credits at 260), Spring at x=300 (credits at 460).
 * Headers say "Fall (15 credits)"; footnote numbers sit after a class ("BMGT110 1"); one class runs onto a second
 * line with its credit on that line; the footnotes are at the bottom.
 */
function pdfPage(p, { title = 'Business Four Year Plan – Early Option', year1Heading = true } = {}) {
  const cells = [];
  const put = (x, t, y) => { let at = x; const w = t.split(' ').map(s => { const x0 = at; at += (s.length + 1) * 3.6; return x0; }); cells.push({ p, x0: x, x1: at - 3.6, y0: y, y1: y + 11, t, w }); };
  put(40, title, 10);
  let y = 40;
  for (let yr = 1; yr <= 4; yr++) {
    if (yr > 1 || year1Heading) { put(20, `Year ${yr}`, y); put(160, 'Fall (15 credits)', y); put(360, 'Spring (15 credits)', y); y += 16; }
    const fall = [['ENGL101 (FSAW)', '3'], ['BMGT110 1', '3'], ['MIEH321 Envir. Determinants Emerging Infectious', null], ['Diseases', '3'], ['Elective', '3'], ['Elective', '3']];
    const spring = [['ECON201 (DSHS)', '3'], ['Natural Science (DSNS) 2', '3'], ['Elective', '3'], ['Elective', '3'], ['Elective', '3']];
    for (let i = 0; i < fall.length; i++) {
      put(100, fall[i][0], y); if (fall[i][1]) put(260, fall[i][1], y);
      if (spring[i]) { put(300, spring[i][0], y); put(460, spring[i][1], y); }
      y += 14;
    }
    y += 6;
  }
  put(20, '1 BMGT110 is only required for students who enter as freshmen, not transfer students.', y + 10);
  put(20, '2 All students must complete two Distributive Studies courses that are also Big Questions.', y + 24);
  return cells;
}

test('plan reader (PDF): totals in the headers, raised footnote numbers, and a credit on a class’s second line', () => {
  const r = parsePlan(pdfPage(1), UNIT.pdf);
  assert.deepEqual(r.problems, []);
  assert.equal(r.terms.length, 8);
  assert.deepEqual(r.terms[0].items, [
    { text: 'ENGL101 (FSAW)', credits: '3' }, { text: 'BMGT110¹', credits: '3' },
    { text: 'MIEH321 Envir. Determinants Emerging Infectious Diseases', credits: '3' }, { text: 'Elective', credits: '3' }, { text: 'Elective', credits: '3' },
  ]);
  assert.equal(r.terms[1].items[1].text, 'Natural Science (DSNS)²');
  assert.ok(r.terms.every(t => t.total === 15));
  // Without the footnotes on the page, a number after a class stays as written.
  const bare = parsePlan(pdfPage(1).filter(c => !/^\d \w+ /.test(c.t)), UNIT.pdf);
  assert.equal(bare.terms[0].items[1].text, 'BMGT110 1');
});

test('plan reader (PDF): Year 1 with no heading of its own is the rows above Year 2', () => {
  const r = parsePlan(pdfPage(1, { year1Heading: false }), UNIT.pdf);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.terms.slice(0, 2).map(t => [t.label, t.items[0].text, t.total]), [['Year 1 Fall', 'ENGL101 (FSAW)', null], ['Year 1 Spring', 'ECON201 (DSHS)', null]]);
  assert.ok(!JSON.stringify(r.terms).includes('Business Four Year Plan'), 'the title is not a class');
});

test('plan reader (PDF): one plan per page, and a blank worksheet page is left out', () => {
  const blank = p => [{ p, x0: 40, x1: 70, y0: 30, y1: 42, t: 'Fall' }, { p, x0: 240, x1: 280, y0: 30, y1: 42, t: 'Spring' },
    { p, x0: 40, x1: 100, y0: 46, y1: 58, t: 'Course Numbers' }, { p, x0: 240, x1: 300, y0: 46, y1: 58, t: 'Course Numbers' }, { p, x0: 40, x1: 100, y0: 62, y1: 74, t: 'Numbers' }];
  const two = { unit: 'pdf', cells: [...pdfPage(1), ...pdfPage(2, { title: 'Business Four Year Plan – Transfer Students' }), ...blank(3)] };
  assert.match(parsePlan(two.cells, UNIT.pdf).problems.join(), /appears twice/);
  const v = splitPages(two);
  assert.deepEqual(v.map(x => [x.name, x.terms.length]), [['Early Option', 8], ['Transfer Students', 8]]);
  // A plan and a blank worksheet: the plan alone, under the link's own name.
  assert.deepEqual(splitPages({ unit: 'pdf', cells: [...pdfPage(1), ...blank(2)] }).map(x => [x.name, x.terms.length]), [[null, 8]]);
  // A page that isn't a whole plan keeps the file a link.
  assert.equal(splitPages({ unit: 'pdf', cells: [...pdfPage(1), ...pdfPage(2).filter(c => c.y0 < 200)] }), null);
});
