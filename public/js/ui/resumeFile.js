// Reading a resume file in the browser: PDF (pdf.js), Word .docx (mammoth) or text. Used by Resume check and the
// application kit. Nothing is uploaded.
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = Object.assign(document.createElement('script'), { src, onload: resolve, onerror: () => reject(new Error('Couldn’t load the document reader. Try again.')) });
    document.head.append(s);
  });
}

async function pdfToText(buf) {
  const pdfjs = await import('/vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
  const doc = await pdfjs.getDocument({ data: buf, isEvalSupported: false }).promise;
  const out = [];
  for (let i = 1; i <= Math.min(doc.numPages, 4); i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    const rows = new Map();
    for (const it of tc.items) {
      if (!('str' in it) || !it.str.trim()) continue;
      const y = Math.round(it.transform[5] / 3) * 3;
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push({ x: it.transform[4], s: it.str, w: it.width || 0 });
    }
    for (const y of [...rows.keys()].sort((a, b) => b - a)) {
      let line = '', end = null;
      for (const p of rows.get(y).sort((a, b) => a.x - b.x)) {
        if (end != null && p.x - end > 1.5 && !line.endsWith(' ') && !p.s.startsWith(' ')) line += p.x - end > 40 ? '  |  ' : ' ';
        line += p.s; end = p.x + p.w;
      }
      out.push(line.replace(/\s+\|\s+$/, '').trim());
    }
    out.push('');
  }
  return out.join('\n');
}

export async function fileToText(file) {
  if (file.size > 8 * 1024 * 1024) throw new Error('That file is over 8 MB. Try exporting a smaller PDF.');
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || file.type === 'text/plain') return file.text();
  const buf = await file.arrayBuffer();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return pdfToText(buf);
  if (name.endsWith('.docx')) { await loadScript('/vendor/mammoth.browser.min.js'); return (await window.mammoth.extractRawText({ arrayBuffer: buf })).value; }
  if (name.endsWith('.doc')) throw new Error('Old .doc files don’t work. Save it as .docx or PDF.');
  throw new Error('Upload a PDF, a Word file (.docx), or a text file.');
}

/** The resume read on this visit (Resume check or the application kit), so the other page can reuse it. Never stored. */
export const resumeThisVisit = { text: null, name: null };
