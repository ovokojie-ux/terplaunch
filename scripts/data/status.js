// How fresh each kind of data is, and what to do for anything that's due.
//   npm run data:status
import { freshness } from '../../server/data/freshness.js';

const label = { ok: 'fresh', soon: 'due soon', due: 'DUE', never: 'not yet' };
for (const f of freshness()) {
  console.log(`${label[f.state].padEnd(9)} ${f.name}${f.detail ? ` (${f.detail})` : ''}: ${f.at ? `updated ${f.days === 0 ? 'today' : `${f.days} day${f.days === 1 ? '' : 's'} ago`}` : 'never updated here'}, refresh every ${f.every}`);
  if (f.state !== 'ok') console.log(`          ${f.todo}`);
}
