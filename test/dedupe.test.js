import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCompany, normalizeTitle, normalizeUrl, DedupeIndex, fingerprintOf, descriptionSimhash } from '../server/pipeline/dedupe.js';

const long = 'Design and test components for small rocket engines. '.repeat(20);

function entry(id, raw) {
  return { id, fingerprint: fingerprintOf(raw), company_norm: normalizeCompany(raw.company), title_norm: normalizeTitle(raw.title), location: raw.location, simhash: descriptionSimhash(raw.descriptionText), description_len: raw.descriptionText.length, urls: new Set([normalizeUrl(raw.url)]) };
}
const find = (idx, raw) => idx.find(raw, { simhash: descriptionSimhash(raw.descriptionText), titleNorm: normalizeTitle(raw.title), companyNorm: normalizeCompany(raw.company), fp: fingerprintOf(raw) });

test('normalization', () => {
  assert.equal(normalizeCompany('Booz Allen Hamilton Inc.'), 'booz allen hamilton');
  assert.equal(normalizeCompany('Lockheed Martin Corporation'), 'lockheed martin');
  assert.equal(normalizeTitle('Software Engineer I (Remote) - Req #12345'), normalizeTitle('Software Engineer I'));
  assert.equal(normalizeTitle('Sr. Data Analyst'), 'senior data analyst');
  assert.equal(normalizeUrl('https://www.example.com/job/1?utm_source=x&gh_jid=1'), normalizeUrl('https://example.com/job/1/'));
});

test('merges cross-platform duplicates, keeps different cities separate', () => {
  const idx = new DedupeIndex();
  const a = { company: 'Acme Aerospace, Inc.', title: 'Associate Mechanical Engineer', location: 'Columbia, MD', descriptionText: long, url: 'https://acme.example/jobs/1' };
  idx.add(entry('j1', a));
  assert.equal(find(idx, { ...a, url: 'https://acme.example/jobs/1?utm_source=linkedin' })?.entry.id, 'j1', 'same link');
  assert.equal(find(idx, { ...a, company: 'Acme Aerospace', title: 'Associate Mechanical Engineer (On-site)', url: 'https://www.linkedin.com/jobs/view/9' })?.entry.id, 'j1', 'same company/title/city');
  assert.equal(find(idx, { ...a, location: 'Seattle, WA', url: 'https://acme.example/jobs/2' }), null, 'different city is a different opening');
  const repost = find(idx, { ...a, company: 'Talent Staffing Solutions', url: 'https://indeed.example/x' });
  assert.equal(repost?.entry.id, 'j1');
  assert.equal(repost.repost, true);
});
