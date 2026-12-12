// Data freshness: what's due for a refresh, and the monthly AP/IB chart check.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';

const F = await import('../server/data/freshness.js');
const { getDb } = await import('../server/db.js');
const pick = (list, id) => list.find(x => x.id === id);

test('freshness: every source is listed, with nothing claimed for data we never had', () => {
  const now = new Date('2026-12-05T12:00:00Z');
  const list = F.freshness(now);
  assert.deepEqual(list.map(x => x.id), ['seats', 'courses', 'planetterp', 'term-dates', 'exam-charts', 'programs', 'plans', 'plan-files', 'requirements', 'careers', 'grads', 'pay', 'fairs', 'clearance', 'outlook', 'taxes', 'rent']);
  // An empty database: the self-refreshing ones haven't run yet.
  for (const id of ['seats', 'courses', 'planetterp', 'term-dates', 'exam-charts']) assert.equal(pick(list, id).state, 'never', id);
  // The files kept in the project were built this month.
  for (const id of ['programs', 'plans', 'requirements', 'careers', 'pay', 'fairs', 'clearance', 'outlook', 'taxes', 'rent']) assert.equal(pick(list, id).state, 'ok', id);
});

test('freshness: yearly files go "due soon", then "due"; pay follows BLS’s spring release', () => {
  const careersAt = Date.parse(pick(F.freshness(), 'careers').at);
  const at = days => new Date(careersAt + days * 86_400_000);
  assert.equal(pick(F.freshness(at(300)), 'careers').state, 'ok');
  assert.equal(pick(F.freshness(at(350)), 'careers').state, 'soon');
  assert.equal(pick(F.freshness(at(370)), 'careers').state, 'due');
  // The pay file holds the May 2025 survey. May 2026's comes out in spring 2027.
  assert.equal(pick(F.freshness(new Date('2027-03-01T12:00:00Z')), 'pay').state, 'ok');
  assert.equal(pick(F.freshness(new Date('2027-06-15T12:00:00Z')), 'pay').state, 'due');
});

test('freshness: the AP/IB chart check is recorded, and a change asks for a hand update', async () => {
  await F.recordExamChartCheck(async () => ({ changed: false, added: [], removed: [], edited: [] }));
  let c = pick(F.freshness(), 'exam-charts');
  assert.deepEqual([c.state, c.detail], ['ok', 'no change']);
  await F.recordExamChartCheck(async () => ({ changed: true, added: ['/sites/default/files/2027-06/ap-gen-ed-may-2027.pdf'], removed: [], edited: [] }));
  c = pick(F.freshness(), 'exam-charts');
  assert.equal(c.state, 'due');
  assert.match(c.detail, /new \/sites\/default\/files\/2027-06/);
  assert.match(c.todo, /by hand/);
  getDb().prepare(`DELETE FROM data_runs WHERE name = 'exam-charts'`).run();
});
