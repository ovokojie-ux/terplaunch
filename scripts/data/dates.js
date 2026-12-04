// Import semester dates (first/last day of classes, breaks, finals, deadlines) from the registrar,
// and save a copy to datasets/umd/term-dates.json for fresh installs.
//   npm run data:dates
import fs from 'node:fs';
import { importTermDates, DATES_SNAPSHOT, DATES_PAGE } from '../../server/data/termDates.js';
import { closeDb } from '../../server/db.js';
try {
  console.log('Reading semester dates from the registrar…');
  const list = await importTermDates({ log: m => console.log(m) });
  const out = { source: DATES_PAGE, fetchedAt: new Date().toISOString(), terms: Object.fromEntries(list.map(d => [d.term, d])) };
  fs.writeFileSync(DATES_SNAPSHOT, JSON.stringify(out, null, 1) + '\n');
  console.log(`${list.length} semesters saved.`);
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { closeDb(); }
