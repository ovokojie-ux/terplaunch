// Links to each UMD major's official 4-year plan.
//
// www.4yearplans.umd.edu is a hub: it links to one page per college, and each college lists its
// majors' plans its own way (accordions, tables, nested lists; PDFs, Google Drive, Box). This opens
// each college page in a headless browser, records every link with where it sits on the page (its
// section heading, table row, parent list item, bold label), then matches links to majors.
//
//   npm run data:plans                 read the college pages and rebuild (needs Playwright + Chromium)
//   npm run data:plans -- --build-only rebuild shared/data/four-year-plans.js from the saved snapshot
//
// Only the college pages are read (12 requests). The plan files themselves are linked, not copied.
// A major with no plan link found still gets its college's plan page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SNAPSHOT = path.join(ROOT, 'datasets/umd/four-year-plans.json');
const OUT = path.join(ROOT, 'shared/data/four-year-plans.js');
export const HUB = 'https://www.4yearplans.umd.edu/';

// The hub's "General Education 4-Year Plans" links, one per college (Journalism links a PDF directly).
export const COLLEGE_PAGES = {
  ENGR: 'https://eng.umd.edu/advising/four-year-plans',
  AGNR: 'https://agnr.umd.edu/academics/advising/four-year-plans',
  ARCH: 'https://arch.umd.edu/programs/architecture/resources/student-resources/advising/undergraduate-advising/degree-planning',
  ARHU: 'https://www.arhu.umd.edu/academicplans',
  // The hub's link redirects here.
  BSOS: 'https://fellercenter.umd.edu/academic-advising/expectations-and-policies/graduation-plans',
  CMNS: 'https://cmns.umd.edu/undergraduate/advising-academic-planning/academic-planning/four-year-plans/four-year-plans-gened',
  EDUC: 'https://education.umd.edu/student-resources/student-services/coe-undergraduate-studies-student-services-office/major-four',
  INFO: 'https://ischool.umd.edu/academics/student-services/undergraduate-college-park/four-year-plans/',
  JOUR: 'https://www.4yearplans.umd.edu/documents/JournalismFourYearPlanDoc.pdf',
  BMGT: 'https://www.rhsmith.umd.edu/programs/undergraduate/academics/academic-majors',
  SPH: 'https://sph.umd.edu/academics/advising-resources/undergraduate-center-academic-success-and-achievement/casa-advising/undergraduate-center-academic-success-and-achievement-four-year-plans-and-benchmarks',
  SPP: 'https://spp.umd.edu/spp_4-year_plan',
};

// Runs in the page: every link in the main content, with its surroundings.
function readLinks() {
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const root = document.querySelector('main') || document.body;
  const visible = h => clean(h.innerText) && !h.closest('nav, footer');
  const h2s = [...root.querySelectorAll('h1, h2')].filter(visible);
  const h3s = [...root.querySelectorAll('h3, h4')].filter(visible);
  const accs = [...root.querySelectorAll('summary, button, [class*="accordion__label"], [class*="accordion-title"]')].filter(visible);
  const strongs = [...root.querySelectorAll('strong, b')].filter(visible);
  const follows = (x, a) => !!(x.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) && !x.contains(a);
  const before = (a, list) => { let last = null; for (const x of list) if (follows(x, a)) last = x; return last; };
  return [...root.querySelectorAll('a[href]')].filter(a => !a.closest('nav, footer, header')).map(a => {
    const h2 = before(a, h2s), h3 = before(a, h3s), acc = before(a, accs);
    const near = [h2, h3, acc].filter(Boolean).reduce((m, x) => (!m || follows(m, x) ? x : m), null);
    const strong = before(a, strongs);
    const td = a.closest('td'), tr = a.closest('tr');
    const li = a.closest('li'), outer = li?.parentElement?.closest('li');
    const block = a.closest('p, li, td');
    let note = block ? clean(block.innerText).replace(clean(a.innerText), '').replace(/^[\s:,-]+|[\s:,-]+$/g, '') : '';
    if (note.length > 80 || (li && li.querySelector('ul'))) note = '';
    return {
      text: clean(a.innerText) || clean(a.getAttribute('title')), url: a.href,
      h2: h2 ? clean(h2.innerText) : '', h3: h3 ? clean(h3.innerText) : '', acc: acc ? clean(acc.innerText) : '',
      strong: strong && (!near || follows(near, strong)) ? clean(strong.innerText) : '',
      row: tr && td && tr.cells[0] !== td ? clean(tr.cells[0].innerText) : '',
      parent: outer ? clean([...outer.childNodes].filter(n => n.nodeType === 3 || (n.nodeType === 1 && !['UL', 'OL'].includes(n.tagName))).map(n => n.textContent).join(' ')) : '',
      note,
    };
  }).filter(l => /^https?:/.test(l.url));
}

// fellercenter.umd.edu (Behavioral and Social Sciences) sends its certificate without the intermediate
// certificate that links it to a trusted root. Desktop browsers fetch the missing piece themselves; this
// headless browser and Node don't. So we supply that public intermediate ("InCommon RSA OV SSL CA 3",
// from the address in the site's own certificate, saved in datasets/certs/) next to the usual trusted
// roots. The certificate is still fully checked; nothing is switched off.
const INCOMPLETE_CHAIN = { 'fellercenter.umd.edu': 'datasets/certs/incommon-rsa-ov-ssl-ca-3.pem' };

export function getWithIntermediate(url, pemPath, hops = 5) {
  const u = new URL(url);
  const ca = [...tls.rootCertificates, fs.readFileSync(path.join(ROOT, pemPath), 'utf8')];
  if (process.env.NODE_EXTRA_CA_CERTS) ca.push(fs.readFileSync(process.env.NODE_EXTRA_CA_CERTS, 'utf8')); // a corporate or sandbox proxy's CA
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  return new Promise((resolve, reject) => {
    const go = socket => {
      const req = https.get({ host: u.hostname, path: u.pathname + u.search, ca, servername: u.hostname, headers: { 'User-Agent': 'TerpLaunch data import' },
        ...(socket ? { createConnection: () => tls.connect({ socket, servername: u.hostname, ca }) } : {}) }, res => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops > 0) { res.resume(); return resolve(getWithIntermediate(new URL(res.headers.location, u).href, pemPath, hops - 1)); }
        let body = ''; res.setEncoding('utf8'); res.on('data', d => (body += d));
        res.on('end', () => (res.statusCode === 200 ? resolve({ url: u.href, body }) : reject(new Error(`HTTP ${res.statusCode} for ${u.href}`))));
      });
      req.setTimeout(60000, () => req.destroy(new Error('timeout'))); req.on('error', reject);
    };
    if (!proxy) return go(null);
    const p = new URL(proxy);
    http.request({ host: p.hostname, port: p.port, method: 'CONNECT', path: `${u.hostname}:443` })
      .on('connect', (res, socket) => (res.statusCode === 200 ? go(socket) : reject(new Error(`proxy said ${res.statusCode}`))))
      .on('error', reject).end();
  });
}

async function readPages() {
  let chromium;
  try { ({ chromium } = createRequire(import.meta.url)('playwright')); }
  catch { throw new Error('Playwright is not installed here. Run this where it is, or use --build-only.'); }
  const browser = await chromium.launch();
  const out = { hub: HUB, fetchedAt: new Date().toISOString(), colleges: {} };
  try {
    const page = await browser.newPage();
    for (const [code, url] of Object.entries(COLLEGE_PAGES)) {
      if (/\.pdf$/i.test(url)) { out.colleges[code] = { url, finalUrl: url, links: [] }; continue; }
      try {
        const pem = INCOMPLETE_CHAIN[new URL(url).hostname];
        if (pem) {
          const { url: finalUrl, body } = await getWithIntermediate(url, pem);
          // Show the page without running its scripts, with its own address as the base for links.
          await page.setContent(body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<head([^>]*)>/i, `<head$1><base href="${finalUrl}">`), { waitUntil: 'domcontentloaded' });
          out.colleges[code] = { url, finalUrl, links: await page.evaluate(readLinks) };
        } else {
          await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
          await page.waitForTimeout(1500);
          out.colleges[code] = { url, finalUrl: page.url(), links: await page.evaluate(readLinks) };
        }
        console.log(`  ${code}: ${out.colleges[code].links.length} links`);
      } catch (e) {
        out.colleges[code] = { url, error: e.message.split('\n')[0], links: [] };
        console.log(`  ${code}: could not read (${out.colleges[code].error})`);
      }
    }
  } finally { await browser.close(); }
  return out;
}

// ---------- matching links to majors ----------

export const norm = s => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();

// Names the colleges use that differ from the admissions list (normalized → major id).
export const ALIASES = {
  'art studio': 'studio-art', french: 'french-language-and-literature', russian: 'russian-language-and-literature',
  spanish: 'spanish-language-literatures-and-culture', 'music liberal arts': 'music-liberal-arts-program',
  'music performance': 'music-professional-program', 'animal and avian sciences': 'animal-science',
  'early childhood early childhood special education': 'early-childhood-and-early-childhood-special-education',
  'middle school math and science education': 'middle-school-education-mathematics-and-science',
  'secondary english education': 'secondary-education-english', 'secondary math education': 'secondary-education-mathematics',
  'secondary science education': 'secondary-education-science', 'secondary social studies education': 'secondary-education-social-studies',
  'world languages education': 'secondary-education-world-languages', 'special education': 'elementary-middle-special-education',
  'environmental sciences and policy': 'environmental-science-and-policy',
  'african american and africana studies': 'african-american-studies',
};

// Majors a college lists although admissions files them under another college.
const ALSO_LISTED = { CMNS: ['environmental-science-and-policy'], BSOS: ['social-data-science'] };

const FILE = /\.pdf($|\?)|\.xlsx?($|\?)|drive\.google|docs\.google|box\.com\/s\//i;
const NOT_A_PLAN = /concentration page|policy agreement|general education information|^degree requirements|freshm[ae]n|junior\/senior|sample blank|skip to/i;
const BOILERPLATE = /\b(four|4)[ -]year (graduation |degree )?plan( and| &)?( major curricula)?:?|\bgraduation plan:?|\bgeneral education\b|\bcurriculum workbook\b|\[ ?pdf ?\]|\bbachelor of (arts|science) in\b|^(bs|ba) /gi;

function tidy(x, majorName) {
  if (/^major checklist (and|&) sample\b/i.test(String(x))) return 'Checklist and sample plan';
  const degree = String(x || '').match(/^(B\.[AS]\.) in\b/);
  if (degree) return degree[1];
  let t = String(x || '').replace(BOILERPLATE, ' ').replace(/[*]+/g, '');
  if (majorName && norm(t) !== norm(majorName)) t = t.replace(new RegExp('^' + majorName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'), '');
  t = t.replace(/\s+/g, ' ').replace(/^[\s:,-]+|[\s:,-]+$/g, '').trim();
  if (/^\(.*\)$/.test(t)) t = t.slice(1, -1).trim();
  if (t.startsWith('(') && !t.includes(')')) t = t.slice(1).trim();
  if (t.endsWith(')') && !t.includes('(')) t = t.slice(0, -1).trim();
  return t;
}

function stripNames(text, major) {
  const names = [major.name, ...Object.entries(ALIASES).filter(([, id]) => id === major.id).map(([a]) => a)];
  let t = text;
  for (const n of names) {
    const words = n.replace(/&/g, 'and').split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/^and$/i, '(?:and|&)'));
    t = t.replace(new RegExp('^' + words.join('\\s+') + '\\b', 'i'), '');
  }
  return t.replace(/^[\s:,-]+/, '').trim();
}

/** Pick out each major's plan links from the snapshot. */
export function build(snap, majors) {
  const names = [];
  for (const m of majors) names.push([norm(m.name), m]);
  const byId = Object.fromEntries(majors.map(m => [m.id, m]));
  for (const [alias, id] of Object.entries(ALIASES)) if (byId[id]) names.push([alias, byId[id]]);
  names.sort((a, b) => b[0].length - a[0].length); // longest name wins ("global and foreign policy" over "policy")
  const find = (text, college) => {
    const t = ` ${norm(text)} `;
    for (const [n, m] of names) if ((m.colleges.includes(college) || ALSO_LISTED[college]?.includes(m.id)) && t.includes(` ${n} `)) return m;
    return null;
  };

  const plans = {}, unmatched = [];
  const add = (id, label, url, kind) => {
    const list = (plans[id] ??= []);
    if (!list.some(p => p.url === url)) list.push({ label, url, kind });
  };
  for (const [college, page] of Object.entries(snap.colleges)) {
    if (college === 'JOUR' && page.url) { for (const m of majors) if (m.colleges.includes('JOUR')) add(m.id, '4-year plan', page.url, 'file'); continue; }
    for (const l of page.links) {
      const deptPage = college === 'CMNS' && l.h2 === 'Sample Graduation Plans';
      if (!deptPage && (!FILE.test(l.url) || NOT_A_PLAN.test(l.text))) continue;
      if (college === 'BMGT' && !/4-year degree plan/i.test(l.text)) continue;
      if (/\bold requirements\b/i.test(l.strong)) continue; // the Smith School keeps superseded plans on the page
      const fields = [['parent', l.parent], ['acc', l.acc], ['h2', l.h2], ['strong', l.strong], ['h3', l.h3], ['text', l.text]];
      let major = null, used = null;
      for (const [k, v] of fields) if (v && (major = find(v, college))) { used = k; break; }
      if (!major) { unmatched.push({ college, ...l }); continue; }
      // Label: whatever tells this link apart from the major's other plans.
      // Bold text is a track name only on the Smith School's page; elsewhere it is benchmark detail.
      const strongLabel = used !== 'strong' && college === 'BMGT' && !/^new requirements$/i.test(l.strong) ? l.strong : '';
      const fileName = /\.(pdf|xlsx?)$/i.test(l.text);
      // A link with no words: name it after its file ("CCJS New Gen Ed Major Card 030322.pdf" → "CCJS New Gen Ed Major Card").
      const fromFile = !l.text ? decodeURIComponent(l.url.split('/').pop()).replace(/\.[a-z]+$/i, '').replace(/[\s_-]*\d{6}\b.*$/, '').replace(/[_-]+/g, ' ') : '';
      const headingRest = used === 'h3' ? stripNames(l.h3.replace(/\s*\([A-Z/]+\)\s*$/, ''), major) : '';
      const bits = [headingRest, used !== 'parent' ? l.parent : '', fromFile, (used !== 'text' || /^B\.[AS]\. in\b/.test(l.text)) && !fileName ? l.text : '', l.row, strongLabel, fromFile ? '' : l.note, fileName ? 'older version' : '']
        .map(x => tidy(x, major.name))
        .filter(x => x && (used === 'parent' || norm(x) !== norm(major.name)) && !/^pdf$/i.test(x));
      const label = deptPage ? 'Department page with sample plans and requirements' : bits.length ? bits.join(' · ').replace(/ · Present$/, ' - Present') : '4-year plan';
      // A second link with the same label is the college's plan for students who started earlier.
      const twin = (plans[major.id] || []).some(p => p.label === label && p.url !== l.url);
      add(major.id, twin ? `${label} (older version)` : label, l.url, deptPage ? 'page' : 'file');
    }
  }
  return { plans, unmatched };
}

export function moduleSource(snap, plans) {
  const pages = Object.fromEntries(Object.entries(COLLEGE_PAGES).map(([c, u]) => [c, snap.colleges[c]?.finalUrl || u]));
  const sorted = Object.fromEntries(Object.keys(plans).sort().map(k => [k, plans[k]]));
  return `// GENERATED by scripts/data/plans.js from UMD's 4-year plan pages (hub: ${HUB})
// on ${snap.fetchedAt.slice(0, 10)}. Do not edit by hand: run \`npm run data:plans\`.
// Links only; the colleges' own pages and files are the authority.

export const FOUR_YEAR_PLANS_SOURCE = ${JSON.stringify({ hub: HUB, fetchedAt: snap.fetchedAt, unreadable: Object.entries(snap.colleges).filter(([, p]) => p.error || (!p.links.length && !/\.pdf$/i.test(p.url))).map(([c]) => c) })};

/** Each college's page of 4-year plans (always shown, even when a major has its own links). */
export const COLLEGE_PLAN_PAGES = ${JSON.stringify(pages, null, 2)};

/** Major id → [{ label, url, kind: 'file' (a plan) | 'page' (a department page with plans) }], in the order the college lists them. */
export const FOUR_YEAR_PLANS = ${JSON.stringify(sorted, null, 1)};
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const buildOnly = process.argv.includes('--build-only');
    let snap;
    if (buildOnly) snap = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
    else {
      console.log('Reading college 4-year plan pages…');
      snap = await readPages();
      fs.writeFileSync(SNAPSHOT, JSON.stringify(snap, null, 1) + '\n');
    }
    const { MAJORS } = await import('../../shared/umd.js');
    const { plans, unmatched } = build(snap, MAJORS);
    fs.writeFileSync(OUT, moduleSource(snap, plans));
    const missing = MAJORS.filter(m => !plans[m.id]);
    console.log(`${Object.keys(plans).length} of ${MAJORS.length} majors have their own plan links; the rest link to their college's plan page.`);
    if (missing.length) console.log(`  No plan link found for: ${missing.map(m => m.name).join('; ')}`);
    if (unmatched.length) console.log(`  ${unmatched.length} plan links matched no major (check ALIASES): ${[...new Set(unmatched.map(u => `${u.college}: ${u.parent || u.acc || u.text}`))].join('; ')}`);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
