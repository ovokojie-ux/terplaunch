// Import every UMD undergraduate program (majors, minors, certificates, pre-professional tracks)
// from the public "All programs" page at admissions.umd.edu, then regenerate shared/data/programs.js.
//
//   npm run data:programs           read the page and rebuild (needs Playwright + Chromium)
//   npm run data:programs -- --build-only   rebuild shared/data/programs.js from the saved snapshot
//
// The page builds its list in the browser, so this opens it in a headless browser the way a visitor
// would: it reads the full list, then ticks each filter (college, interest, type, campus) one at a time
// to learn which programs belong to it. One page visit; nothing else is requested.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SNAPSHOT = path.join(ROOT, 'datasets/umd/programs.json');
const SOURCE = 'https://admissions.umd.edu/programs';

async function readPage() {
  let chromium;
  try { ({ chromium } = createRequire(import.meta.url)('playwright')); }
  catch { throw new Error('Playwright is not installed here. Run this where it is (npm i -D playwright && npx playwright install chromium), or use --build-only.'); }
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    await p.goto(SOURCE, { waitUntil: 'networkidle', timeout: 60000 });
    const read = () => p.$$eval('.results .entry-list .list > div', els => els.map(d => ({
      name: d.querySelector('h3')?.innerText.trim(),
      url: d.querySelector('h3 a')?.href || null,
      types: [...d.querySelectorAll('.types span')].map(s => s.innerText.trim()),
      description: d.querySelector('.rich-text')?.innerText.trim() || '',
    })));
    // The list is redrawn after each filter change; wait until the shown count matches the entries and holds.
    const settled = async notThis => {
      let last = '', same = 0;
      for (let k = 0; k < 80; k++) {
        await p.waitForTimeout(250);
        const s = await p.evaluate(() => { const hs = [...document.querySelectorAll('.results h3')]; return `${document.body.innerText.match(/showing (\d+) results/i)?.[1]}|${hs.length}|${hs.map(h => h.innerText).join('/')}`; });
        const [n, c] = s.split('|');
        if (s === last && n === c && s !== notThis) { if (++same >= 3) return s; } else same = 0;
        last = s;
      }
      throw new Error('The program list did not finish updating.');
    };
    const base = await settled('');
    const all = await read();
    const groups = await p.$$eval('.cat button.input-button', bs => bs.map(x => ({ label: x.getAttribute('aria-label').replace(/^filter by/, '').trim(), type: x.closest('.cat').dataset.type })));
    const filters = {};
    for (const g of groups) {
      const btn = p.locator('.cat button.input-button').filter({ hasText: g.label }).first();
      await btn.dispatchEvent('click');
      await settled(base);
      (filters[g.type] ??= {})[g.label] = (await read()).map(x => x.name);
      await btn.dispatchEvent('click');
      if (await settled('') !== base) throw new Error(`The list did not reset after the "${g.label}" filter.`);
    }
    return { source: SOURCE, fetchedAt: new Date().toISOString(), all, filters };
  } finally { await browser.close(); }
}

// Short college names for menus. Codes and full names come from the page's own filter labels.
const SHORT = {
  AGNR: 'Agriculture & Natural Resources', ARCH: 'Architecture, Planning & Preservation', ARHU: 'Arts & Humanities',
  BSOS: 'Behavioral & Social Sciences', BMGT: 'Business', CMNS: 'Computer, Mathematical & Natural Sciences',
  EDUC: 'Education', ENGR: 'Engineering', INFO: 'Information', JOUR: 'Journalism', SPH: 'Public Health', SPP: 'Public Policy',
};
// A few programs carry no college filter on the page. Fill in only what another public source states.
const COLLEGE_FIXES = {
  'studio-art': ['ARHU'], // api.umd.io majors list: College of Arts and Humanities
};
export const slug = name => name.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function build(snap) {
  const memberOf = (group, name) => Object.entries(snap.filters[group] || {}).filter(([, names]) => names.includes(name)).map(([label]) => label);
  const colleges = {};
  for (const label of Object.keys(snap.filters.colleges)) {
    const code = label.match(/\((\w+)\)\s*$/)?.[1];
    if (!code || !SHORT[code]) throw new Error(`Unknown college on the page: ${label}`);
    colleges[code] = { name: label.replace(/\s*\(\w+\)\s*$/, ''), short: SHORT[code] };
  }
  const codeOf = Object.fromEntries(Object.keys(snap.filters.colleges).map(l => [l, l.match(/\((\w+)\)\s*$/)[1]]));
  const programs = snap.all.map(e => {
    const t = new Set(e.types);
    const loc = memberOf('location', e.name);
    return {
      id: slug(e.name),
      name: e.name,
      kinds: [t.has('Major') && 'major', t.has('Minor') && 'minor', t.has('Certificate') && 'certificate', t.has('Pre-Professional Program') && 'pre-professional'].filter(Boolean),
      lep: t.has('Limited Enrollment Program'),
      colleges: memberOf('colleges', e.name).map(l => codeOf[l]).concat(memberOf('colleges', e.name).length ? [] : COLLEGE_FIXES[slug(e.name)] || []),
      interests: memberOf('interests', e.name),
      // UMD's "Shady Grove" filter also lists majors offered at College Park, so this only means "offered there".
      shadyGrove: loc.length > 0,
      url: e.url,
    };
  });
  const ids = programs.map(p => p.id);
  const dupes = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dupes.length) throw new Error('Two programs share an id: ' + dupes.join(', '));
  if (programs.length < 150) throw new Error(`Only ${programs.length} programs; the page may have changed. Not overwriting.`);
  const header = `// GENERATED by scripts/data/programs.js from ${snap.source}\n// on ${snap.fetchedAt.slice(0, 10)}. Do not edit by hand: run \`npm run data:programs\`.\n// Unofficial copy of public information; UMD's site is the authority.\n`;
  const programsJs = `${header}
export const PROGRAMS_SOURCE = ${JSON.stringify({ url: snap.source, fetchedAt: snap.fetchedAt })};

/** College code -> official name and a short name for menus. */
export const COLLEGES = ${JSON.stringify(colleges, null, 2)};

/** Interest areas, as UMD Admissions groups them. */
export const INTERESTS = ${JSON.stringify(Object.keys(snap.filters.interests))};

/**
 * Every undergraduate program. kinds: major, minor, certificate, pre-professional.
 * lep: Limited Enrollment Program. colleges: codes above (empty for campus-wide programs).
 * shadyGrove: offered at the Universities at Shady Grove (many are offered at College Park too).
 */
export const PROGRAMS = [
${programs.map(p => '  ' + JSON.stringify(p)).join(',\n')},
];
`;
  const descJs = `${header}
/** UMD Admissions' short description of each program, by program id. Loaded only when needed. */
export const PROGRAM_DESCRIPTIONS = ${JSON.stringify(Object.fromEntries(snap.all.map(e => [slug(e.name), e.description])), null, 1)};
`;
  return { programs, programsJs, descJs };
}

async function main() {
  const buildOnly = process.argv.includes('--build-only');
  let snap;
  if (buildOnly) snap = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
  else {
    console.log(`Reading ${SOURCE} …`);
    snap = await readPage();
    fs.mkdirSync(path.dirname(SNAPSHOT), { recursive: true });
  }
  const { programs, programsJs, descJs } = build(snap);
  if (!buildOnly) fs.writeFileSync(SNAPSHOT, JSON.stringify(snap, null, 1) + '\n');
  fs.writeFileSync(path.join(ROOT, 'shared/data/programs.js'), programsJs);
  fs.writeFileSync(path.join(ROOT, 'shared/data/program-descriptions.js'), descJs);
  const n = k => programs.filter(p => p.kinds.includes(k)).length;
  console.log(`${programs.length} programs: ${n('major')} majors, ${n('minor')} minors, ${n('certificate')} certificates, ${n('pre-professional')} pre-professional, ${programs.filter(p => p.lep).length} Limited Enrollment.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error(e.message); process.exit(1); });
}
