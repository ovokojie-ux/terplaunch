// Check whether UMD's registrar has posted new AP/IB credit charts since we copied them.
//   npm run data:credit
// The charts are PDFs with merged table cells, so they were copied by hand into
// shared/data/exam-credit.js. This compares the registrar's list of charts, and the two charts we
// copied, with what we saw last time (datasets/umd/exam-credit/sources.json). If anything changed,
// it says what, so the copy can be updated. Nothing is changed automatically.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCES = path.join(ROOT, 'datasets/umd/exam-credit/sources.json');

/** The PDF links on the registrar's page, sorted. */
export function chartLinks(html) {
  return [...new Set([...html.matchAll(/href="([^"]+\.pdf)"/gi)].map(m => m[1].replace(/^https?:\/\/registrar\.umd\.edu/, '')).filter(h => h.startsWith('/sites/default/files/')))].sort();
}

export async function checkExamCharts({ getText, getBytes, saved = JSON.parse(fs.readFileSync(SOURCES, 'utf8')) } = {}) {
  if (!getText || !getBytes) {
    const { getText: t, request } = await import('../../server/http.js');
    getText ??= t;
    getBytes ??= async u => { const r = await request(u); if (!r.ok) throw new Error(`HTTP ${r.status} for ${u}`); return Buffer.from(await r.arrayBuffer()); };
  }
  const links = chartLinks(await getText(saved.page));
  if (!links.length) throw new Error('The registrar page has no chart links any more; it may have moved.');
  const added = links.filter(l => !saved.charts.includes(l)), removed = saved.charts.filter(l => !links.includes(l));
  const edited = [];
  for (const [url, hash] of Object.entries(saved.copied)) {
    if (removed.some(r => url.endsWith(r))) continue;
    if (crypto.createHash('sha256').update(await getBytes(url)).digest('hex') !== hash) edited.push(url);
  }
  return { changed: !!(added.length || removed.length || edited.length), added, removed, edited };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const r = await checkExamCharts();
    if (!r.changed) console.log('The registrar\'s AP/IB charts are the ones we copied. Nothing to do.');
    else {
      console.log('The registrar\'s charts changed. Update shared/data/exam-credit.js by hand, then datasets/umd/exam-credit/.');
      for (const l of r.added) console.log(`  new chart:      ${l}`);
      for (const l of r.removed) console.log(`  chart removed:  ${l}`);
      for (const l of r.edited) console.log(`  chart edited:   ${l}`);
      process.exitCode = 2;
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
