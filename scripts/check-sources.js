// Probe every configured source and report which respond — the "is this board name right?" check.
// Fails fast (one attempt, 10s timeout) and probes several sources at once.
process.env.HTTP_RETRIES ??= '0';
process.env.HTTP_TIMEOUT_MS ??= '10000';
const { loadSourcesConfig } = await import('../server/config.js');
const { buildTasks, disabledKeyedSources } = await import('../server/sources/registry.js');
const { buildEventTasks } = await import('../server/events/sources.js');

const cfg = loadSourcesConfig();
const probes = [
  ...buildTasks(cfg).map(t => ({ kind: 'jobs', t, fn: () => t.connector.fetchJobs(t.arg) })),
  ...buildEventTasks(cfg).map(t => ({ kind: 'events', t, fn: () => t.connector.fetchEvents(t.arg) })),
];
const rows = [];
async function run({ kind, t, fn }) {
  const t0 = Date.now();
  let r;
  try { const items = await fn(); r = { kind, source: t.label, status: items.length ? 'OK' : 'EMPTY', items: items.length }; }
  catch (e) { r = { kind, source: t.label, status: 'FAIL', items: 0, error: e.message.slice(0, 140) }; }
  r.ms = Date.now() - t0;
  rows.push(r);
  console.log(`${r.status.padEnd(5)} ${kind.padEnd(6)} ${r.source.padEnd(58)} ${String(r.items).padStart(5)} items  ${r.error || ''}`);
}
const queue = [...probes];
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await run(queue.shift()); }));
for (const m of disabledKeyedSources()) console.log(`SKIP  keys   ${m.source.padEnd(58)} needs ${m.need}`);
const fails = rows.filter(r => r.status === 'FAIL');
console.log(`\n${rows.length - fails.length}/${rows.length} sources responded.${fails.length ? ' Fix or disable the FAIL rows in config/sources.json (or check this machine’s network access).' : ''}`);
process.exit(0);
