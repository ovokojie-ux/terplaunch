process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const B = await import('../scripts/data/careers.js');
const C = await import('../server/data/careers.js');
const { MAJORS } = await import('../shared/umd.js');
const { createApp } = await import('../server/index.js');

test('reads CSV with quotes, commas and line breaks inside fields', () => {
  const rows = B.parseCsv('﻿a,b,c\r\n1,"x, ""y""",3\n2,"line\nbreak",\n');
  assert.deepEqual(rows, [{ a: '1', b: 'x, "y"', c: '3' }, { a: '2', b: 'line\nbreak', c: '' }]);
});

test('reads the first sheet of an .xlsx (shared and inline strings, numbers)', () => {
  const rows = B.readXlsx(fs.readFileSync(new URL('./fixtures/cip-crosswalk.xlsx', import.meta.url)));
  const head = rows.findIndex(r => r?.[0] === '2020 CIP Code');
  assert.equal(head, 2);
  assert.deepEqual(rows[head + 1], ['11.0701', 'Computer Science', '15-1252.00', 'Software Developers']);
  assert.equal(rows[head + 3][3], 'Philosophy & Religion Teachers, Postsecondary');
});

const csv = h => (rows) => B.parseCsv([h, ...rows].join('\n'));
const fixture = () => ({
  csv: {
    occupation_data: csv('O*NET-SOC Code,Title,Description')(['15-1252.00,Software Developers,"Build software."', '15-2051.00,Data Scientists,Find patterns.', '25-1126.00,"Philosophy and Religion Teachers, Postsecondary",Teach.', '15-1299.08,Computer Systems Engineers/Architects,Design systems.']),
    task_statements: csv('O*NET-SOC Code,Title,Task ID,Task,Task Type')(['15-1252.00,x,1,Write code.,Core', '15-1252.00,x,2,Test code.,Core', '15-1252.00,x,3,Attend fairs.,Supplemental']),
    task_ratings: csv('O*NET-SOC Code,Title,Task ID,Task,Scale ID,Scale Name,Category,Data Value')(['15-1252.00,x,1,t,IM,Importance,,3.1', '15-1252.00,x,2,t,IM,Importance,,4.5']),
    essential_skills: csv('O*NET-SOC Code,Title,Element ID,Element Name,Scale ID,Scale Name,Data Value,Recommend Suppress,Not Relevant')(['15-1252.00,x,a,Critical Thinking,IM,I,3.9,N,', '15-1252.00,x,a,Critical Thinking,LV,L,6,N,']),
    transferable_skills: csv('O*NET-SOC Code,Title,Element ID,Element Name,Scale ID,Scale Name,Data Value,Recommend Suppress,Not Relevant')(['15-1252.00,x,b,Programming,IM,I,4.6,N,', '15-1252.00,x,b,Repairing,IM,I,1.2,N,Y']),
    knowledge: csv('O*NET-SOC Code,Title,Element ID,Element Name,Scale ID,Scale Name,Data Value,Recommend Suppress,Not Relevant')(['15-1252.00,x,c,Computers and Electronics,IM,I,4.8,N,']),
    education: csv('O*NET-SOC Code,Title,Element ID,Element Name,Scale ID,Scale Name,Category,Data Value')(['15-1252.00,x,e,RL,RL,s,6,85.2', '15-1252.00,x,e,RL,RL,s,8,10']),
    education_categories: csv('Element ID,Element Name,Scale ID,Scale Name,Category,Category Description')(['2.D.1,RL,RL,s,6,Bachelor\'s Degree', '2.D.1,RL,RL,s,8,Master\'s Degree']),
    job_zones: csv('O*NET-SOC Code,Title,Job Zone')(['15-1252.00,x,4', '15-2051.00,x,5', '25-1126.00,x,5', '15-1299.08,x,4']),
    career_interest_types: csv('O*NET-SOC Code,Title,Element ID,Element Name,Scale ID,Scale Name,Data Value')(['15-1252.00,x,i,Investigative,OI,O,6.2', '15-1252.00,x,i,Social,OI,O,1.1', '15-1252.00,x,i,Conventional,OI,O,5']),
    related_occupations: csv('O*NET-SOC Code,Title,Related O*NET-SOC Code,Related Title,Relatedness Tier,Index')(['15-1252.00,x,15-2051.00,y,Primary-Short,2', '15-1252.00,x,15-1299.08,y,Primary-Short,1', '15-1252.00,x,25-1126.00,y,Supplemental,3']),
    sample_of_reported_titles: csv('O*NET-SOC Code,Title,Reported Job Title,Shown in My Next Move')(['15-1252.00,x,Software Engineer,Y', '15-1252.00,x,Code Wizard,N']),
    software_skills: csv('O*NET-SOC Code,Title,Workplace Example,Element ID,Element Name,Hot Technology,In Demand')(['15-1252.00,x,Git,e,n,Y,N', '15-1252.00,x,Python,e,n,Y,Y', '15-1252.00,x,Notepad,e,n,N,N']),
  },
  crosswalkRows: B.readXlsx(fs.readFileSync(new URL('./fixtures/cip-crosswalk.xlsx', import.meta.url))),
  scorecard: { source: 's', school: 'UMD', fetchedAt: '2026-12-01', fields: [{ family: '1107', title: 'Computer Science', graduates: 956, earnings1yr: 104712, earnings4yr: 137931, nationalEarnings1yr: 80182 }] },
  majorCip: { 'computer-science': '11.0701', philosophy: '38.0101', 'social-data-science': null },
  majors: [{ id: 'computer-science', name: 'Computer Science' }, { id: 'philosophy', name: 'Philosophy' }, { id: 'social-data-science', name: 'Social Data Science' }],
});

test('builds jobs and links majors to them and to UMD earnings', () => {
  const d = B.build(fixture());
  const dev = d.careers.find(c => c.code === '15-1252.00');
  assert.deepEqual(dev.tasks, ['Test code.', 'Write code.'], 'core tasks, most important first');
  assert.deepEqual(dev.skills, ['Programming', 'Critical Thinking'], 'importance scale only; not-relevant dropped');
  assert.deepEqual(dev.education, { level: "Bachelor's Degree", percent: 85 });
  assert.deepEqual(dev.interests, ['Investigative', 'Conventional', 'Social']);
  assert.deepEqual(dev.hotTechnology, ['Python', 'Git'], 'hot technology only, in-demand first');
  assert.deepEqual(dev.titles, ['Software Engineer']);
  assert.deepEqual(dev.related, ['15-1299.08', '15-2051.00']);
  assert.deepEqual(d.majors['computer-science'], { cip: '11.0701', cipTitle: 'Computer Science', family: '1107', careers: ['15-1252.00', '15-2051.00'] });
  assert.equal(d.majors.philosophy.family, null, 'no UMD numbers for that field');
  assert.deepEqual(d.majors['social-data-science'].careers, []);
  assert.deepEqual(d.umdFields['1107'].majors, ['computer-science']);
  // Missing or wrong program codes stop the build instead of guessing.
  assert.throws(() => B.build({ ...fixture(), majorCip: { 'computer-science': '11.0701' } }), /no entry for "philosophy"/);
  assert.throws(() => B.build({ ...fixture(), majorCip: { ...fixture().majorCip, philosophy: '99.9999' } }), /not in O\*NET/);
});

test('keeps only bachelor\'s fields from College Scorecard and refuses a thin answer', () => {
  const p = (code, level, n) => ({ code, title: 'T.', credential: { level }, counts: { ipeds_awards2: n }, earnings: { '1_yr': { overall_median_earnings: 50000 }, '4_yr': {} } });
  const list = [...Array.from({ length: 45 }, (_, i) => p(String(1000 + i), 3, i)), p('9999', 5, 3)];
  const t = B.trimScorecard({ results: [{ 'school.name': 'UMD', 'latest.programs.cip_4_digit': list }] });
  assert.equal(t.fields.length, 45);
  assert.deepEqual(t.fields[1], { family: '1001', title: 'T', graduates: 1, earnings1yr: 50000, earnings4yr: null, nationalEarnings1yr: null });
  assert.throws(() => B.trimScorecard({ results: [{ 'latest.programs.cip_4_digit': list.slice(0, 5) }] }), /Only 5/);
  assert.throws(() => B.trimScorecard({}), /field-of-study/);
});

test('the shipped dataset covers every UMD major and only real job codes', () => {
  const d = C.loadCareers();
  assert.ok(d.careers.length > 900);
  const codes = new Set(d.careers.map(c => c.code));
  for (const m of MAJORS) {
    assert.ok(d.majors[m.id], `${m.id} is in the dataset`);
    for (const c of d.majors[m.id].careers) assert.ok(codes.has(c), `${m.id} → ${c}`);
  }
  for (const c of d.careers) for (const r of c.related) assert.ok(codes.has(r), `${c.code} related ${r}`);
  assert.equal(d.about.onet.license, 'CC BY 4.0');
});

test('career API: search, one job, careers for a major', async () => {
  C.loadCareers();
  const app = createApp();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    const s = await (await fetch(`${base}/careers?q=software+developer`)).json();
    assert.equal(s.results[0].title, 'Software Developers');
    assert.equal((await fetch(`${base}/careers?zone=9`)).status, 400);
    const one = await (await fetch(`${base}/careers/15-1252.00`)).json();
    assert.ok(one.majors.some(m => m.id === 'computer-science'));
    assert.ok(one.related.length && one.related[0].title);
    assert.match(one.onetUrl, /onetonline\.org/);
    assert.equal((await fetch(`${base}/careers/15-0000.00`)).status, 404);
    assert.equal((await fetch(`${base}/careers/nope`)).status, 400);
    const cs = await (await fetch(`${base}/majors/computer-science/careers`)).json();
    assert.equal(cs.cip, '11.0701');
    assert.ok(cs.umd.earnings1yr > 0 && cs.umd.graduates > 0);
    assert.ok(cs.careers.some(c => c.title === 'Software Developers'));
    const old = await (await fetch(`${base}/majors/community-health/careers`)).json();
    assert.equal(old.major.id, 'public-health-practice', 'old major names still work');
    assert.equal((await fetch(`${base}/majors/underwater-basketry/careers`)).status, 404);
  } finally { server.close(); }
});

test('career search: whole words, plurals, everyday phrasing, common jobs first', async () => {
  const { searchCareers } = await import('../server/data/careers.js');
  const top = (q, n = 3) => searchCareers({ q, limit: n }).results.map(r => r.title);
  assert.ok(!searchCareers({ q: 'cop', limit: 50 }).results.some(r => /Copilots/.test(r.title)), '"cop" is not part of "copilots"');
  assert.equal(top('nurse', 1)[0], 'Registered Nurses');
  assert.equal(top('nurses', 1)[0], 'Registered Nurses');
  assert.equal(top('software developers', 1)[0], 'Software Developers');
  assert.equal(top('I want a job in finance', 1)[0], 'Financial Managers', 'little words are ignored');
  assert.equal(top('I want to be a nurse', 1)[0], 'Registered Nurses');
  assert.equal(top('I would like to become a teacher', 3).length, 3);
  assert.ok(!top('finance', 3).some(t => /^Sales Representatives of Services/.test(t)), 'what follows "Except" in a title does not count');
  assert.ok(top('writing', 2).includes('Writers and Authors'), '"writing" finds writers');
  assert.ok(!top('doctor', 5).includes('Medical Assistants'), '"Doctor’s Assistant" is an assistant');
  assert.ok(top('teacher', 3).every(t => /Teachers/.test(t)) && !top('teacher', 3).some(t => /Postsecondary/.test(t)), 'common teaching jobs before narrow ones');
  assert.equal(searchCareers({ q: 'nurse.' }).total, searchCareers({ q: 'nurse' }).total);
  assert.ok(searchCareers({ q: 'c#' }).results.some(r => r.title === 'Software Developers'));
});
