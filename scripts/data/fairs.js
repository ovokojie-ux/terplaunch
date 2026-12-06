// Check shared/data/careerFairs.js against the University Career Center's fair page. Read-only: it lists
// the dates on the page and any that our copy doesn't have, so a person can update the file by hand.
//
//   npm run data:fairs
//   (behind a network proxy, Node's fetch needs NODE_USE_ENV_PROXY=1 set first)
import { fileURLToPath } from 'node:url';
import { CAREER_FAIRS, FAIRS_SOURCE } from '../../shared/data/careerFairs.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DATE = new RegExp(`\\b(${MONTHS.join('|')})\\s+(\\d{1,2})(?:\\s*[–-]\\s*(\\d{1,2}))?,\\s*(\\d{4})`, 'g');

/** The page's text, one line per block. */
export function pageLines(html) {
  return html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, '\n')
    .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#039;|&rsquo;/g, '’').split('\n').map(s => s.trim()).filter(Boolean);
}

/** Every full date written on the page ("February 25–26, 2027" -> 2027-02-25), with the line it's on. */
export function datesOnPage(lines) {
  const out = [];
  for (const line of lines) for (const m of line.matchAll(DATE)) {
    const iso = `${m[4]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
    out.push({ iso, line: line.slice(0, 140) });
  }
  return out;
}

/** Dates on the page that our copy doesn't list as a start or end. */
export function newDates(found, fairs = CAREER_FAIRS) {
  const ours = new Set(fairs.flatMap(f => [f.start, f.end]).filter(Boolean));
  return found.filter(d => !ours.has(d.iso));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const res = await fetch(FAIRS_SOURCE.url, { headers: { 'User-Agent': 'TerpLaunch data check' } });
  if (!res.ok) { console.error(`The fair page answered ${res.status}.`); process.exit(1); }
  const found = datesOnPage(pageLines(await res.text()));
  const missing = newDates(found);
  console.log(`${found.length} dates on the page; our copy (${FAIRS_SOURCE.term}, read ${FAIRS_SOURCE.read}) has ${CAREER_FAIRS.filter(f => f.start).length} dated events.`);
  if (missing.length) { console.log('Dates on the page that shared/data/careerFairs.js doesn’t have (check them, they may be registration dates):'); for (const d of missing) console.log(`  ${d.iso}  ${d.line}`); }
  else console.log('Every date on the page is in our copy.');
}
