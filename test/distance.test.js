// Jobs: the "Distance from campus" slider (asked Dec 11: "slider for area filter"). Jobs are kept when they
// are within the miles chosen; remote jobs stay unless you turn them off; a job we can't place is left out.
import test from 'node:test';
import assert from 'node:assert/strict';

test('distance: the jobs API keeps jobs within the miles chosen', async () => {
  const { createApp } = await import('../server/index.js');
  const { getDb } = await import('../server/db.js');
  const { processRaw } = await import('../server/pipeline/ingest.js');
  const { DedupeIndex } = await import('../server/pipeline/dedupe.js');
  getDb();
  const idx = new DedupeIndex();
  const raw = (title, location, extra = '') => ({ title, company: `Co ${title}`, location, url: `https://example.com/${encodeURIComponent(title)}`, applyUrl: `https://example.com/${encodeURIComponent(title)}`,
    platform: 'greenhouse', source: 'test', sourceJobId: title, isDirect: true, postedAt: new Date().toISOString(), descriptionText: `Entry level analyst. ${extra}` });
  processRaw(raw('Analyst Near', 'College Park, MD'), idx);
  processRaw(raw('Analyst DC', 'Washington, DC'), idx);
  processRaw(raw('Analyst Baltimore', 'Baltimore, MD'), idx);
  processRaw(raw('Analyst Far', 'Seattle, WA'), idx);
  processRaw(raw('Analyst Remote', 'Remote', 'This is a fully remote role.'), idx);
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}/api/jobs?q=analyst`;
    const titles = async q => (await (await fetch(base + q)).json()).items.map(x => x.job.title).sort();
    assert.ok((await titles('')).length >= 5);
    assert.deepEqual(await titles('&miles=10'), ['Analyst DC', 'Analyst Near', 'Analyst Remote']);
    assert.deepEqual(await titles('&miles=50'), ['Analyst Baltimore', 'Analyst DC', 'Analyst Near', 'Analyst Remote']);
    assert.deepEqual(await titles('&miles=10&remote=0'), ['Analyst DC', 'Analyst Near']);
    assert.ok((await titles('&miles=7')).length >= 5, 'an unknown step means any distance');
  } finally { server.close(); }
});
