import test from 'node:test';
import assert from 'node:assert/strict';
import { bracketTax, marylandExemption, taxes, commute, figureOffer, offerVerdict, taxPlaceFor, taxPlaceLabel, COUNTIES } from '../shared/offers.js';
import { MARYLAND, DC, VIRGINIA, FEDERAL } from '../shared/data/taxes.js';
import { searchRent, rentPlace, NEARBY_CITIES } from '../server/data/rent.js';
import { readTable } from '../scripts/data/rent.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} ≠ ${b}`);

test('bracket tables match the published dollar amounts', () => {
  // Maryland Tax Rate Schedule I: "$4,697.50 plus 5% of the excess over $100,000" and so on.
  near(bracketTax(1000, MARYLAND.brackets), 20);
  near(bracketTax(3000, MARYLAND.brackets), 90);
  near(bracketTax(100000, MARYLAND.brackets), 4697.5);
  near(bracketTax(125000, MARYLAND.brackets), 5947.5);
  near(bracketTax(250000, MARYLAND.brackets), 12760);
  near(bracketTax(1000000, MARYLAND.brackets), 58385);
  // DC: $400; $2,200; $3,500; $19,650; $42,775; $91,525 at the bracket tops.
  near(bracketTax(10000, DC.brackets), 400);
  near(bracketTax(60000, DC.brackets), 3500);
  near(bracketTax(250000, DC.brackets), 19650);
  near(bracketTax(1000000, DC.brackets), 91525);
  // Virginia: $720 at $17,000.
  near(bracketTax(17000, VIRGINIA.brackets), 720);
  // Federal 2027: 10% of the first $12,800.
  near(bracketTax(12800, FEDERAL.brackets), 1280);
  near(bracketTax(0, FEDERAL.brackets), 0);
});

test('Maryland exemption shrinks with income (single)', () => {
  assert.equal(marylandExemption(60000), 3200);
  assert.equal(marylandExemption(100000), 3200);
  assert.equal(marylandExemption(100001), 1600);
  assert.equal(marylandExemption(140000), 800);
  assert.equal(marylandExemption(150001), 0);
});

test('a year of taxes in Prince George’s County', () => {
  const t = taxes({ salary: 85000, place: { kind: 'md', county: 'Prince George’s' } });
  near(t.federal, 9589.5); // (85,000 − 16,600) over the 2027 brackets
  near(t.socialSecurity, 5270);
  near(t.medicare, 1232.5);
  near(t.state, 3671.5); // 85,000 − 3,400 − 3,200 = 78,400 taxable
  near(t.local, 2508.8); // 3.2%
  near(t.takeHome, 85000 - t.total);
  // Counties with brackets.
  near(taxes({ salary: 85000, place: { kind: 'md', county: 'Anne Arundel' } }).local, 50000 * 0.027 + 28400 * 0.0294);
  near(taxes({ salary: 85000, place: { kind: 'md', county: 'Frederick' } }).local, 25000 * 0.0225 + 25000 * 0.0275 + 28400 * 0.0296);
  // DC and Virginia; another state at a flat rate; none picked = no state tax.
  near(taxes({ salary: 85000, place: { kind: 'dc' } }).state, 3500 + (85000 - 15000 - 60000) * 0.085);
  near(taxes({ salary: 85000, place: { kind: 'va' } }).state, 720 + (85000 - 9200 - 930 - 17000) * 0.0575);
  near(taxes({ salary: 50000, place: { kind: 'other', rate: 5 } }).state, 2500);
  assert.equal(taxes({ salary: 50000 }).state, 0);
});

test('401(k) lowers income tax, not Social Security; limits and caps apply', () => {
  const a = taxes({ salary: 85000, place: { kind: 'va' } });
  const b = taxes({ salary: 85000, k401: 5000, place: { kind: 'va' } });
  assert.ok(b.federal < a.federal && b.state < a.state);
  near(b.fica, a.fica);
  near(b.takeHome, a.takeHome - 5000 + (a.federal - b.federal) + (a.state - b.state));
  const rich = taxes({ salary: 250000, k401: 40000, place: { kind: 'va' } });
  assert.equal(rich.k401, 25500);
  near(rich.socialSecurity, 184500 * 0.062);
  near(rich.medicare, 250000 * 0.0145 + 50000 * 0.009);
  assert.equal(figureOffer({ salary: 500000, k401Pct: 10 }).k401Capped, true);
});

test('commute cost and time a month', () => {
  const d = commute({ mode: 'drive', minutes: 30, days: 5, miles: 10 });
  near(d.cost, 10 * 2 * 0.76 * 5 * 52 / 12);
  near(d.hours, 30 * 2 * 5 * 52 / 12 / 60);
  near(commute({ mode: 'transit', minutes: 30, days: 3, perDay: 6 }).cost, 6 * 3 * 52 / 12);
  assert.equal(commute({ mode: 'walk', minutes: 15, days: 5 }).cost, 0);
  assert.equal(commute({ mode: 'none', minutes: 15, days: 5 }).hours, 0);
});

test('offers: left each month, bonus after taxes, and the verdict', () => {
  const place = { kind: 'md', county: 'Montgomery' };
  const a = figureOffer({ salary: 80000, bonus: 5000, rent: 1900, taxPlace: place, commute: { mode: 'drive', minutes: 30, days: 5, miles: 12 } });
  near(a.left, a.takeHome / 12 - 1900 - a.commuteCost);
  assert.ok(a.bonusKept > 0 && a.bonusKept < 5000);
  const b = figureOffer({ salary: 80000, matchPct: 5, rent: 1900, taxPlace: place, commute: { mode: 'walk', minutes: 15, days: 5 } });
  const v = offerVerdict([{ name: 'A', ...a }, { name: 'B', ...b }]);
  assert.equal(v.best, 'B'); // same pay and rent, no driving costs
  assert.match(v.text, /^B leaves you \$\d+ more a month than A/);
  assert.ok(v.buts.some(x => /^B also saves you \d+ hours of commuting/.test(x)));
  assert.ok(v.buts.some(x => /^A’s signing bonus leaves you/.test(x)));
  assert.equal(offerVerdict([{ name: 'A', ...a }]), null);
  const same = offerVerdict([{ name: 'A', ...b }, { name: 'C', ...b }]);
  assert.equal(same.best, null);
  assert.match(same.text, /about the same/);
});

test('where you live sets the income tax', () => {
  assert.deepEqual(taxPlaceFor({ id: 'c24033', kind: 'county', name: "Prince George's County, Maryland" }), { kind: 'md', county: 'Prince George’s' });
  assert.deepEqual(taxPlaceFor({ id: 'c24510', kind: 'county', name: 'Baltimore city, Maryland' }), { kind: 'md', county: 'Baltimore City' });
  assert.deepEqual(taxPlaceFor({ id: 'c24005', kind: 'county', name: 'Baltimore County, Maryland' }), { kind: 'md', county: 'Baltimore County' });
  assert.deepEqual(taxPlaceFor({ id: 'c11001', kind: 'county', name: 'District of Columbia, District of Columbia' }), { kind: 'dc' });
  assert.deepEqual(taxPlaceFor({ id: 'c51013', kind: 'county', name: 'Arlington County, Virginia' }), { kind: 'va' });
  assert.equal(taxPlaceFor({ id: 'm47900', kind: 'metro', name: 'Washington-Arlington-Alexandria, DC-VA-MD-WV Metro Area' }), null);
  assert.equal(COUNTIES.length, 24); // 23 counties and Baltimore City
  assert.equal(taxPlaceLabel({ kind: 'md', county: 'Howard' }), 'Maryland, Howard County');
});

test('rent search: nearby cities lead to their county, word starts match', () => {
  const cp = searchRent('college park');
  assert.equal(cp.results[0].id, 'c24033');
  assert.equal(cp.results[0].via, 'College Park');
  assert.equal(searchRent('dc').results[0].label, 'Washington, DC');
  assert.ok(searchRent('arl').results.every(p => /\barl/i.test(p.label)));
  assert.equal(searchRent('').total, 0);
  for (const id of new Set(Object.values(NEARBY_CITIES))) assert.ok(rentPlace(id), id);
  const pg = rentPlace('c24033');
  assert.ok(pg.one > 500 && pg.one < 5000);
  assert.equal(pg.words, undefined);
});

test('rent importer reads the Census table', () => {
  const rows = readTable([
    ['NAME', 'B25031_001E', 'B25031_002E', 'B25031_003E', 'B25031_004E', 'state', 'county'],
    ['Howard County, Maryland', '2218', '-666666666', '2000', '2300', '24', '027'],
    ['Nowhere County, Maryland', '-666666666', '1', '1', '1', '24', '999'],
  ], 'county');
  assert.deepEqual(rows, [{ id: 'c24027', name: 'Howard County, Maryland', kind: 'county', all: 2218, studio: null, one: 2000, two: 2300 }]);
});
