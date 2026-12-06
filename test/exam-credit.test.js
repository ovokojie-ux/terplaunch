import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AP_CHART, IB_CHART, parseAward, lookup, estimate, examList, examId, plainAward } from '../shared/examCredit.js';
import { chartLinks, checkExamCharts } from '../scripts/data/credit.js';

const text = f => fs.readFileSync(new URL(`../datasets/umd/exam-credit/${f}`, import.meta.url), 'utf8');
const AP_TXT = text('ap-2023-2026.txt'), IB_TXT = text('ib-2023-2026.txt');
// One line per printed row, with spacing evened out ("4, 5" and "4,5" both become "4,5").
const lines = t => t.split('\n').map(l => l.replace(/\s+/g, ' ').replace(/, /g, ',').trim());
const squash = s => s.replace(/\s+/g, '');

test('every AP row matches a printed line of the registrar\'s chart', () => {
  const printed = lines(AP_TXT);
  for (const e of AP_CHART.exams) {
    assert.ok(squash(AP_TXT).includes(squash(e.exam + (e.code ? ` (${e.code})` : ''))), `exam name: ${e.exam}`);
    for (const [scores, credits, award] of e.rows) {
      const want = `${scores.join(',')} ${credits} ${award.replace(/, /g, ',').slice(0, 30)}`;
      assert.ok(printed.some(l => l.includes(want)), `${e.exam}: "${want}"`);
    }
  }
  // Nothing on the chart was left out: every score row printed is accounted for.
  const scoreRows = printed.filter(l => /(^|\)\*? |[a-z] )([3-5](,[3-5])*) \d \S/.test(l) && !/Required/.test(l)).length;
  assert.equal(scoreRows, AP_CHART.exams.reduce((n, e) => n + e.rows.length, 0));
});

test('every IB exam, course and credit total is on the registrar\'s chart', () => {
  const flat = squash(IB_TXT);
  for (const e of IB_CHART.exams) {
    // Long names can wrap onto two lines, so check the first line's worth and every word.
    assert.ok(flat.includes(squash((e.printedAs || e.exam).slice(0, 18))), `exam: ${e.exam}`);
    for (const w of (e.printedAs || e.exam).split(' ')) assert.ok(flat.includes(w), `exam: ${e.exam} (${w})`);
    for (const w of e.subject.split(' ')) assert.ok(flat.includes(w), `subject: ${e.subject}`); // can wrap onto two lines
    for (const [level, scores, credits, award] of e.rows) {
      assert.ok(['SL', 'HL'].includes(level));
      assert.equal(scores.length === 0, credits === 0, `${e.exam}: no scores means no credit`);
      for (const c of [...parseAward(award).courses, ...parseAward(award).choices.flat()]) assert.ok(flat.includes(c), `${e.exam}: ${c}`);
    }
  }
  // Courses printed on the chart all appear in our copy.
  const ours = new Set(IB_CHART.exams.flatMap(e => e.rows.flatMap(r => { const a = parseAward(r[3]); return [...a.courses, ...a.choices.flat()]; })));
  const printed = new Set([...IB_TXT.matchAll(/\b([A-Z]{4}\d{3})\b/g)].map(m => m[1]));
  assert.deepEqual([...printed].filter(c => !ours.has(c)), []);
  assert.equal(new Set(examList('ib').map(x => x.id)).size, IB_CHART.exams.length, 'ids are unique');
  assert.equal(new Set(examList('ap').map(x => x.id)).size, AP_CHART.exams.length);
});

test('reads courses and General Education codes out of an award', () => {
  assert.deepEqual(parseAward('BSCI 160, BSCI 161 (DSNL), and BSCI 170, BSCI 171 (DSNL)'), { courses: ['BSCI160', 'BSCI161', 'BSCI170', 'BSCI171'], choices: [], genEd: ['DSNL'], elective: false });
  assert.deepEqual(parseAward('ENGL 278 and Lower Level Elective'), { courses: ['ENGL278'], choices: [], genEd: [], elective: true });
  // "or" between courses is a choice (one course), "or" inside parentheses is about Gen Ed.
  const hist = parseAward('HIST 200 (DSHS or DSHU) or HIST 201 (DSHS or DSHU and DVUP)');
  assert.deepEqual([hist.courses, hist.choices], [['HIST200'], [['HIST200', 'HIST201']]]);
  assert.deepEqual(parseAward('HIST 200 (DSHS or DSHU) and HIST 201 (DSHS or DSHU and DVUP)').courses, ['HIST200', 'HIST201']);
  assert.deepEqual(parseAward('MATH 140 (FSMA & FSAR) and STAT 100 (FSMA & FSAR)').genEd, ['FSMA', 'FSAR']);
});

test('looks up a score', () => {
  const cs = id => examId('ap', AP_CHART.exams.find(e => e.exam === id));
  assert.equal(lookup({ kind: 'ap', exam: cs('Computer Science A'), score: 5 }).courses[0], 'CMSC131');
  assert.equal(lookup({ kind: 'ap', exam: cs('Computer Science A'), score: 3 }).credits, 2);
  const low = lookup({ kind: 'ap', exam: cs('Computer Science A'), score: 2 });
  assert.equal(low.credits, 0); assert.match(low.award, /below a 3/);
  assert.equal(lookup({ kind: 'ap', exam: 'ap:not-an-exam', score: 5 }), null);
  const bio = examId('ib', IB_CHART.exams.find(e => e.exam === 'Biology'));
  assert.equal(lookup({ kind: 'ib', exam: bio, level: 'HL', score: 7 }).credits, 8);
  assert.match(lookup({ kind: 'ib', exam: bio, level: 'SL', score: 7 }).award, /not awarded/);
});

test('estimate: Calculus counts once, overlaps flagged, 60-credit cap', () => {
  const ap = name => examId('ap', AP_CHART.exams.find(e => e.exam === name));
  const r = estimate([
    { kind: 'ap', exam: ap('Math-Calculus AB'), score: 5 },
    { kind: 'ap', exam: ap('Math-Calculus BC'), score: 4 },
    { kind: 'ap', exam: ap('Economics- Micro'), score: 4 },
    { kind: 'ib', exam: examId('ib', IB_CHART.exams.find(e => e.exam === 'Economics')), level: 'HL', score: 6 },
  ]);
  assert.equal(r.items[0].skipped, 'Credit is granted for Calculus AB or BC, not both.');
  assert.equal(r.items[1].credits, 8);
  assert.equal(r.total, 8 + 3 + 6);
  assert.deepEqual(r.overlaps, ['ECON200']);
  const many = estimate(Array.from({ length: 10 }, () => ({ kind: 'ap', exam: ap('Biology'), score: 5 })));
  assert.equal(many.total, 60); assert.equal(many.uncapped, 80); assert.ok(many.capped);
});

test('notices when the registrar posts a new chart', async () => {
  const html = '<a href="/sites/default/files/2023-03/ap-gen-ed.pdf">AP</a> <a href="https://registrar.umd.edu/sites/default/files/2027-03/ap-2027.pdf">new</a> <a href="/other.pdf">x</a>';
  assert.deepEqual(chartLinks(html), ['/sites/default/files/2023-03/ap-gen-ed.pdf', '/sites/default/files/2027-03/ap-2027.pdf']);
  const saved = { page: 'p', charts: ['/sites/default/files/2023-03/ap-gen-ed.pdf'], copied: { 'https://registrar.umd.edu/sites/default/files/2023-03/ap-gen-ed.pdf': '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824' } };
  const same = await checkExamCharts({ saved, getText: async () => '<a href="/sites/default/files/2023-03/ap-gen-ed.pdf">', getBytes: async () => Buffer.from('hello') });
  assert.equal(same.changed, false);
  const diff = await checkExamCharts({ saved, getText: async () => html, getBytes: async () => Buffer.from('changed') });
  assert.deepEqual(diff, { changed: true, added: ['/sites/default/files/2027-03/ap-2027.pdf'], removed: [], edited: ['https://registrar.umd.edu/sites/default/files/2023-03/ap-gen-ed.pdf'] });
});

test('plainAward: says what a score earns in plain words, without promising a Gen Ed the student must choose', () => {
  const calc = plainAward(lookup({ kind: 'ap', exam: 'ap:math-calculus-bc', score: 5 }));
  assert.equal(calc.what, 'Counts as MATH140 and MATH141');
  assert.deepEqual(calc.genEd.map(g => g.code), ['FSMA', 'FSAR']);
  assert.equal(calc.choiceGenEd, false);
  const hist = plainAward(lookup({ kind: 'ap', exam: 'ap:history-united-states', score: 4 }));
  assert.equal(hist.what, 'Counts as HIST200 or HIST201 (you choose one)');
  assert.equal(hist.choiceGenEd, true);
  const psyc = plainAward(lookup({ kind: 'ap', exam: 'ap:psychology', score: 5 }));
  assert.equal(psyc.what, 'Counts as PSYC100');
  assert.equal(psyc.choiceGenEd, true, '"DSHS or DSNS" is one or the other');
  const art = plainAward(lookup({ kind: 'ap', exam: 'ap:art-history', score: 3 }));
  assert.equal(art.what, 'Elective credit');
  assert.match(art.notes[0], /120 credits/);
  assert.ok(plainAward(lookup({ kind: 'ap', exam: 'ap:spanish-language-and-culture', score: 5 })).notes.some(n => /Placement/.test(n)));
  assert.deepEqual(plainAward(lookup({ kind: 'ap', exam: 'ap:psychology', score: 2 })).genEd, []);
  // every award on both charts reads as one of the plain sentences
  for (const kind of ['ap', 'ib']) for (const e of examList(kind)) for (const score of e.scores || []) for (const level of kind === 'ib' ? ['HL', 'SL'] : [undefined]) {
    const r = lookup({ kind, exam: e.id, score, level });
    if (!r?.credits) continue;
    const a = plainAward(r);
    assert.match(a.what, /^(Counts as [A-Z]{4}\d{3}|No matching UMD class|Elective credit)/, `${e.id} ${score}`);
    for (const n of a.notes) assert.ok(!/\.\.$/.test(n), n);
  }
});
