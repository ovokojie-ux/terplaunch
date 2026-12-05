// BLS pay (OEWS): series codes, reading BLS's answers, and how pay reaches the careers API.
// The numbers below are made up for the test (marked TEST); real pay comes only from `npm run data:pay`.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';

const P = await import('../scripts/data/pay.js');
const C = await import('../server/data/careers.js');
const { createApp } = await import('../server/index.js');

test('pay: OEWS series codes for a job and place', () => {
  assert.equal(P.socOf('15-1252.00'), '151252');
  assert.equal(P.socOf('15-1299.08'), '151299');
  // The code BLS answered for software developers' median annual pay in the U.S.
  assert.equal(P.seriesId('us', '151252', 'median'), 'OEUN000000000000015125213');
  assert.equal(P.seriesId('md', '151252', 'employment'), 'OEUS240000000000015125201');
  assert.equal(P.seriesId('dc', '151252', 'median'), 'OEUM004790000000015125213');
});

test('pay: BLS answers are read as numbers, and "-" stays empty with BLS’s own note', () => {
  assert.deepEqual(P.readPoint({ value: '135980', footnotes: [{}] }), { value: 135980, note: null });
  const hourlyOnly = P.readPoint({ value: '-', footnotes: [{ code: '4', text: 'Wages for some occupations … are reported either as hourly wages or annual salaries.' }] });
  assert.equal(hourlyOnly.value, null);
  assert.match(hourlyOnly.note, /hourly wages/);
  const s = (id, year, value) => ({ seriesID: id, data: [{ year, value, footnotes: [{}] }] });
  const { pay, year } = P.collect([
    s(P.seriesId('us', '151252', 'median'), '2025', '1111'), // TEST
    s(P.seriesId('us', '151252', 'p90'), '2025', '2222'), // TEST
    s(P.seriesId('md', '151252', 'median'), '2025', '3333'), // TEST
    s('OEUN000000000000099999913', '2025', '9'), // not asked for: ignored
  ], ['151252']);
  assert.equal(year, '2025');
  assert.deepEqual(pay, { 151252: { us: { median: 1111, p90: 2222 }, md: { median: 3333 } } });
});

test('pay: careers carry BLS pay when the data is there, and nothing made up when it isn’t', async () => {
  C.loadPay({ about: { survey: 'May 2025 (TEST)', source: 'TEST' }, pay: {
    151252: { us: { median: 1000, p10: 500, p90: 2000, employment: 10 }, md: { median: 1100 }, dc: { median: 1200 } },
    272011: { us: { hourlyMedian: 20.5, notes: ['TEST note'] } },
  } });
  try {
    const p = C.payFor('15-1252.00');
    assert.deepEqual([p.us.median, p.us.p10, p.us.p90, p.md.median, p.dc.median, p.baltimore, p.shared], [1000, 500, 2000, 1100, 1200, null, false]);
    assert.equal(p.url, 'https://www.bls.gov/oes/current/oes151252.htm');
    assert.equal(C.payFor('15-1299.08'), null, 'no data for that group: null');
    const actor = C.payFor('27-2011.00');
    assert.deepEqual([actor.us.median, actor.us.hourlyMedian, actor.notes], [null, 20.5, ['TEST note']]);
    const server = createApp().listen(0);
    try {
      const base = `http://127.0.0.1:${server.address().port}/api`;
      const one = await (await fetch(`${base}/careers/15-1252.00`)).json();
      assert.equal(one.pay.md.median, 1100);
      const found = await (await fetch(`${base}/careers?q=software+developers&limit=3`)).json();
      assert.deepEqual(found.results.find(r => r.code === '15-1252.00').medianPay, { annual: 1000, hourly: null });
    } finally { server.close(); }
    C.loadPay(null);
    assert.equal(C.payFor('15-1252.00'), null);
    assert.equal(C.getCareer('15-1252.00').pay, null);
  } finally { C.loadPay(); }
});
