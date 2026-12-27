import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REQUIREMENTS, matchesPattern } from '../shared/requirements.js';
import { catalogFrom } from '../shared/courseFacts.js';
import { buildPlan, makeTaste, tasteScore, restrictionBlocks } from '../shared/planBuilder.js';

const snapshot = JSON.parse(fs.readFileSync(new URL('../datasets/umd/requirement-courses.json', import.meta.url), 'utf8'));
const catalog = catalogFrom(snapshot);
const careers = JSON.parse(fs.readFileSync(new URL('../datasets/onet/careers.json', import.meta.url), 'utf8')).careers;
const career = code => careers.find(c => c.code === code);
const build = (id, opts = {}) => buildPlan({ program: REQUIREMENTS[id], catalog, ...opts });
const items = plan => plan.terms.flatMap((t, ti) => t.items.map(i => ({ ...i, ti, label: t.label })));
const codes = plan => items(plan).flatMap(i => i.codes);

test('every major builds a complete, valid plan, with and without interests', () => {
  const cases = [
    ['computer-science', { interests: ['machine learning', 'music'], career: career('15-2051.00') }],
    ['psychology', { interests: ['child development'], career: career('19-3033.00') }],
    ['psychology', { option: 'bs', interests: ['sports'] }],
    ['finance', { interests: ['real estate'], career: career('13-2051.00') }],
    ['biological-sciences', { interests: ['genetics'], prior: ['CHEM131', 'CHEM132'] }],
    ['mechanical-engineering', { interests: ['robotics'], career: career('17-2141.00'), prior: ['MATH140', 'MATH141', 'PHYS161'] }],
    ...Object.keys(REQUIREMENTS).map(id => [id, {}]),
  ];
  for (const [id, opts] of cases) {
    const plan = build(id, opts);
    assert.equal(plan.check.ok, true, `${id} ${JSON.stringify(opts.interests || [])}: ${JSON.stringify(plan.check.problems)}`);
    assert.equal(plan.check.warnings.length, 0, `${id}: ${plan.check.warnings.map(w => w.text).join('; ')}`);
    assert.ok(plan.check.credits >= 120, `${id} reaches 120 credits`);
    // No course twice (except ones the major repeats, like a music ensemble), and never both halves of a
    // cross-listed pair.
    const again = c => (REQUIREMENTS[id].repeatable || []).some(r => matchesPattern(c, r));
    const list = codes(plan).concat(opts.prior || []).filter(c => !again(c));
    assert.equal(new Set(list).size, list.length, `${id} repeats a course`);
    for (const c of list) for (const x of catalog.get(c)?.crossListed || []) assert.ok(!list.includes(x), `${id}: ${c} and ${x} are the same class`);
    // Nothing from Honors/Scholars, and no internship or independent-study credit unless the major requires it
    // (Journalism's core has JOUR396, a 2-credit internship).
    for (const c of list) assert.ok(!/^(HONR|HNUH|CPS)/.test(c), `${id} suggests ${c}`);
    for (const i of items(plan).filter(i => i.status !== 'required')) assert.ok(!/internship|experiential learning|independent study/i.test(i.title || ''), `${id} suggests ${i.value}`);
  }
});

test('interests and the dream job change what gets suggested, and say why', () => {
  const plain = build('computer-science');
  const ml = build('computer-science', { interests: ['machine learning'], career: career('15-2051.00') });
  assert.ok(codes(ml).includes('CMSC422'), 'Machine Learning is in the plan');
  // Linear algebra comes first, because it opens the door to Machine Learning.
  const math = items(ml).find(i => i.codes.includes('MATH240'));
  assert.ok(math, 'MATH240 is picked for the math course');
  assert.ok(math.why.some(w => /opens up (CMSC422|CMSC472|STAT426)/.test(w)), math.why.join('; '));
  const mlPick = items(ml).find(i => i.codes.includes('CMSC422'));
  assert.ok(mlPick.ti > math.ti, 'MATH240 comes before CMSC422');
  assert.notDeepEqual(codes(plain), codes(ml));

  const music = build('psychology', { interests: ['music'] });
  const musical = items(music).filter(i => i.why.some(w => /your interest in music/.test(w)));
  assert.ok(musical.length >= 2, 'some electives or Gen Eds follow the interest');
  for (const i of items(music).filter(x => x.status === 'suggested')) assert.ok(i.alternatives.length > 0 || i.need, `${i.value} has alternatives`);
});

test('interest matching uses whole phrases and whole software names', () => {
  const taste = makeTaste({ interests: ['machine learning'], catalog });
  const ml = tasteScore(taste, catalog.get('CMSC422'));
  const teaching = tasteScore(taste, { title: 'Learning and Teaching', description: 'How children learn.', dept: 'TLPL' });
  assert.ok(ml.score > 5 && ml.why[0] === 'your interest in machine learning');
  assert.ok(teaching.score < 2, 'a course about "learning" alone is not machine learning');

  const job = { title: 'Analysts', description: '', tasks: [], skills: [], knowledge: [], hotTechnology: ['Microsoft PowerPoint', 'Microsoft Power BI', 'Microsoft Teams'] };
  const t2 = makeTaste({ career: job, catalog });
  assert.equal(tasteScore(t2, { title: 'Sea Power and Maritime Affairs', description: '', dept: 'NAVY' }).why.length, 0);
  assert.equal(tasteScore(t2, { title: 'Leading Global Teams', description: '', dept: 'ENES' }).why.length, 0);
  assert.match(tasteScore(t2, { title: 'Business Dashboards', description: 'Build reports in Power BI.', dept: 'BMGT' }).why[0], /Power BI/);
});

test('AP credit frees required slots and makes semesters lighter instead of adding filler', () => {
  const ap = build('mechanical-engineering', { prior: ['MATH140', 'MATH141', 'PHYS161'] });
  assert.equal(ap.check.ok, true);
  assert.ok(!codes(ap).includes('MATH140') && !codes(ap).includes('MATH141'));
  assert.ok(ap.notes.some(n => /MATH140: covered by credit you’re coming in with/.test(n)));
  assert.ok(ap.terms.some(t => t.lighter > 0), 'some semester got lighter');
  // Total counts the AP credit and stays close to the department's plan, not 11 credits over it.
  const plain = build('mechanical-engineering');
  assert.ok(ap.check.credits <= plain.check.credits + 4, `${ap.check.credits} vs ${plain.check.credits}`);
  for (const t of ap.terms) assert.ok(t.credits >= 12, `${t.label} stays full-time`);
});

test('prerequisites and seasons are respected', () => {
  for (const id of Object.keys(REQUIREMENTS)) {
    const plan = build(id, { interests: ['data', 'health'] });
    for (const i of items(plan)) {
      if (i.status !== 'suggested') continue;
      assert.notEqual(i.prereq, 'no', `${id} ${i.label}: ${i.value} needs ${i.prereqText}`);
      assert.notEqual(i.offered, false, `${id} ${i.label}: ${i.value} isn't offered that semester`);
    }
  }
  // CMSC351 comes after CMSC250 in the CS plan.
  const cs = build('computer-science');
  const at = c => items(cs).find(i => i.codes.includes(c)).ti;
  assert.ok(at('CMSC250') < at('CMSC351'));
});

test("the student's own picks stay, and the plan is re-checked around them", () => {
  const first = build('computer-science', { interests: ['security'] });
  const ti = first.terms.findIndex(t => t.items.some(i => i.slot.startsWith('#cs-areas')));
  const ii = first.terms[ti].items.findIndex(i => i.slot.startsWith('#cs-areas'));
  const pick = first.terms[ti].items[ii].value === 'CMSC414' ? 'CMSC417' : 'CMSC414';
  const again = build('computer-science', { interests: ['security'], swaps: { [`${ti}:${ii}`]: pick } });
  const item = again.terms[ti].items[ii];
  assert.equal(item.value, pick);
  assert.equal(item.status, 'chosen');
  assert.equal(codes(again).filter(c => c === pick).length, 1, 'not suggested a second time');
  assert.equal(again.check.ok, true);
});

test('restriction text: who a course is for', () => {
  assert.equal(restrictionBlocks('Must be in the Computer Science program.', { majorNames: ['Computer Science'] }), null);
  assert.ok(restrictionBlocks('Must be in the Nursing program.', { majorNames: ['Computer Science'] }));
});

test('many interests, jobs and AP credit: every plan still covers every requirement', () => {
  const interests = ['security', 'art', 'health', 'business', 'video games', 'space', 'politics', 'cooking'];
  const priors = [[], ['MATH140', 'MATH141'], ['PSYC100', 'ENGL101'], ['CHEM131', 'CHEM132', 'BSCI160']];
  for (const id of Object.keys(REQUIREMENTS)) {
    for (const option of [undefined, ...(REQUIREMENTS[id].options || []).map(o => o.id)]) {
      interests.forEach((interest, k) => {
        const job = careers[(k * 37) % careers.length];
        const plan = build(id, { option, interests: [interest], career: job, prior: priors[k % priors.length] });
        assert.equal(plan.check.ok, true, `${id} ${option || ''} "${interest}" ${job.title}`);
        // Credit-counted requirements never get a course with fewer credits than its slot.
        for (const t of plan.terms) for (const i of t.items) if (i.status === 'suggested' && i.slot.startsWith('#')) assert.ok(i.credits >= 3 || /:\d/.test(i.slot), `${id}: ${i.value} has ${i.credits} credits`);
      });
    }
  }
});

test('credit coming in (AP elective credit, college classes) counts toward 120 and can lighten semesters', () => {
  const none = build('psychology', { interests: ['sports'] });
  const sum = p => p.terms.reduce((n, t) => n + t.credits, 0);
  // 3 credits of PSYC100 from a college class, plus 24 elective credits with no specific UMD course.
  const some = build('psychology', { interests: ['sports'], prior: [{ code: 'PSYC100', credits: 3 }], priorCredits: 24 });
  assert.deepEqual(some.incoming, { courses: 3, other: 24, total: 27 });
  assert.equal(some.check.ok, true);
  assert.equal(some.check.credits, sum(some) + 27, 'incoming credit is part of the total');
  assert.ok(sum(some) < sum(none), 'fewer credits left to take at UMD');
  assert.ok(some.terms.every(t => t.credits >= 12), 'every semester stays full-time');
  assert.ok(!codes(some).includes('PSYC100'), 'a course you have is not planned again');
  // Nothing coming in: nothing changes.
  assert.deepEqual(build('psychology', { interests: ['sports'], priorCredits: 0 }).incoming, { courses: 0, other: 0, total: 0 });
});

test('Scholarship in Practice slots go outside the major, and Smith plans keep 45 BMGT credits', () => {
  for (const id of Object.keys(REQUIREMENTS)) {
    const prog = REQUIREMENTS[id];
    assert.ok(prog.subjects?.length, `${id} names its own subject`);
    for (const interest of ['business', 'video games', 'health']) {
      const plan = build(id, { interests: [interest] });
      for (const t of plan.terms) for (const i of t.items) {
        // A slot whose Gen Ed the major's own courses already cover becomes a free elective (Dance: DANC109 and DANC207).
        if (i.slot.startsWith('@') && i.slot.includes('DSSP') && i.status === 'suggested' && i.counts.genEd.includes('DSSP')) assert.ok(!prog.subjects.includes(i.value.slice(0, 4)), `${id}: ${i.value} for ${i.slot}`);
      }
      const bmgt = prog.rules.find(r => r.type === 'deptCredits');
      if (bmgt) assert.equal(plan.check.rules.find(r => r.type === 'deptCredits').status !== 'missing', true, `${id} "${interest}"`);
    }
  }
});

test('a 4-credit Gen Ed slot gets a 4-credit course, so the plan keeps the department’s total', () => {
  // Criminology's sample plan adds up to exactly 120 with a 4-credit lab science (DSNL).
  for (const interest of ['security', 'health', 'space']) {
    const plan = build('criminology-and-criminal-justice', { interests: [interest] });
    const lab = items(plan).find(i => i.slot === '@DSNL:4');
    assert.ok(lab.credits >= 4, `${interest}: ${lab.value} has ${lab.credits} credits`);
    assert.ok(plan.check.credits >= 120, `${interest}: ${plan.check.credits} credits`);
  }
});
