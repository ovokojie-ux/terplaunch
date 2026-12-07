// The plan builder over HTTP. With an empty database it falls back to the saved course snapshot.
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';

const { createApp } = await import('../server/index.js');
const { REQUIREMENTS } = await import('../shared/data/requirements/index.js');
const server = createApp().listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;
test.after(() => server.close());
const post = (path, body) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('lists the majors we have requirements for', async () => {
  const r = await (await fetch(`${base}/requirements`)).json();
  assert.deepEqual(r.majors.map(m => m.id).sort(), Object.keys(REQUIREMENTS).sort());
  for (const id of ['biological-sciences', 'computer-science', 'finance', 'mechanical-engineering', 'psychology', 'accounting', 'supply-chain-management']) assert.ok(r.majors.some(m => m.id === id), id);
  assert.ok(r.majors.every(m => m.collegeName && /^\d{4}-\d\d-\d\d$/.test(m.read)), 'each major says its school and when we read it');
  assert.ok(r.majors.every(m => m.sources.length && m.sources.every(s => /^https:\/\//.test(s.url))));
  const cs = await (await fetch(`${base}/requirements/computer-science`)).json();
  assert.ok(cs.groups.length && cs.sample.length === 8);
  assert.equal((await fetch(`${base}/requirements/underwater-basket-weaving`)).status, 404);
});

test('builds a plan from interests, a dream job and AP credit', async () => {
  const res = await post('/plans/build', { major: 'computer-science', interests: ['machine learning'], career: '15-2051.00', prior: ['MATH140', { code: 'MATH141', credits: 4 }] });
  assert.equal(res.status, 200);
  const plan = await res.json();
  assert.equal(plan.catalog.source, 'snapshot');
  assert.equal(plan.check.ok, true);
  assert.equal(plan.career.title, 'Data Scientists');
  assert.equal(plan.terms.length, 8);
  const all = plan.terms.flatMap(t => t.items.flatMap(i => i.codes));
  assert.ok(!all.includes('MATH140'), 'AP credit is not planned again');
  assert.ok(all.includes('CMSC422'));
});

test('re-checks a plan the student edited', async () => {
  const { sample } = await (await fetch(`${base}/requirements/psychology`)).json();
  const terms = sample.map(t => ({ label: t.label, items: [...t.items] }));
  const ok = await (await post('/plans/check', { major: 'psychology', plan: { terms } })).json();
  assert.equal(ok.ok, true);
  terms[0].items = terms[0].items.filter(i => i !== 'PSYC100');
  const missing = await (await post('/plans/check', { major: 'psychology', plan: { terms } })).json();
  assert.equal(missing.ok, false);
  assert.equal(missing.groups.find(g => g.id === 'psyc-gateway').status, 'missing');
});

test('turns away bad input with a plain message', async () => {
  const cases = [
    [{ major: 'nope' }, 404],
    [{ major: 'psychology', option: 'phd' }, 400],
    [{ major: 'finance', career: 'banker' }, 400],
    [{ major: 'finance', prior: ['<script>'] }, 400],
  ];
  for (const [body, status] of cases) {
    const r = await post('/plans/build', body);
    assert.equal(r.status, status, JSON.stringify(body));
    assert.ok((await r.json()).error);
  }
  assert.equal((await post('/plans/check', { major: 'finance', plan: { terms: [] } })).status, 400);
});
