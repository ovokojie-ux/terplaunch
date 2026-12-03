// Usage: npm run ingest [-- --only greenhouse:] [-- --events-only] [-- --no-verify]
import { getDb } from '../server/db.js';
import { runJobIngest } from '../server/pipeline/ingest.js';
import { runEventIngest } from '../server/events/ingest.js';
import { verifyJobs } from '../server/pipeline/verify.js';
import { enrichPending } from '../server/pipeline/llm.js';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
getDb();
if (!args.includes('--events-only')) {
  const r = await runJobIngest({ only });
  console.log(`\nJobs: ${r.tasks.length} sources processed, ${r.touched} jobs touched.`);
  if (!args.includes('--no-verify')) console.log('Verification:', await verifyJobs({ limit: 500, log: console.log }));
  console.log('AI enrichment:', await enrichPending({}));
}
if (!args.includes('--jobs-only')) await runEventIngest();
process.exit(0);
