// E2: the field explorer. Job titles match careers by O*NET's own titles, and "hiring near campus"
// only counts real listings on the board within 50 miles of campus.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { careerPhrases, titleMatches } from '../shared/careerTitles.js';

const { processRaw } = await import('../server/pipeline/ingest.js');
const { DedupeIndex } = await import('../server/pipeline/dedupe.js');
const { createApp } = await import('../server/index.js');
const { SECTIONS } = await import('../public/js/features.js');

test('fields: career phrases come from the career’s own titles', () => {
  const dev = careerPhrases({ title: 'Software Developers', titles: ['Developer', 'Software Architect', 'Software Engineer'] });
  assert.deepEqual(dev, ['software developer', 'software architect', 'software engineer'], 'one-word "Developer" is too broad to use');
  assert.deepEqual(careerPhrases({ title: 'Accountants and Auditors', titles: [] }), ['accountant', 'auditor']);
  assert.deepEqual(careerPhrases({ title: 'Computer and Information Research Scientists', titles: [] }), ['computer and information research scientist']);
  assert.deepEqual(careerPhrases({ title: 'Medical Scientists, Except Epidemiologists', titles: [] }), ['medical scientist']);
  assert.deepEqual(careerPhrases({ title: 'Registered Nurses', titles: ['Operating Room Registered Nurse (OR RN)'] }), ['registered nurse', 'operating room registered nurse']);
  assert.ok(titleMatches('Software Engineer I (New Grad 2027)', dev));
  assert.ok(titleMatches('Senior Software Engineers - Platform', dev));
  assert.ok(!titleMatches('Business Developer', dev));
  assert.ok(titleMatches('Staff Accountant (Entry Level)', ['accountant']));
  assert.ok(!titleMatches('Accounts Payable Clerk', ['accountant']));
});

test('fields: the explorer is in the menu, and hiring counts only real jobs near campus', async () => {
  const e2 = SECTIONS.find.groups.flatMap(([, l]) => l).find(f => f.id === 'E2');
  assert.equal(e2.href, '/find/fields');
  assert.equal(e2.now, true);
  const main = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /renderFields/);
  assert.match(main, /renderField\(/);

  const idx = new DedupeIndex();
  const desc = 'Build web services in Python. Requirements: Bachelor’s degree in Computer Science. 0-1 years of experience. '.repeat(20);
  const job = (n, title, company, location) => ({ source: `greenhouse:t${n}`, platform: 'greenhouse', sourceJobId: String(n), title, company, companyDomain: `t${n}.example`, location, descriptionText: `${title} at ${company}, team ${n}. ${n % 2 ? "Satellite ground systems." : "Consulting for public agencies."} ` + desc, url: `https://boards.greenhouse.io/t${n}/jobs/${n}`, applyUrl: `https://boards.greenhouse.io/t${n}/jobs/${n}`, isDirect: true, postedAt: new Date().toISOString() });
  assert.equal(processRaw(job(1, 'Software Engineer I', 'Acme Space', 'Greenbelt, MD'), idx), 'created');
  assert.equal(processRaw(job(2, 'Associate Software Engineer', 'Booz Allen Hamilton', 'McLean, VA'), idx), 'created');
  assert.equal(processRaw(job(3, 'Software Engineer, New Grad', 'Far Away Co', 'Seattle, WA'), idx), 'created');
  assert.equal(processRaw(job(4, 'Marketing Coordinator', 'Acme Space', 'College Park, MD'), idx), 'created');

  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const h = await (await fetch(`${base}/api/careers/15-1252.00/hiring`)).json();
    assert.equal(h.total, 2, 'Seattle is too far and the marketing job is another career');
    assert.equal(h.search, 'software engineer', 'suggests the search that finds them');
    assert.deepEqual(h.employers.map(e => e.name).sort(), ['Acme Space', 'Booz Allen Hamilton']);
    assert.match(h.employers.find(e => e.name === 'Booz Allen Hamilton').tie, /Terp/);
    assert.equal((await fetch(`${base}/api/careers/nope/hiring`)).status, 400);
    assert.equal((await fetch(`${base}/api/careers/99-9999.99/hiring`)).status, 404);
    const f = await (await fetch(`${base}/api/fields/computing`)).json();
    assert.ok(f.subfields[0].majors.every(m => 'url' in m && 'lep' in m));
    for (const p of ['/find/fields', '/find/fields/computing']) {
      const res = await fetch(base + p);
      assert.equal(res.status, 200, p);
      assert.match(await res.text(), /css\/findit\.css/);
    }
  } finally { server.close(); }
});
