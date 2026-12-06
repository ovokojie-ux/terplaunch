import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRoute, sameRoute, cleanRoutes, routeCredits, defaultRouteName, MAX_ROUTES } from '../shared/routes.js';
import { estimate } from '../shared/examCredit.js';

const FY = { major: 'computer-science', majorName: 'Computer Science', interests: ['music'], exams: [{ kind: 'ap', exam: 'ap:math-calculus-bc', score: '5' }], college: [{ name: 'ENG 101', credits: 3, code: '' }], swaps: { '1:2': 'CMSC320' } };
const DREAM = { code: '15-1252.00', title: 'Software Developers', listing: { id: 'j1', title: 'SWE Intern', company: 'Example', skills: ['Python'] } };
const now = new Date('2026-12-06T12:00:00Z');

test('routes: a route is the plan answers plus the dream job, named after them', () => {
  const r = makeRoute({ fourYear: FY, dream: DREAM, majorName: 'Computer Science', now });
  assert.equal(r.name, 'Computer Science → Software Developers');
  assert.deepEqual(r.fourYear.career, { code: '15-1252.00', title: 'Software Developers' }, 'the plan aims at the route’s dream job');
  assert.equal(r.dream.listing.company, 'Example');
  assert.match(r.id, /^r[a-z0-9]+$/);
  assert.equal(makeRoute({ fourYear: { major: '' } }), null, 'no major, no route');
  assert.equal(defaultRouteName('Psychology', null), 'Psychology');
});

test('routes: the same answers are the same route, whatever the name or swap order', () => {
  const a = makeRoute({ fourYear: FY, dream: DREAM, name: 'A', now });
  const b = makeRoute({ fourYear: { ...FY, swaps: { '1:2': 'CMSC320' } }, dream: { ...DREAM, listing: null }, name: 'B', now });
  assert.ok(sameRoute(a, b));
  assert.ok(!sameRoute(a, makeRoute({ fourYear: FY, dream: null, now })), 'a different dream job is a different route');
  assert.ok(!sameRoute(a, makeRoute({ fourYear: { ...FY, interests: ['law'] }, dream: DREAM, now })));
  const swaps = makeRoute({ fourYear: { ...FY, swaps: { '1:2': 'CMSC320', '3:1': 'MATH240' } }, dream: DREAM, now });
  const swapped = makeRoute({ fourYear: { ...FY, swaps: { '3:1': 'MATH240', '1:2': 'CMSC320' } }, dream: DREAM, now });
  assert.ok(sameRoute(swaps, swapped));
});

test('routes: a stored list is cleaned and capped', () => {
  const good = makeRoute({ fourYear: FY, dream: DREAM, now });
  const list = cleanRoutes([good, good, { id: 'rbad1', fourYear: { major: '../x' } }, 'junk', ...Array.from({ length: 20 }, (_, i) => ({ ...good, id: `rmany${i}` }))]);
  assert.equal(list.length, MAX_ROUTES);
  assert.equal(list[0].id, good.id);
  assert.equal(new Set(list.map(r => r.id)).size, list.length);
  assert.deepEqual(cleanRoutes(null), []);
});

test('routes: credits coming in, counted like the four-year plan', () => {
  const r = makeRoute({ fourYear: FY, now });
  assert.equal(routeCredits(r, estimate), estimate([{ kind: 'ap', exam: 'ap:math-calculus-bc', score: '5' }]).total + 3);
  const dup = makeRoute({ fourYear: { ...FY, college: [{ name: 'Calc II', credits: 4, code: 'MATH141' }] }, now });
  const est = estimate([{ kind: 'ap', exam: 'ap:math-calculus-bc', score: '5' }]);
  assert.ok(est.courses.includes('MATH141'));
  assert.equal(routeCredits(dup, estimate), est.total, 'a college class that repeats an AP course counts once');
});
