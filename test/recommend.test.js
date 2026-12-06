// shared/recommend.js and shared/platforms.js: clubs, resources and events that close your gaps, and the
// pre-filled job-board searches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { recommend, eventRelevance } from '../shared/recommend.js';
import { PLATFORMS, platformLinks, crossPlatformLinks } from '../shared/platforms.js';

const inDays = n => new Date(Date.now() + n * 86400000).toISOString();

test('an event scores for career content, your missing skills and your major', () => {
  const ev = { name: 'Python Workshop: resume projects', organization: 'Computer Science Undergraduate Office', tags: ['workshop', 'tech'], description: 'Free pizza.' };
  const r = eventRelevance(ev, { families: ['swe'], missingSkills: ['Python', 'Machine Learning'], majorName: 'Computer Science' });
  assert.equal(r.score, 4 + 2 + 3 + 2);
  assert.deepEqual(r.why, ['Career/professional development', 'Tech-focused', 'Builds Python', 'Related to Computer Science', 'Food provided']);
  // A skill only counts when every word of it is there.
  assert.ok(!r.why.some(w => /Machine Learning/.test(w)));
  assert.equal(eventRelevance({ name: 'Movie night', tags: [] }, { families: ['swe'] }).score, 0);
});

test('recommend: clubs and resources for your gaps, only upcoming events, best first', () => {
  const events = [
    { name: 'Cybersecurity Club CTF night', tags: ['tech', 'hackathon'], startsAt: inDays(3) },
    { name: 'Career fair prep (already happened)', tags: ['career'], startsAt: inDays(-3), endsAt: inDays(-3) },
    { name: 'Movie night', tags: [], startsAt: inDays(1) },
  ];
  const r = recommend({ profile: { majorId: 'computer-science', needsSponsorship: true }, missingSkills: ['Cybersecurity', 'Linux'], resumeReport: { overall: 70, categories: [] }, events });
  assert.equal(r.orgs[0].name, 'Cybersecurity Club');
  assert.match(r.orgs[0].why[0], /Builds Cybersecurity, Linux/);
  assert.ok(r.orgs.length <= 8 && r.orgs.every(o => o.score > 0));
  assert.ok(r.orgs.every((o, i) => i === 0 || r.orgs[i - 1].score >= o.score));
  const isss = 'International Student & Scholar Services (ISSS)';
  assert.deepEqual(r.resources.slice(0, 2).map(x => x.name), ['University Career Center & The President’s Promise', isss]); // resume under 85, then sponsorship
  assert.ok(!recommend({ profile: { majorId: 'computer-science' }, missingSkills: [] }).resources.some(x => x.name === isss));
  assert.ok(r.builders.length >= 1 && r.builders.every(b => b.skills.length && b.ideas.length));
  assert.deepEqual(r.events.map(x => x.event.name), ['Cybersecurity Club CTF night']);
  assert.equal(r.events[0].why[0], 'Hands-on project experience');
});

test('job-board links are pre-filled from your major and city, and skip boards outside your field', () => {
  const links = platformLinks({ majorId: 'computer-science', cities: ['washington-dc', 'remote'] });
  const by = id => links.find(l => l.id === id);
  assert.equal(by('linkedin').url, 'https://www.linkedin.com/jobs/search/?keywords=software%20engineer&location=Washington%2C%20DC&f_E=2&f_TPR=r604800&f_WT=2');
  assert.match(by('handshake').url, /^https:\/\/umd\.joinhandshake\.com\/stu\/postings\?query=software%20engineer&locations=Washington%2C%20DC$/);
  assert.ok(by('simplify') && by('intel'), 'tech lists show for computer science');
  assert.ok(!by('idealist'), 'the nonprofit board does not');
  for (const l of links) assert.doesNotThrow(() => new URL(l.url), l.id);
  const policy = platformLinks({ families: ['nonprofit'], query: 'program associate' });
  assert.ok(policy.find(l => l.id === 'idealist'));
  assert.ok(!policy.find(l => l.id === 'simplify'));
  assert.match(policy.find(l => l.id === 'indeed').url, /q=program%20associate&l=&/);
  assert.equal(PLATFORMS.length, new Set(PLATFORMS.map(p => p.id)).size);
});

test('cross-checking one job on other boards', () => {
  const links = crossPlatformLinks({ title: 'Data Analyst', company: 'AT&T' });
  assert.deepEqual(links.map(l => l.id), ['linkedin', 'indeed', 'handshake', 'glassdoor']);
  assert.equal(links[0].url, 'https://www.linkedin.com/jobs/search/?keywords=Data%20Analyst%20AT%26T');
  assert.equal(links[3].url, 'https://www.glassdoor.com/Search/results.htm?keyword=AT%26T');
});
