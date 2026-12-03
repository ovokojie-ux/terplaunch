// Re-check that listings still exist and are open; recompute trust. Usage: npm run verify [-- 500]
import { getDb } from '../server/db.js';
import { verifyJobs } from '../server/pipeline/verify.js';
getDb();
const limit = parseInt(process.argv[2] || '300', 10);
console.log(await verifyJobs({ limit, log: console.log }));
process.exit(0);
