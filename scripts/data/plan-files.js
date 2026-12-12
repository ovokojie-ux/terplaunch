// Copies each major's official 4-year plan (the PDF or Google Sheet its college links) into TerpLaunch, semester by
// semester, so the plan shows on the site instead of as a link.
//
//   npm run data:plan-files                 download every plan file, read it, rebuild (needs pdftotext from poppler)
//   npm run data:plan-files -- --build-only rebuild shared/data/plan-files.js from the saved snapshot
//   npm run data:plan-files -- --only economics,english    just these majors (for checking the reader)
//
// Links come from shared/data/four-year-plans.js (`npm run data:plans`). Each file's text and where it sits on the
// page is saved to datasets/umd/plan-files.json.gz, so the reader (scripts/data/plan-parse.js) can be rerun without
// downloading. A plan the reader can't check (its semesters don't add up to the plan's own totals, or fewer than six
// semesters) is left out, and the site keeps linking it.
import fs from 'node:fs';
import zlib from 'node:zlib';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FOUR_YEAR_PLANS } from '../../shared/data/four-year-plans.js';
import { parsePlan, UNIT } from './plan-parse.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SNAPSHOT = path.join(ROOT, 'datasets/umd/plan-files.json.gz');
const OUT = path.join(ROOT, 'shared/data/plan-files.js');
const UA = 'TerpLaunch data build (student project; reads public 4-year plans)';

const decode = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

// ------------------------------------------------------------------ reading files into cells
/** PDF → cells: runs of words on a line, split where the gap is wide (a new column). */
export function pdfCells(file) {
  const xml = execFileSync('pdftotext', ['-bbox-layout', file, '-'], { maxBuffer: 64 << 20 }).toString('utf8');
  const cells = [];
  const r = n => Math.round(n * 10) / 10;
  let p = 0;
  for (const page of xml.split('<page ').slice(1)) {
    p++;
    for (const line of page.split('<line ').slice(1)) {
      const words = [...line.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)]
        .map(m => ({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], t: decode(m[5]) }));
      words.sort((a, b) => a.x0 - b.x0);
      let cur = null;
      for (const w of words) {
        const h = w.y1 - w.y0;
        if (cur && w.x0 - cur.x1 < Math.max(3, h * 0.45) && w.x0 >= cur.x1 - 1) { cur.t += ` ${w.t}`; cur.x1 = w.x1; cur.y0 = Math.min(cur.y0, w.y0); cur.y1 = Math.max(cur.y1, w.y1); cur.w.push(r(w.x0)); continue; }
        if (cur) cells.push(cur);
        cur = { p, ...w, w: [r(w.x0)] };
      }
      if (cur) cells.push(cur);
    }
  }
  return cells;
}

/** True when a PDF's text came out as nonsense (a font with no character map): mostly not plain letters. */
export function garbled(cells) {
  const text = cells.map(c => c.t).join(' ');
  if (!text.length) return true;
  const odd = text.replace(/[\x20-\x7e‘-”–—• ]/g, '').length;
  return odd / text.length > 0.05;
}

/** PDF → cells by reading the rendered pages (OCR, Tesseract), for PDFs whose text can't be read directly. */
export function ocrCells(file) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-ocr-'));
  try {
    execFileSync('pdftoppm', ['-r', '300', '-gray', '-png', file, path.join(dir, 'p')]);
    const pages = fs.readdirSync(dir).filter(f => f.endsWith('.png')).sort();
    const cells = [];
    pages.forEach((png, i) => {
      const tsv = execFileSync('tesseract', [path.join(dir, png), '-', '--psm', '11', 'tsv'], { maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8');
      const k = 72 / 300; // pixels at 300 dpi → points
      // Tesseract's own lines (block, paragraph, line), left to right; a wide gap starts a new cell.
      const lines = new Map();
      for (const f of tsv.split('\n').slice(1).map(l => l.split('\t'))) {
        if (f.length < 12 || f[0] !== '5' || !f[11].trim() || +f[10] < 30) continue;
        const key = `${f[2]}.${f[3]}.${f[4]}`;
        if (!lines.has(key)) lines.set(key, []);
        lines.get(key).push({ x0: +f[6] * k, y0: +f[7] * k, x1: (+f[6] + +f[8]) * k, y1: (+f[7] + +f[9]) * k, t: f[11].trim() });
      }
      for (const words of lines.values()) {
        words.sort((a, b) => a.x0 - b.x0);
        let cur = null;
        for (const w of words) {
          const h = w.y1 - w.y0;
          if (cur && w.x0 - cur.x1 < Math.max(4.5, h * 0.6)) { cur.t += ` ${w.t}`; cur.x1 = w.x1; cur.y0 = Math.min(cur.y0, w.y0); cur.y1 = Math.max(cur.y1, w.y1); cur.w.push(Math.round(w.x0 * 10) / 10); continue; }
          if (cur) cells.push(cur);
          cur = { p: i + 1, ...w, w: [Math.round(w.x0 * 10) / 10] };
        }
        if (cur) cells.push(cur);
      }
    });
    return cells;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/** A Google Sheet tab's HTML → cells, one per spreadsheet cell, honoring merged cells. */
export function sheetCells(html) {
  const body = html.slice(html.indexOf('<tbody'));
  const taken = new Set();
  const cells = [];
  let y = 0;
  for (const tr of body.split(/<tr[\s>]/).slice(1)) {
    let x = 0;
    const row = tr.split(/<\/tr>/)[0];
    // The first cell of each row is the row number (a <th>).
    for (const m of row.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g)) {
      while (taken.has(`${x},${y}`)) x++;
      const cs = +(m[1].match(/colspan="(\d+)"/)?.[1] || 1), rs = +(m[1].match(/rowspan="(\d+)"/)?.[1] || 1);
      for (let i = 0; i < cs; i++) for (let j = 0; j < rs; j++) taken.add(`${x + i},${y + j}`);
      const t = decode(m[2].replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
      if (t) cells.push({ p: 1, x0: x, x1: x + cs - 1, y0: y, y1: y + rs - 1, t });
      x += cs;
    }
    y++;
  }
  return cells;
}

// ------------------------------------------------------------------ downloading
async function get(url, { binary = false } = {}) {
  let res;
  try {
    res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
  } catch (err) {
    // Some networks only resolve hosts through their proxy, which curl uses and Node's fetch doesn't.
    if (err.cause?.code !== 'ENOTFOUND') throw err;
    const buf = execFileSync('curl', ['-sSfL', '--max-time', '90', '-A', UA, url], { maxBuffer: 64 << 20 });
    return binary ? buf : buf.toString('utf8');
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return binary ? Buffer.from(await res.arrayBuffer()) : res.text();
}

const driveId = u => u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/)?.[1];
const sheetId = u => u.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/)?.[1];
const docId = u => u.match(/docs\.google\.com\/document\/d\/([\w-]+)/)?.[1];

/** Download one plan link → { kind, docs: [{ name, cells, unit }] } (a sheet gives one doc per plan tab). */
async function readLink(url) {
  const sid = sheetId(url);
  if (sid) {
    // The export link redirects to a per-file host; the HTML view is served from docs.google.com itself.
    const view = await get(`https://docs.google.com/spreadsheets/d/${sid}/htmlview`);
    const names = [...view.matchAll(/\{name: "((?:[^"\\]|\\.)*)"/g)].map(m => m[1].replace(/\\x([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\\//g, '/'));
    const gids = [...view.matchAll(/htmlview\\\/sheet\?headers\\x3dtrue&gid=(\d+)/g)].map(m => m[1]);
    const docs = [];
    for (let i = 0; i < gids.length; i++) {
      const name = names[i] || `Sheet ${i + 1}`;
      if (!isPlanTab(name)) continue;
      const html = await get(`https://docs.google.com/spreadsheets/d/${sid}/htmlview/sheet?headers=false&gid=${gids[i]}`);
      docs.push({ name, unit: 'sheet', cells: sheetCells(html) });
    }
    return { kind: 'sheet', docs };
  }
  let fileUrl = url;
  const did = driveId(url);
  if (did) fileUrl = `https://drive.usercontent.google.com/download?id=${did}&export=download&confirm=t`;
  const gdoc = docId(url);
  if (gdoc) fileUrl = `https://docs.google.com/document/d/${gdoc}/export?format=pdf`;
  // A Box shared link: its page names the file; the download link is built from the share name and file id.
  const box = url.match(/^https:\/\/umd\.box\.com\/s\/(\w+)/)?.[1];
  if (box) {
    const page = await get(`https://umd.app.box.com/s/${box}`);
    const fid = page.match(/"typedID":"(f_\d+)"/)?.[1];
    if (!fid) throw new Error('Box page has no file');
    fileUrl = `https://umd.app.box.com/index.php?rm=box_download_shared_file&shared_name=${box}&file_id=${fid}`;
  }
  const buf = await get(fileUrl, { binary: true });
  if (buf.subarray(0, 5).toString() !== '%PDF-') throw new Error('not a PDF');
  const tmp = path.join(os.tmpdir(), `plan-${process.pid}-${Math.random().toString(36).slice(2)}.pdf`);
  fs.writeFileSync(tmp, buf);
  try {
    const cells = pdfCells(tmp);
    if (garbled(cells)) return { kind: 'pdf', ocr: true, docs: [{ name: null, unit: 'pdf', ocr: true, cells: ocrCells(tmp) }] };
    return { kind: 'pdf', docs: [{ name: null, unit: 'pdf', cells }] };
  } finally { fs.rmSync(tmp, { force: true }); }
}

/** Sheet tabs that hold a four-year plan (not the checklist, advising notes or a 2-year transfer plan). */
export function isPlanTab(name) {
  return /(four|4)[\s-]*y(ea)?r|graduation plan|4yr/i.test(name) && !/two[\s-]*year|2[\s-]*year|transfer|cc\s*-*>|template/i.test(name);
}

// ------------------------------------------------------------------ building
// Plans checked by hand against the original, where a check fails because of the original itself. Each entry says
// which problems are the original's, so anything else (a new version of the file, a misread) still keeps it out.
export const REVIEWED = {
  // Year 2 Fall's classes add to 16 and Year 4 Fall's to 14; the plan prints 15 for both. Copied as printed.
  'information-science#0': { ok: [/^Year 2 Fall: classes add to 16, plan says 15$/, /^Year 4 Fall: classes add to 14, plan says 15$/] },
  // Year 4 Fall's classes add to 14; the plan prints 15.
  'technology-and-information-design#0': { ok: [/^Year 4 Fall: classes add to 14, plan says 15$/] },
  // The last semester is student teaching: two classes, 12 credits.
  'music-education#0': { ok: [/^Year 4 Spring has 2 lines$/] },
  'music-education#1': { ok: [/^Year 4 Spring has 2 lines$/] },
  'art-education#0': { ok: [/^Year 4 Spring has 2 lines$/] },
  // The last semester is the HLTH491 internship alone, 12 credits.
  'public-health-practice#0': { ok: [/^Year 4 Spring has 1 lines$/] },
  // Years 1 and 2 are blank in the original: students finish general education first. Its footnote, word for word.
  'cyber-physical-systems-engineering#0': {
    ok: [/^missing Year 1 Fall, Year 1 Spring, Year 2 Fall, Year 2 Spring$/],
    note: 'The department’s plan leaves Years 1 and 2 blank. Its note: “Students are expected to satisfy all general education requirements including fundamental studies, distributive studies, big question, and diversity courses, before entry into the CPSE major.”',
  },
};

/**
 * A plan with two tracks lists some semesters twice, each starting with "Track 1 …" / "Track 2 …". Split it into
 * one plan per track (the semesters both tracks share go in each). Null when the plan has no tracks.
 */
export function splitTracks(terms) {
  const byLabel = new Map();
  for (const t of terms) (byLabel.get(t.label) || byLabel.set(t.label, []).get(t.label)).push(t);
  const twice = [...byLabel.values()].filter(ts => ts.length > 1);
  if (!twice.length) return null;
  const trackOf = t => t.items[0]?.text.match(/^track\s*(\d|i{1,3})\b/i)?.[1];
  if (!twice.every(ts => ts.every(trackOf))) return null;
  const roman = { i: '1', ii: '2', iii: '3' };
  const num = t => roman[trackOf(t).toLowerCase()] || trackOf(t);
  const names = [...new Set(twice.flatMap(ts => ts.map(num)))].sort();
  if (!twice.every(ts => ts.length === names.length && new Set(ts.map(num)).size === names.length)) return null;
  return names.map(n => ({ track: n, terms: terms.filter(t => byLabel.get(t.label).length === 1 || num(t) === n) }));
}

/**
 * A PDF with one whole plan per page ("Early BMGT301 Option", "Late BMGT301 Option", "Transfer Students") reads as
 * every semester several times, and one with a blank worksheet after the plan reads the worksheet as more semesters.
 * Read each page on its own: pages with no credits at all (a blank worksheet, a checklist) are left out; when every
 * other page is a whole plan, those are the plans, named by the part of the page's title after a dash (else "Page N").
 * Null otherwise.
 */
export function splitPages(doc) {
  if (doc.unit !== 'pdf') return null;
  const pages = [...new Set(doc.cells.map(c => c.p))].sort((a, b) => a - b);
  if (pages.length < 2) return null;
  const out = [];
  let blank = 0;
  for (const p of pages) {
    const cells = doc.cells.filter(c => c.p === p);
    const r = parsePlan(cells, UNIT.pdf);
    if (!r.terms.some(t => t.items.some(i => i.credits != null))) { blank++; continue; }
    if (r.problems.length) return null;
    const title = [...cells].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)[0]?.t || '';
    const name = title.match(/\s[–—-]\s+(.{3,60})$/)?.[1].trim() || `Page ${p}`;
    out.push({ name, terms: r.terms });
  }
  if (!out.length || (out.length === 1 && !blank) || new Set(out.map(o => o.name)).size !== out.length) return null;
  return out.length === 1 ? [{ name: null, terms: out[0].terms }] : out;
}

// ------------------------------------------------------------------ building
function build(snapshot) {
  const plans = {};
  const report = { copied: 0, skipped: [] };
  for (const [major, links] of Object.entries(FOUR_YEAR_PLANS)) {
    links.forEach((link, i) => {
      if (link.kind !== 'file') return;
      const snap = snapshot.files[link.url];
      if (!snap || snap.error) { report.skipped.push(`${major} #${i}: ${snap?.error || 'not downloaded'}`); return; }
      for (const doc of snap.docs) {
        const r = parsePlan(doc.cells, UNIT[doc.unit]);
        const reviewed = REVIEWED[`${major}#${i}`] || { ok: [] };
        const tracks = splitTracks(r.terms);
        const pages = !tracks && r.problems.length ? splitPages(doc) : null;
        r.problems = r.problems.filter(pr => !reviewed.ok.some(re => re.test(pr)) && !((tracks || pages) && / appears twice$/.test(pr)));
        if (pages) r.problems = [];
        if (r.problems.length) { report.skipped.push(`${major} #${i}${doc.name ? ` (${doc.name})` : ''}: ${r.problems.join('; ')}`); continue; }
        const base = snap.docs.length > 1 ? `${link.label} · ${doc.name}` : link.label;
        const versions = tracks ? tracks.map(v => ({ ...v, label: `${base} · Track ${v.track}` }))
          : pages ? pages.map(v => ({ ...v, label: v.name ? `${base} · ${v.name}` : base }))
            : [{ terms: r.terms, label: base }];
        for (const v of versions) {
          (plans[major] ??= []).push({
            label: v.label,
            url: link.url,
            ...(reviewed.note ? { note: reviewed.note } : {}),
            terms: v.terms.map(t => ({ label: t.label, items: t.items.map(it => (it.credits != null ? [it.text, it.credits] : [it.text])), ...(t.total != null ? { total: t.total } : {}) })),
          });
        }
        report.copied++;
      }
    });
  }
  const text = `// GENERATED by scripts/data/plan-files.js from each major's official 4-year plan file on ${snapshot.fetchedAt.slice(0, 10)}.
// Do not edit by hand: run \`npm run data:plan-files\`. Text is copied as the plan writes it; the files are the authority.
//
// Major id → [{ label, url, note?, terms: [{ label, items: [[text, credits?]], total? }] }], in the order the college lists them.
export const PLAN_FILES_READ = ${JSON.stringify(snapshot.fetchedAt)};
export const PLAN_FILES = {
${Object.entries(plans).map(([m, ps]) => `  ${JSON.stringify(m)}: ${JSON.stringify(ps)},`).join('\n')}
};
`;
  fs.writeFileSync(OUT, text);
  return report;
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
  let snapshot = fs.existsSync(SNAPSHOT) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(SNAPSHOT)).toString('utf8')) : { fetchedAt: null, files: {} };
  if (!args.includes('--build-only')) {
    const links = Object.entries(FOUR_YEAR_PLANS).filter(([m]) => !only || only.has(m)).flatMap(([, ls]) => ls.filter(l => l.kind === 'file').map(l => l.url));
    const todo = [...new Set(links)];
    console.log(`Reading ${todo.length} plan files…`);
    let n = 0;
    for (const url of todo) {
      try {
        snapshot.files[url] = await readLink(url);
      } catch (err) {
        snapshot.files[url] = { error: err.message };
      }
      if (++n % 20 === 0) console.log(`  ${n}/${todo.length}`);
    }
    snapshot.fetchedAt = new Date().toISOString();
    fs.mkdirSync(path.dirname(SNAPSHOT), { recursive: true });
    // Positions to a tenth of a point are plenty, and keep the snapshot small.
    const round = (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 10) / 10 : v);
    fs.writeFileSync(SNAPSHOT, zlib.gzipSync(JSON.stringify(snapshot, round), { level: 9 }));
  }
  const report = build(snapshot);
  console.log(`Copied ${report.copied} plans. Left as links (${report.skipped.length}):`);
  for (const s of report.skipped) console.log(`  ${s}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
