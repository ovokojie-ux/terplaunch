// Import UMD's Schedule of Classes from Testudo into the local database.
//   npm run data:courses                    the term Testudo shows by default
//   npm run data:courses -- --term 202708   a specific term (YYYYMM: 01 spring, 05 summer, 08 fall, 12 winter)
//   npm run data:courses -- --seats-only    refresh open seats for every imported term
import { importTerm, refreshSeats, currentTerm, courseTerms } from '../../server/data/testudo.js';
import { closeDb } from '../../server/db.js';

const arg = name => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const log = m => console.log(m);
try {
  if (process.argv.includes('--seats-only')) {
    for (const t of courseTerms()) { log(`Refreshing open seats for ${t.label}…`); await refreshSeats(t.term, { log }); }
  } else {
    const term = arg('--term') || await currentTerm();
    if (!/^\d{4}(01|05|08|12)$/.test(term || '')) throw new Error(`Not a term: ${term}`);
    log(`Importing ${term} from Testudo (about 400 pages; a few minutes)…`);
    const r = await importTerm(term, { log });
    log(`${r.label}: ${r.courses} courses and ${r.sections} sections in ${r.departments} departments.`);
  }
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { closeDb(); }
