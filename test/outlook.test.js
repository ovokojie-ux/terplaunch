import test from 'node:test';
import assert from 'node:assert/strict';
import { growthLabel, growthWords, versusAll, outlookLine } from '../shared/outlook.js';
import { outlookFor, getCareer, loadOutlook } from '../server/data/careers.js';
import { readRow } from '../scripts/data/outlook.js';

test('outlook words', () => {
  assert.equal(growthLabel(15.8), '+15.8%');
  assert.equal(growthLabel(-4.2), '−4.2%');
  assert.equal(growthLabel(null), '');
  assert.equal(growthWords(15.8, 2034), '15.8% more jobs by 2034');
  assert.equal(growthWords(-4.2, 2034), '4.2% fewer jobs by 2034');
  assert.equal(growthWords(0.3, 2034), 'about the same number of jobs by 2034');
  assert.equal(versusAll(15.8, 3.1), 'faster than all jobs (+3.1%)');
  assert.equal(versusAll(-4.2, 3.1), 'slower than all jobs (+3.1%)');
  assert.equal(versusAll(3.3, 3.1), 'about the same as all jobs (+3.1%)');
  assert.equal(outlookLine({ percent: 15.8, openings: 115200 }, 3.1, 2034), '15.8% more jobs by 2034, faster than all jobs (+3.1%). About 115,200 openings a year.');
  assert.equal(outlookLine({ percent: -1, openings: null }, null, null), '1% fewer jobs.');
});

test('importer keeps blanks as blanks', () => {
  assert.deepEqual(readRow({ Base: '35040', Projected: '40150', Change: '5110', PercentChange: '14.6', AvgAnnualOpenings: '' }),
    { base: 35040, projected: 40150, change: 5110, percent: 14.6, openings: null });
});

test('real outlook data: software developers, U.S. and Maryland, 2024 to 2034', () => {
  loadOutlook();
  const o = outlookFor('15-1252.00');
  assert.ok(o, 'outlook built (npm run data:outlook)');
  assert.equal(o.from, 2024); assert.equal(o.to, 2034);
  assert.equal(o.us.percent, 15.8); assert.equal(o.md.percent, 14.6);
  assert.equal(o.allJobs.us, 3.1);
  assert.equal(o.shared, false);
  assert.equal(outlookFor('15-1252.01')?.shared ?? true, true);
  assert.equal(outlookFor('99-9999.00'), null, 'unknown job: nothing made up');
  assert.equal(getCareer('15-1252.00').outlook.us.openings, 115200);
});

test('no outlook file: no outlook shown', () => {
  loadOutlook(null);
  assert.equal(outlookFor('15-1252.00'), null);
  loadOutlook(undefined);
});
