// Connector parsing against payloads shaped like each public API's documented response.
import test from 'node:test';
import assert from 'node:assert/strict';
import { greenhouse, lever, ashby } from '../server/sources/ats.js';
import { terplink, tribe } from '../server/events/sources.js';
import { extractJobPostings, jobPostingToRaw } from '../server/sources/jsonld.js';

function mockFetch(routes) {
  globalThis.fetch = async (url) => {
    const path = String(url).split("?")[0];
    const hit = Object.entries(routes).find(([k]) => path.endsWith(k));
    if (!hit) return new Response('not found', { status: 404 });
    const body = typeof hit[1] === 'string' ? hit[1] : JSON.stringify(hit[1]);
    return new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
}

test('greenhouse', async () => {
  mockFetch({ 'boards-api.greenhouse.io/v1/boards/acme/jobs': { jobs: [{ id: 42, title: 'Data Analyst', updated_at: '2026-11-01T00:00:00Z', first_published: '2026-10-30T00:00:00Z', location: { name: 'Washington, DC' }, absolute_url: 'https://boards.greenhouse.io/acme/jobs/42', content: '&lt;p&gt;Analyze data with &lt;strong&gt;SQL&lt;/strong&gt;&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Python&lt;/li&gt;&lt;/ul&gt;', departments: [{ name: 'Analytics' }] }] } });
  const [j] = await greenhouse.fetchJobs({ token: 'acme', company: 'Acme', domain: 'acme.example' });
  assert.equal(j.sourceJobId, '42');
  assert.equal(j.location, 'Washington, DC');
  assert.match(j.descriptionText, /Analyze data with SQL\n+• Python/);
  assert.equal(j.isDirect, true);
  assert.deepEqual(await greenhouse.checkJob({ source: 'greenhouse:acme', source_job_id: '999' }), { status: 'gone', detail: 'Removed from employer’s Greenhouse board' });
});

test('lever', async () => {
  mockFetch({ 'api.lever.co/v0/postings/acme': [{ id: 'abc', text: 'Associate Engineer', categories: { location: 'Baltimore, MD', commitment: 'Full-time' }, descriptionPlain: 'Build things.', lists: [{ text: 'Requirements', content: '<li>MATLAB</li><li>SolidWorks</li>' }], hostedUrl: 'https://jobs.lever.co/acme/abc', applyUrl: 'https://jobs.lever.co/acme/abc/apply', createdAt: 1767225600000, workplaceType: 'hybrid', salaryRange: { min: 70000, max: 80000, currency: 'USD', interval: 'per-year-salary' } }] });
  const [j] = await lever.fetchJobs({ site: 'acme', company: 'Acme' });
  assert.equal(j.workMode, 'hybrid');
  assert.equal(j.salary.annualMax, 80000);
  assert.match(j.descriptionText, /Requirements:\n• MATLAB/);
});

test('ashby', async () => {
  mockFetch({ 'api.ashbyhq.com/posting-api/job-board/acme': { jobs: [{ id: 'u1', title: 'Policy Associate', location: 'Washington, DC', isRemote: false, isListed: true, publishedAt: '2026-11-01T00:00:00Z', jobUrl: 'https://jobs.ashbyhq.com/acme/u1', applyUrl: 'https://jobs.ashbyhq.com/acme/u1/application', descriptionPlain: 'Research policy.', employmentType: 'FullTime' }, { id: 'u2', title: 'Hidden', isListed: false }] } });
  const jobs = await ashby.fetchJobs({ org: 'acme', company: 'Acme' });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].applyUrl, 'https://jobs.ashbyhq.com/acme/u1/application');
});

test('terplink + wordpress events', async () => {
  const soon = new Date(Date.now() + 86400000).toISOString();
  mockFetch({
    'terplink.umd.edu/api/discovery/event/search': { value: [{ id: 123, name: 'Resume Workshop', organizationName: 'Career Club', description: '<p>Bring your resume</p>', location: 'Stamp 2100', startsOn: soon, endsOn: soon, imagePath: 'abc.png', categoryNames: ['Career'], benefitNames: ['Free Food'], visibility: 'Public' }] },
    'wp-json/tribe/events/v1/events': { events: [{ id: 5, title: 'Info Session', description: '<p>Hi</p>', url: 'https://dept.example/events/5', utc_start_date: '2099-01-01 17:00:00', utc_end_date: '2099-01-01 18:00:00', venue: { venue: 'Hall' }, organizer: [{ organizer: 'Dept' }], categories: [{ name: 'Careers' }] }] },
  });
  const [e] = await terplink.fetchEvents({});
  assert.equal(e.url, 'https://terplink.umd.edu/event/123');
  assert.deepEqual(e.perks, ['Free Food']);
  const [w] = await tribe.fetchEvents({ url: 'https://dept.example', organization: 'Dept' });
  assert.equal(w.startsAt, '2099-01-01T17:00:00.000Z');
});

test('schema.org JobPosting import', () => {
  const html = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"JobPosting","title":"Analyst I","datePosted":"2026-11-01","validThrough":"2026-12-31T00:00","hiringOrganization":{"@type":"Organization","name":"Acme","sameAs":"https://www.acme.example"},"jobLocation":{"@type":"Place","address":{"addressLocality":"Bethesda","addressRegion":"MD"}},"baseSalary":{"@type":"MonetaryAmount","currency":"USD","value":{"@type":"QuantitativeValue","minValue":60000,"maxValue":70000,"unitText":"YEAR"}},"description":"&lt;p&gt;Do analysis&lt;/p&gt;"}</script>`;
  const [jp] = extractJobPostings(html);
  const raw = jobPostingToRaw(jp, 'https://acme.wd1.myworkdayjobs.com/en-US/careers/job/1');
  assert.equal(raw.location, 'Bethesda, MD');
  assert.equal(raw.companyDomain, 'acme.example');
  assert.equal(raw.deadline, '2026-12-31');
  assert.equal(raw.salary.annualMin, 60000);
  assert.equal(raw.isDirect, true);
});
