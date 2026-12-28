import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REQUIREMENTS, validatePlan, samplePlan, parseItem, parseSlot, matchesPattern, GEN_ED_SLOTS } from '../shared/requirements.js';
import { factsFrom } from '../shared/courseFacts.js';
import { namedCodes } from '../scripts/data/requirements.js';
import { MAJOR_BY_ID } from '../shared/umd.js';

const snapshot = JSON.parse(fs.readFileSync(new URL('../datasets/umd/requirement-courses.json', import.meta.url), 'utf8'));
const facts = factsFrom(snapshot);
// Courses outside the requirement lists (an upper-level concentration, say) aren't in the snapshot; tests add them here.
const withExtra = extra => code => extra[code] || facts(code);
const ECON_UL = Object.fromEntries(['ECON305', 'ECON306', 'ECON325', 'ECON330'].map(c => [c, facts(c)]));
const p = id => REQUIREMENTS[id];
const group = (r, id) => r.groups.find(g => g.id === id);
const rule = (r, type) => r.rules.find(x => x.type === type);
const genEd = (r, id) => r.genEd.find(s => s.id === id);
/** The sample plan with some slots swapped: { 'Year 3 Fall': ['#cs-areas', 'CMSC411'] } replaces the first match. */
function edit(program, swaps) {
  const plan = samplePlan(program);
  for (const [labelOrIndex, pairs] of Object.entries(swaps)) {
    const t = plan.terms.find(x => x.label === labelOrIndex);
    for (let i = 0; i < pairs.length; i += 2) {
      const at = t.items.indexOf(pairs[i]);
      assert.ok(at >= 0, `${pairs[i]} is in ${labelOrIndex}`);
      if (pairs[i + 1] === null) t.items.splice(at, 1); else t.items[at] = pairs[i + 1];
    }
  }
  return plan;
}

test('items, slots and patterns are read the way the data file says', () => {
  assert.deepEqual(parseItem('MATH135+MATH136|MATH140+MATH141'), [['MATH135', 'MATH136'], ['MATH140', 'MATH141']]);
  assert.deepEqual(parseSlot('@DSHU+SCIS+DVUP|DVCC'), { type: 'genEd', parts: [['DSHU'], ['SCIS'], ['DVUP', 'DVCC']], credits: 3, raw: '@DSHU+SCIS+DVUP|DVCC' });
  assert.equal(parseSlot('@DSNL:4').credits, 4);
  assert.deepEqual(parseSlot('#psyc-themes/III'), { type: 'group', group: 'psyc-themes', area: 'III', lab: false, credits: 3, raw: '#psyc-themes/III' });
  assert.equal(parseSlot('#bsci-area/lab:4').lab, true);
  assert.deepEqual(parseSlot('~3:upper'), { type: 'elective', credits: 3, upper: true, raw: '~3:upper' });
  assert.equal(parseSlot('MATH120|MATH140:3').credits, 3);
  assert.ok(matchesPattern('CMSC498A', 'CMSC4xx'));
  assert.ok(matchesPattern('PSYC459A', 'PSYC4xx'));
  assert.ok(!matchesPattern('CMSC330', 'CMSC4xx'));
  assert.ok(matchesPattern('HIST319', '****3xx'));
  assert.ok(matchesPattern('BMGT448X', 'BMGT448*'));
  assert.ok(!matchesPattern('BMGT448', 'BMGT448*'));
  assert.ok(!matchesPattern('CMSC4201', 'CMSC4xx'));
});

test('each major file is complete and points at its sources', () => {
  for (const prog of Object.values(REQUIREMENTS)) {
    assert.ok(MAJOR_BY_ID[prog.id], `${prog.id} is a UMD major`);
    assert.ok(prog.sources.length && prog.sources.every(s => s.title && /^https:\/\//.test(s.url)), `${prog.id} sources`);
    const ids = prog.groups.map(g => g.id);
    assert.equal(new Set(ids).size, ids.length, `${prog.id} group ids are unique`);
    for (const t of [...prog.sample, ...(prog.options || []).flatMap(o => o.sample || [])]) for (const s of t.items) {
      const slot = parseSlot(s);
      if (slot.type === 'group') {
        assert.ok(ids.includes(slot.group), `${prog.id}: ${s} names a group`);
        const g = prog.groups.find(x => x.id === slot.group);
        if (slot.area) assert.ok(g.areas?.[slot.area], `${prog.id}: ${s} names an area`);
      }
      if (slot.type === 'genEd' && !slot.any) for (const c of slot.parts.flat()) assert.ok(GEN_ED_SLOTS.some(x => x.codes.includes(c)), `${prog.id}: ${c} is a Gen Ed code`);
    }
  }
});

test('every course a requirement names is a real UMD course (or marked unverified)', () => {
  assert.deepEqual(snapshot.missing, {}, 'the last `npm run data:requirements` found no unknown codes');
  for (const prog of Object.values(REQUIREMENTS)) {
    const { codes } = namedCodes(prog);
    for (const c of codes) assert.ok(snapshot.courses[c] || snapshot.pastOnly.includes(c) || prog.unverified?.[c], `${prog.id}: ${c}`);
  }
});

test("every department's own sample plan passes its checklist", () => {
  const credits = { 'computer-science': 120, psychology: 120, finance: 120, 'biological-sciences': 121, 'mechanical-engineering': 124 };
  for (const prog of Object.values(REQUIREMENTS)) for (const option of prog.options?.map(o => o.id) || [null]) {
    const r = validatePlan(prog, samplePlan(prog, option), { facts, option });
    const problems = [...r.groups, ...r.genEd, ...r.rules, ...r.benchmarks].filter(x => ['missing', 'violation', 'late'].includes(x.status));
    assert.deepEqual(problems.map(x => x.id || x.title), [], `${prog.id} ${option || ''}`);
    assert.equal(r.ok, true);
    assert.equal(r.credits, credits[prog.id] ?? prog.options?.find(o => o.id === option)?.sampleCredits ?? prog.sampleCredits, `${prog.id} ${option || ''} adds up to the department's total`);
    assert.deepEqual(r.warnings, [], `${prog.id} has no warnings`);
  }
});

test('Computer Science: a plan with real courses is checked course by course', () => {
  const cs = p('computer-science');
  const plan = edit(cs, {
    'Year 2 Fall': ['#cs-math:4', 'MATH240'],
    'Year 2 Spring': ['#cs-stat', 'STAT400'],
    'Year 3 Fall': ['#cs-areas', 'CMSC411', '#cs-electives', 'CMSC320', '#cs-ulc', 'ECON305'],
    'Year 3 Spring': ['#cs-areas', 'CMSC420', '#cs-electives', 'CMSC335', '#cs-ulc', 'ECON306'],
    'Year 4 Fall': ['#cs-areas', 'CMSC421', '#cs-areas', 'CMSC430', '#cs-ulc', 'ECON325'],
    'Year 4 Spring': ['#cs-areas', 'CMSC451', '#cs-ulc', 'ECON330'],
  });
  const r = validatePlan(cs, plan, { facts: withExtra(ECON_UL) });
  for (const id of ['cs-lower', 'cs-stat', 'cs-math', 'cs-areas', 'cs-electives', 'cs-ulc']) assert.equal(group(r, id).status, 'met', id);
  assert.deepEqual(group(r, 'cs-areas').used.map(u => u.area).sort(), ['1', '2', '2', '3', '4']);

  // Five courses but only two areas, and four from Area 2: not allowed.
  const narrow = edit(cs, {
    'Year 3 Fall': ['#cs-areas', 'CMSC420'], 'Year 3 Spring': ['#cs-areas', 'CMSC421'],
    'Year 4 Fall': ['#cs-areas', 'CMSC422', '#cs-areas', 'CMSC424'], 'Year 4 Spring': ['#cs-areas', 'CMSC411'],
  });
  const n = validatePlan(cs, narrow, { facts });
  assert.equal(group(n, 'cs-areas').status, 'missing');
  assert.equal(group(n, 'cs-areas').checks[0].status, 'missing');

  // STAT401 doesn't list MATH141 as a prerequisite, so it can't be the STAT 400-level course.
  const stat = validatePlan(cs, edit(cs, { 'Year 2 Spring': ['#cs-stat', 'STAT401'] }), { facts });
  assert.equal(group(stat, 'cs-stat').status, 'missing');

  // CMSC131 pushed to the third year misses the 45-credit gateway deadline.
  const late = edit(cs, { 'Year 1 Fall': ['CMSC131', '~4'], 'Year 3 Fall': ['@DVUP', 'CMSC131'] });
  const l = validatePlan(cs, late, { facts });
  assert.equal(l.benchmarks[0].status, 'late');
  assert.equal(l.ok, false);
});

test('Psychology: themes, the 3-per-semester limit, and the B.S. lab', () => {
  const psyc = p('psychology');
  // Two Theme I and four Theme III courses: Theme II is short.
  const themes = edit(psyc, {
    'Year 2 Fall': ['#psyc-themes/III', 'PSYC354'], 'Year 2 Spring': ['#psyc-themes/I', 'PSYC341'],
    'Year 3 Fall': ['#psyc-themes/II', 'PSYC355', '#psyc-themes/III', 'PSYC361'], 'Year 3 Spring': ['#psyc-themes/I', 'PSYC302'],
    'Year 4 Fall': ['#psyc-themes/II', 'PSYC221'],
  });
  const t = validatePlan(psyc, themes, { facts });
  const tg = group(t, 'psyc-themes');
  assert.equal(tg.status, 'missing');
  assert.equal(tg.checks.find(c => c.title.startsWith('Theme II')).status, 'missing');
  assert.equal(group(t, 'psyc-multicultural').status, 'met', 'PSYC354 is a multicultural course and a Theme III course at once');

  // Four PSYC courses in one semester.
  const crowded = edit(psyc, { 'Year 3 Fall': ['@FSPW', 'PSYC341'] });
  assert.equal(rule(validatePlan(psyc, crowded, { facts }), 'maxPerTerm').status, 'violation');

  // B.S. with three lecture courses and no lab.
  const bs = edit(psyc, { 'Year 2 Spring': ['#psyc-bs', 'STAT400'], 'Year 3 Spring': ['#psyc-bs', 'MATH141'], 'Year 4 Fall': ['#psyc-bs', 'CHEM131'] });
  const b = validatePlan(psyc, bs, { facts, option: 'bs' });
  assert.equal(group(b, 'psyc-bs').status, 'missing');
  // The same plan is fine for the B.A., where those are just electives.
  assert.equal(validatePlan(psyc, bs, { facts, option: 'ba' }).ok, true);
});

test('Finance: at most one intermediate economics course counts', () => {
  const fin = p('finance');
  const plan = edit(fin, {
    'Year 4 Fall': ['#fin-electives', 'ECON305', '#fin-electives', 'ECON306'],
    'Year 4 Spring': ['#fin-electives', 'BMGT443', '#fin-electives', 'BMGT444'],
  });
  const r = validatePlan(fin, plan, { facts });
  assert.equal(group(r, 'fin-electives').status, 'missing');
  assert.equal(group(r, 'fin-electives').have.courses, 3);
});

test('Biology: no more than two labs in a semester, and 27 advanced credits', () => {
  const bsci = p('biological-sciences');
  const labs = edit(bsci, { 'Year 1 Spring': ['@any', 'PHYS131'] });
  assert.equal(validatePlan(bsci, labs, { facts }).rules.find(r => r.type === 'maxPerTerm').status, 'violation');

  // Swap the area placeholders for 4 lecture courses (12 credits): too few area credits and no labs.
  const thin = edit(bsci, {
    'Year 3 Fall': ['#bsci-area/lab:4', 'BSCI370'], 'Year 3 Spring': ['#bsci-area', 'BSCI331', '#bsci-area', null],
    'Year 4 Fall': ['#bsci-area/lab:4', null, '#bsci-area', 'BSCI361'], 'Year 4 Spring': ['#bsci-area', 'BSCI433', '#bsci-area', null],
  });
  const r = validatePlan(bsci, thin, { facts });
  assert.equal(group(r, 'bsci-area').status, 'missing');
  assert.equal(r.rules.find(x => x.type === 'combined').status, 'missing');
});

test('Gen Ed: Academic Writing missing is caught, and unknown codes are flagged', () => {
  const cs = p('computer-science');
  const r = validatePlan(cs, edit(cs, { 'Year 1 Fall': ['ENGL101', 'XXXX101'] }), { facts });
  assert.equal(genEd(r, 'FSAW').status, 'missing');
  assert.ok(r.warnings.some(w => w.code === 'XXXX101'));
  const me = p('mechanical-engineering');
  // ENES200 is Humanities and Big Question at once.
  const ok = validatePlan(me, samplePlan(me), { facts });
  assert.ok([genEd(ok, 'SCIS-1'), genEd(ok, 'SCIS-2')].some(s => s.used.code === 'ENES200' && s.status === 'met'));
  assert.ok([genEd(ok, 'DSHU-1'), genEd(ok, 'DSHU-2')].some(s => s.used.code === 'ENES200'));
});

test('AP credit for a course counts toward the requirement', () => {
  const cs = p('computer-science');
  const plan = edit(cs, { 'Year 1 Fall': ['MATH140', '~4'] });
  plan.prior = ['MATH140'];
  const r = validatePlan(cs, plan, { facts });
  assert.equal(group(r, 'cs-lower').items[0].used[0].where, 'prior credit');
  assert.equal(r.benchmarks[0].status, 'met');
});

test('the same class twice, or under its cross-listed code, only counts once', () => {
  const plan = samplePlan(p('computer-science'));
  plan.terms[0].items.push('ENGL250');
  plan.terms[1].items.push('WGSS255');
  plan.terms[2].items.push('ENGL250');
  const r = validatePlan(p('computer-science'), plan, { facts });
  const repeats = r.warnings.filter(w => w.type === 'repeat');
  assert.equal(repeats.length, 2);
  assert.match(repeats[0].text, /WGSS255 and ENGL250 are the same class/);
  const base = validatePlan(p('computer-science'), samplePlan(p('computer-science')), { facts });
  assert.equal(r.credits, base.credits + 3, 'only the first ENGL250 adds credits');
});

test('a line with choices counts once, and a choice can be a lettered topic (BMGT428*)', () => {
  const ib = p('international-business');
  const group = r => r.groups.find(g => g.id === 'ib-electives');
  // BMGT485 and INST453 are one line ("BMGT485 or INST453"): together they count as one of the four.
  const twice = validatePlan(ib, edit(ib, { 'Year 4 Fall': ['#ib-electives', 'BMGT485', '#ib-electives', 'INST453'], 'Year 4 Spring': ['#ib-electives', 'BMGT454', '#ib-electives', 'BMGT466'] }), { facts });
  assert.equal(group(twice).status, 'missing');
  assert.equal(group(twice).have.courses, 3);
  // BMGT428J (a topic of BMGT428) fills the "BMGT321 or BMGT428" line.
  const topic = validatePlan(ib, edit(ib, { 'Year 4 Fall': ['#ib-electives', 'BMGT428J', '#ib-electives', 'INST453'], 'Year 4 Spring': ['#ib-electives', 'BMGT454', '#ib-electives', 'BMGT466'] }), { facts });
  assert.equal(group(topic).status, 'met');
  assert.ok(group(topic).used.some(u => u.code === 'BMGT428J'));
});

test('a benchmark can belong to one degree option (Economics B.A. vs B.S.)', () => {
  const econ = p('economics');
  const ba = validatePlan(econ, samplePlan(econ, 'ba'), { facts, option: 'ba' });
  const bs = validatePlan(econ, samplePlan(econ, 'bs'), { facts, option: 'bs' });
  assert.deepEqual(ba.benchmarks.map(b => b.items.map(i => i.item)), [['ECON200', 'ECON201', 'MATH120|MATH140']]);
  assert.deepEqual(bs.benchmarks.map(b => b.items.map(i => i.item)), [['ECON200', 'ECON201', 'MATH140', 'ECON300']]);
  // The B.S. sample takes ECON300 in Year 1 Spring; moved to Year 3 it misses the two-semester deadline.
  const plan = samplePlan(econ, 'bs');
  plan.terms[1].items.splice(plan.terms[1].items.indexOf('ECON300'), 1, '~3');
  plan.terms[4].items.splice(plan.terms[4].items.indexOf('~3'), 1, 'ECON300');
  assert.equal(validatePlan(econ, plan, { facts, option: 'bs' }).benchmarks[0].status, 'late');
});

test('one Scholarship in Practice course has to be outside the major', () => {
  // Government and Politics: GVPT201 and GVPT241 are both Scholarship in Practice, but they're in the major.
  const gvpt = p('government-and-politics');
  const ok = validatePlan(gvpt, samplePlan(gvpt), { facts });
  assert.equal(genEd(ok, 'DSSP-2').status, 'planned', 'the sample plan’s non-major DSSP slot');
  const inMajor = validatePlan(gvpt, edit(gvpt, { 'Year 3 Spring': ['@DSSP', '~3'] }), { facts });
  assert.equal(genEd(inMajor, 'DSSP-1').status, 'met');
  assert.equal(genEd(inMajor, 'DSSP-2').status, 'missing');
  // A Scholarship in Practice course from another subject meets it.
  const outside = validatePlan(gvpt, edit(gvpt, { 'Year 3 Spring': ['@DSSP', 'INST327'] }), { facts });
  assert.equal(genEd(outside, 'DSSP-2').status, 'met');
});

test("a group slot can carry a Gen Ed ('#hist-intro@DSHS'), and it counts for that Gen Ed", () => {
  assert.deepEqual(parseSlot('#hist-intro@DSHS'), { type: 'group', group: 'hist-intro', area: null, lab: false, genEd: ['DSHS'], credits: 3, raw: '#hist-intro@DSHS' });
  assert.deepEqual(parseSlot('#hist-intro@DSHS+DVUP').genEd, ['DSHS', 'DVUP']);
  assert.equal(parseSlot('#hist-intro').genEd, undefined, 'no tag, no genEd key');
  // History's plan has no other History and Social Sciences slots: the two tagged HIST slots fill both.
  const check = validatePlan(p('history'), samplePlan(p('history')), { facts });
  for (const id of ['DSHS-1', 'DSHS-2']) assert.equal(genEd(check, id).used?.code, '#hist-intro@DSHS', id);
});

test('a group can belong to several degree options (Communication)', () => {
  const comm = p('communication');
  const ids = option => validatePlan(comm, samplePlan(comm, option), { facts, option }).groups.map(g => g.id);
  assert.ok(ids('health').includes('comm-lsc') && !ids('health').includes('comm-lsc-media'));
  assert.ok(ids('media').includes('comm-lsc-media') && !ids('media').includes('comm-lsc'));
  assert.ok(!ids('pr').includes('comm-applied-1'), 'PR has its own applied courses');
});

test('exclude takes patterns: no ENGL398 topic counts as an English elective', () => {
  const engl = p('english');
  const plan = edit(engl, { 'Year 3 Fall': ['#engl-electives', 'ENGL398A'] });
  const g = group(validatePlan(engl, plan, { facts }), 'engl-electives');
  assert.notEqual(g.status, 'met');
  assert.ok(!g.used.some(u => u.code === 'ENGL398A'));
});

test('A sequence needs a different course for each part, and a rule can belong to one track', () => {
  const prog = {
    id: 'x', name: 'X', subjects: ['AOSC'], options: [{ id: 'a', name: 'A', default: true }, { id: 'b', name: 'B' }],
    groups: [{ id: 'seq', title: 'Sequence', kind: 'pick', count: 1, from: ['AOSC200+AOSC201+AOSC4xx+AOSC4xx'] }],
    rules: [{ type: 'totalCredits', min: 1 }, { type: 'note', option: 'b', text: 'Only for B' }],
  };
  const plan = courses => ({ terms: [{ label: 'Year 1 Fall', items: courses }] });
  const one = validatePlan(prog, plan(['AOSC200', 'AOSC201', 'AOSC401']), { facts });
  assert.notEqual(group(one, 'seq').status, 'met', 'one AOSC4xx course can’t fill both 400-level parts');
  const two = validatePlan(prog, plan(['AOSC200', 'AOSC201', 'AOSC401', 'AOSC420']), { facts });
  assert.equal(group(two, 'seq').status, 'met');
  assert.ok(!two.rules.some(r => r.title === 'Only for B'), 'option B’s rule is skipped for option A');
  assert.ok(validatePlan(prog, plan(['AOSC200']), { facts, option: 'b' }).rules.some(r => r.title === 'Only for B'));
});

test('Mathematics: eight 400-level courses per track, and the depth sequence reuses MATH410', () => {
  const math = p('mathematics');
  const r = validatePlan(math, samplePlan(math), { facts });
  assert.equal(group(r, 'math-t-depth').status, 'met');
  assert.equal(r.rules.filter(x => x.type === 'combined').length, 1);
  // Drop one elective slot: seven 400-level courses isn't enough.
  const short = edit(math, { 'Year 4 Spring': ['#math-t-elec', '~3'] });
  assert.equal(validatePlan(math, short, { facts }).rules.find(x => x.type === 'combined').status, 'missing');
});

test('Notices explain the majors we can’t plan, and go away once a major has requirements', async () => {
  const { REQUIREMENT_NOTICES, noticeHtml } = await import('../shared/data/requirement-notices.js');
  assert.ok(Object.keys(REQUIREMENT_NOTICES).length > 0);
  for (const [id, n] of Object.entries(REQUIREMENT_NOTICES)) {
    assert.ok(MAJOR_BY_ID[id], `${id} is a UMD major`);
    assert.ok(!REQUIREMENTS[id], `${id} has requirements now, so its notice should be removed`);
    assert.ok(n.short && n.title && n.text.length > 40 && n.links.length && n.links.every(l => /^https:\/\//.test(l.url)), id);
  }
  const html = noticeHtml('artificial-intelligence-computational-structures-for-ai-systems', s => String(s).replace(/</g, '&lt;'));
  assert.match(html, /Fall 2027/);
  assert.equal(noticeHtml('computer-science', s => s), '');
});

test('Music: an ensemble every semester counts each time, and lessons are 2 credits', () => {
  const mus = p('music-liberal-arts-program');
  for (const o of mus.options) {
    const r = validatePlan(mus, samplePlan(mus, o.id), { facts, option: o.id });
    assert.ok(r.ok, `${o.name}: ${JSON.stringify([...r.groups, ...r.rules].filter(x => ['missing', 'violation'].includes(x.status)).map(x => x.id || x.title))}`);
    assert.equal(r.credits, 120, o.name);
  }
  // The same ensemble five semesters: all five count, none is flagged as a repeat.
  const plan = { terms: ['Year 1 Fall', 'Year 1 Spring', 'Year 2 Fall', 'Year 2 Spring', 'Year 3 Fall'].map(label => ({ label, items: ['MUSC229A'] })) };
  const r = validatePlan(mus, plan, { facts, option: 'strings' });
  assert.equal(group(r, 'mus-ba-ens').status, 'met');
  assert.ok(!r.warnings.some(w => w.type === 'repeat'));
  // Outside the major's repeatable list, a second copy still counts once.
  const twice = validatePlan(p('computer-science'), { terms: [{ label: 'Year 1 Fall', items: ['CMSC131'] }, { label: 'Year 1 Spring', items: ['CMSC131'] }] }, { facts });
  assert.ok(twice.warnings.some(w => w.type === 'repeat'));
});

test('Bachelor of Music: every track passes, and the parts that differ by track stay with that track', () => {
  const bm = p('music-professional-program');
  for (const o of bm.options) {
    const r = validatePlan(bm, samplePlan(bm, o.id), { facts, option: o.id });
    assert.ok(r.ok, `${o.name}: ${JSON.stringify([...r.groups, ...r.rules, ...r.benchmarks].filter(x => ['missing', 'violation', 'late'].includes(x.status)).map(x => x.id || x.title || x.by))}`);
    assert.ok(r.credits >= 120, o.name);
  }
  const theory = validatePlan(bm, samplePlan(bm, 'theory'), { facts, option: 'theory' });
  assert.ok(!theory.groups.some(g => ['bm-recital', 'bm-conduct', 'bm-lessons'].includes(g.id)), 'Theory has no senior recital, conducting or B.M. lesson series');
  assert.ok(theory.rules.some(r => /portfolio/.test(r.title || '')));
  const strings = validatePlan(bm, samplePlan(bm, 'strings'), { facts, option: 'strings' });
  assert.ok(!strings.rules.some(r => /portfolio/.test(r.title || '')), 'the Theory application note stays with Theory');
  assert.ok(!bm.groups.some(g => g.id === 'arhu-global'), 'B.M. majors are exempt from Global Engagement');
  // The Senior Recital counts as the second Scholarship in Practice course, as the plans have it.
  assert.equal(strings.genEd.filter(s => /DSSP/.test(s.id) && ['met', 'planned'].includes(s.status)).length, 2);
});

test('Music Education: 137 credits, B-or-better gates, and student teaching alone in the last semester', () => {
  const me = p('music-education');
  for (const o of me.options) {
    const plan = samplePlan(me, o.id);
    const r = validatePlan(me, plan, { facts, option: o.id });
    assert.ok(r.ok, `${o.name}: ${JSON.stringify([...r.groups, ...r.rules, ...r.genEd].filter(x => ['missing', 'violation'].includes(x.status)).map(x => x.id || x.title))}`);
    assert.equal(r.credits, 137, o.name);
    assert.deepEqual(plan.terms.at(-1).items, ['MUED484', 'MUED494'], 'nothing else in the student-teaching semester');
  }
  assert.equal(me.groups.find(g => g.id === 'bme-333').minGrade, 'B');
  assert.equal(me.groups.find(g => g.id === 'bme-320').minGrade, 'B');
  assert.ok(!me.groups.some(g => g.id === 'arhu-158'), 'MUED186 stands in for ARHU158');
});

test('Neuroscience: 15 track credits with 9 in your own track and a lab, research outside the tracks', () => {
  const n = p('neuroscience');
  for (const o of n.options) {
    const r = validatePlan(n, samplePlan(n, o.id), { facts, option: o.id });
    assert.ok(r.ok, `${o.name}: ${JSON.stringify([...r.groups, ...r.rules].filter(x => ['missing', 'violation'].includes(x.status)).map(x => x.id || x.title))}`);
    assert.equal(r.credits, 120);
    assert.match(o.note, /TerpLaunch’s layout/);
  }
  // Three Behavioral and Cognitive courses don't make the Molecular track's 9 credits.
  const base = samplePlan(n, 'mcp');
  base.terms[5].items = base.terms[5].items.map(x => x === 'BCHM463' ? 'PSYC310' : x);
  base.terms[6].items = base.terms[6].items.map(x => x === 'BSCI446' ? 'PSYC355' : x === 'BSCI453' ? 'PHIL366' : x);
  const r = validatePlan(n, base, { facts, option: 'mcp' });
  assert.notEqual(group(r, 'neur-mcp').status, 'met');
  assert.ok(!n.groups.find(g => g.id === 'neur-mcp').from.some(c => c.startsWith('NEUR')), 'research credits count toward no track');
});
