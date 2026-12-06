// Round 5 (Plan it extras): compare two jobs, Plan B paths, the internship ladder, the recruiting calendar
// and project ideas. Everything comes from O*NET records and real listings; nothing is guessed.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import { splitLists, compareCareers, planB, overlap, rarity, yearsFor, ladder, topSkills, startOf, recruitingFacts, projectTasks, projectIdeas } from '../shared/careerPaths.js';

const job = (id, level, extra = {}) => ({ id, title: `Job ${id}`, company: extra.company || 'Acme', location: 'College Park, MD', postedAt: extra.postedAt || '2026-12-01T00:00:00Z', analysis: { level, who: extra.who || null, skills: { required: extra.req || [], preferred: extra.pref || [] }, deadline: extra.deadline || null, startDate: extra.start || null, clearance: extra.clearance || null, citizenshipRequired: !!extra.citizen } });

test('compare two jobs: what they share and what is only in one', () => {
  assert.deepEqual(splitLists(['Python', 'SQL', 'Git'], ['sql', 'Excel']), { both: ['SQL'], onlyA: ['Python', 'Git'], onlyB: ['Excel'] }, 'any letter case');
  const a = { skills: ['Programming', 'Critical Thinking'], knowledge: ['Mathematics'], hotTechnology: ['Python'], interests: ['Investigative'], jobZone: 4, majors: [{ id: 'computer-science', name: 'Computer Science' }, { id: 'mathematics', name: 'Mathematics' }] };
  const b = { skills: ['Critical Thinking', 'Writing'], knowledge: ['Mathematics', 'Economics'], hotTechnology: [], interests: ['Investigative'], jobZone: 4, majors: [{ id: 'mathematics', name: 'Mathematics' }] };
  const x = compareCareers(a, b);
  assert.deepEqual(x.skills.both, ['Critical Thinking']);
  assert.deepEqual(x.tools.onlyA, ['Python']);
  assert.deepEqual(x.majors.both.map(m => m.id), ['mathematics']);
  assert.equal(x.sameZone, true);
});

test('Plan B: O*NET related jobs first, then the most overlap, rare tools counting more', () => {
  const careers = [
    { code: '1', title: 'Dream', jobZone: 4, hotTechnology: ['Python', 'Excel'], skills: ['Programming'], knowledge: [], related: ['2'] },
    { code: '2', title: 'Related', jobZone: 4, hotTechnology: ['Excel'], skills: [], knowledge: [], related: [] },
    { code: '3', title: 'Shares Python', jobZone: 4, hotTechnology: ['Python'], skills: ['Programming'], knowledge: [], related: [] },
    { code: '4', title: 'Shares Excel', jobZone: 4, hotTechnology: ['Excel'], skills: [], knowledge: [], related: [] },
    { code: '5', title: 'Excel and more', jobZone: 4, hotTechnology: ['Excel', 'Word'], skills: [], knowledge: [], related: [] },
    { code: '6', title: 'Shares Python, far', jobZone: 1, hotTechnology: ['Python'], skills: ['Programming'], knowledge: [], related: [] },
    { code: '7', title: 'Tools, All Other', jobZone: 4, hotTechnology: ['Python', 'Excel'], skills: ['Programming'], knowledge: [], related: [] },
  ];
  const w = rarity(careers);
  assert.ok(w('t:python') > w('t:excel'), 'Python is rarer than Excel here');
  assert.ok(overlap(careers[0], careers[2], w) > overlap(careers[0], careers[3], w));
  const r = planB(careers[0], careers, { min: 0.1 });
  assert.deepEqual(r.related.map(x => x.code), ['2']);
  assert.equal(r.similar[0].code, '3', 'sharing the rare tool and skill ranks first');
  assert.ok(!r.similar.some(x => x.code === '6'), 'much less preparation (job zone 1 vs 4) is left out');
  assert.ok(!r.similar.some(x => x.code === '7'), 'catch-all “…, All Other” groups are left out');
  assert.deepEqual(r.similar[0].tools.both, ['Python']);
  assert.deepEqual(r.similar.find(x => x.code === '5').tools.add, ['Word'], 'what’s new to learn');
});

test('Plan B on real O*NET data: Software Developers', async () => {
  const { planBFor } = await import('../server/data/careers.js');
  const r = planBFor('15-1252.00');
  assert.equal(r.title, 'Software Developers');
  assert.equal(r.related.length, 5);
  assert.ok(r.related.some(x => x.title === 'Computer Programmers'));
  assert.equal(r.similar[0].title, 'Web Developers');
  assert.ok(r.similar.every(x => x.share >= 0.3 && x.share <= 1));
  for (const x of [...r.related, ...r.similar]) assert.ok(x.toolSkills.add.every(s => !r.toolSkills.includes(s)), `${x.title}: a skill the dream job already uses isn’t “new”`);
  assert.equal(planBFor('99-9999.99'), null);
});

test('ladder: which class years a posting covers', () => {
  const now = new Date('2026-12-06T12:00:00Z'); // school year 2027: seniors graduate May 2027
  assert.equal(yearsFor(null, now), null, 'doesn’t say');
  assert.deepEqual(yearsFor({ all: true }, now), [1, 2, 3, 4]);
  assert.deepEqual(yearsFor({ years: [2, 3] }, now), [2, 3]);
  assert.deepEqual(yearsFor({ gradOnly: true }, now), []);
  assert.deepEqual(yearsFor({ gradFrom: { y: 2028, m: 5 }, gradTo: { y: 2029, m: 5 } }, now), [2, 3], 'graduating 2028–2029 = juniors and sophomores now');
  assert.deepEqual(yearsFor({ gradTo: { y: 2027, m: 12 } }, now), [4]);
});

test('ladder: rungs from listings, with the skills they ask for', () => {
  const jobs = [
    job('a', 'intern', { who: { years: [1, 2] }, req: ['Python'], postedAt: '2026-11-01T00:00:00Z' }),
    job('b', 'intern', { who: { years: [2] }, req: ['Python', 'SQL'], postedAt: '2026-12-01T00:00:00Z' }),
    job('c', 'intern', { req: ['Excel'] }),
    job('d', 'entry', { req: ['SQL'], pref: ['Python'] }),
    job('e', 'mid', { req: ['Go'] }),
  ];
  const r = ladder(jobs, { now: new Date('2026-12-06T12:00:00Z') });
  assert.deepEqual(r.rungs.map(g => g.total), [1, 2, 0, 0, 1]);
  assert.deepEqual(r.rungs[1].examples.map(j => j.id), ['b', 'a'], 'newest first');
  assert.deepEqual(r.rungs[1].skills, [{ name: 'Python', count: 2 }, { name: 'SQL', count: 1 }]);
  assert.equal(r.unsaid.total, 1, 'an internship that doesn’t say who can apply isn’t guessed into a year');
  assert.equal(r.rungs[4].label, 'After you graduate');
  assert.equal(r.fullTime, 1, 'mid-level jobs aren’t a first job');
  assert.deepEqual(topSkills([]), []);
});

test('recruiting: deadlines ahead, start dates and clearance from listings', () => {
  assert.deepEqual(startOf('Summer 2027'), { key: '2027-06-s', label: 'Summer 2027' }, 'a season stays a season');
  assert.deepEqual(startOf('Sept. 2027'), { key: '2027-09', label: 'September 2027' });
  assert.equal(startOf('as soon as possible'), null);
  const jobs = [
    job('a', 'intern', { deadline: '2026-12-20', start: 'June 2027', clearance: { level: 'Secret', obtainable: true, activeRequired: false }, citizen: true }),
    job('b', 'entry', { deadline: '2026-12-01', start: 'Summer 2027' }),
    job('c', 'entry', { deadline: '2027-01-15', start: 'June 2027', clearance: { level: 'TS/SCI', obtainable: false, activeRequired: true } }),
    job('d', 'entry'),
  ];
  const f = recruitingFacts(jobs, '2026-12-06');
  assert.deepEqual(f.deadlines.map(d => d.id), ['a', 'c'], 'past deadlines are dropped; soonest first');
  assert.equal(f.noDeadline, 1);
  assert.deepEqual(f.starts.map(s => [s.label, s.count]), [['June 2027', 2], ['Summer 2027', 1]]);
  assert.equal(f.startSaid, 3);
  assert.deepEqual(f.clearance, { total: 2, levels: [{ level: 'Secret', count: 1 }, { level: 'TS/SCI', count: 1 }], active: 1, obtainable: 1, citizenship: 1 });
  assert.equal(f.internships, 1);
});

test('project ideas: real tasks, skills you don’t have first, and who asks for them', () => {
  const tasks = [
    'Supervise the work of programmers.',
    'Analyze user needs and software requirements.',
    'Prepare reports or correspondence concerning project status.',
    'Modify existing software to correct errors.',
    'Assess patients’ needs.',
  ];
  assert.deepEqual(projectTasks(tasks), ['Analyze user needs and software requirements.', 'Modify existing software to correct errors.'], 'hands-on tasks you can do alone');
  const skills = [{ name: 'Python', count: 5 }, { name: 'SQL', count: 3 }, { name: 'Docker', count: 1 }];
  const employers = [{ name: 'Acme', count: 2, skills: ['Docker'] }, { name: 'Initech', count: 1, skills: ['Excel'] }];
  const ideas = projectIdeas({ tasks, skills, employers, have: ['python'] });
  assert.equal(ideas.length, 2);
  assert.deepEqual(ideas.map(x => x.use.map(u => u.name)), [['SQL', 'Docker'], ['Python']], 'ones you don’t have first, then by how often asked; each idea its own');
  assert.equal(ideas[1].use[0].have, true);
  assert.deepEqual(ideas[0].employers, [{ name: 'Acme', count: 2 }]);
  const many = Array.from({ length: 10 }, (_, i) => ({ name: `S${i}`, count: 10 - i }));
  const three = projectIdeas({ tasks: ['Analyze a.', 'Design b.', 'Build c.'], skills: many });
  assert.deepEqual(three.map(x => x.use.length), [3, 3, 3]);
  assert.equal(new Set(three.flatMap(x => x.use.map(u => u.name))).size, 9, 'no skill repeats across ideas');
  assert.deepEqual(projectIdeas({ tasks: ['Analyze a.', 'Design b.'], skills: [{ name: 'Python', count: 1 }] }).map(x => x.use.map(u => u.name)), [['Python'], ['Python']], 'one skill: both ideas use it');
  assert.deepEqual(projectIdeas({ tasks: ['Assess patients.'], skills }), []);
});

test('Round 5: pages and API', async () => {
  const { SECTIONS } = await import('../public/js/features.js');
  const all = SECTIONS.plan.groups.flatMap(([, l]) => l);
  const hrefs = { P5: '/plan/recruiting', P6: '/plan/ladder', P7: '/plan/compare-jobs', P8: '/plan/plan-b', P9: '/plan/projects' };
  for (const [id, href] of Object.entries(hrefs)) { const f = all.find(x => x.id === id); assert.equal(f.href, href, id); assert.equal(f.now, true, id); }
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const href of Object.values(hrefs)) assert.equal((await fetch(base + href)).status, 200, href);
    for (const f of ['/js/pages/comparejobs.js', '/js/pages/planb.js', '/js/pages/ladder.js', '/js/pages/recruiting.js', '/js/pages/projects.js', '/js/state/skills.js', '/shared/careerPaths.js']) assert.equal((await fetch(base + f)).status, 200, f);
    const pb = await (await fetch(`${base}/api/careers/15-1252.00/plan-b`)).json();
    assert.equal(pb.related.length, 5);
    assert.equal(typeof pb.related[0].listings, 'number');
    const lad = await (await fetch(`${base}/api/careers/15-1252.00/ladder`)).json();
    assert.equal(lad.rungs.length, 5);
    assert.equal(typeof lad.unsaid.total, 'number');
    const pj = await (await fetch(`${base}/api/careers/15-1252.00/projects`)).json();
    assert.ok(pj.tasks.length > 0);
    assert.ok(Array.isArray(pj.employers));
    const rc = await (await fetch(`${base}/api/recruiting?code=15-1252.00&families=swe,nope`)).json();
    assert.deepEqual(rc.families.map(f => f.id), ['swe'], 'unknown kinds of jobs are ignored');
    assert.match(rc.today, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal((await fetch(`${base}/api/recruiting`)).status, 400);
    for (const p of ['plan-b', 'ladder', 'projects']) {
      assert.equal((await fetch(`${base}/api/careers/nope/${p}`)).status, 400, p);
      assert.equal((await fetch(`${base}/api/careers/99-9999.99/${p}`)).status, 404, p);
    }
  } finally { server.close(); }
});
