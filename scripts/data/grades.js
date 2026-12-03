// Import average GPAs and professor ratings from PlanetTerp (student-run, unofficial).
//   npm run data:grades
import { importPlanetTerp } from '../../server/data/planetterp.js';
import { closeDb } from '../../server/db.js';
try {
  console.log('Importing from PlanetTerp…');
  const r = await importPlanetTerp({ log: m => console.log(m) });
  console.log(`${r.courses} courses and ${r.professors} professors.`);
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { closeDb(); }
