// Resume upload → parse → score → keyword gaps → matched jobs → UMD recommendations.
// The resume text is processed in the browser. It is only sent to the server if the student
// explicitly asks for the optional AI review.
import { parseResume, scoreResume } from '/shared/resume.js';
import { recommend } from '/shared/recommend.js';
import { findMajor } from '/shared/umd.js';
import { ROLE_FAMILIES } from '/shared/roles.js';
import { state, save, api, esc, icon, ring, toast, profileParams, meta, fmtDate, fmtTime } from './core.js';
import { jobCard } from './jobs.js';
import { loadEvents, openReminder } from './events.js';
import { openOnboarding } from './profile.js';

let lastText = null; // kept in memory only for this page session

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Could not load the document reader.'));
    document.head.append(s);
  });
}

async function pdfToText(buf) {
  const pdfjs = await import('/vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
  const doc = await pdfjs.getDocument({ data: buf, isEvalSupported: false }).promise;
  const out = [];
  for (let i = 1; i <= Math.min(doc.numPages, 4); i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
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

async function fileToText(file) {
  if (file.size > 8 * 1024 * 1024) throw new Error('That file is over 8 MB. Try exporting a smaller PDF.');
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || file.type === 'text/plain') return file.text();
  const buf = await file.arrayBuffer();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return pdfToText(buf);
  if (name.endsWith('.docx')) { await loadScript('/vendor/mammoth.browser.min.js'); return (await window.mammoth.extractRawText({ arrayBuffer: buf })).value; }
  if (name.endsWith('.doc')) throw new Error('Old .doc files aren’t supported — save as .docx or PDF.');
  throw new Error('Upload a PDF, Word (.docx), or text file.');
}

async function analyze(text, fileName) {
  if (!text || text.trim().length < 200) throw new Error('We couldn’t read much text from that file. If it’s a scanned image, export a text-based PDF or paste the text instead.');
  const demand = await api(`/skills/demand?${profileParams()}`);
  const parsed = parseResume(text);
  const p = state.profile || {};
  const fams = p.families?.length ? p.families : findMajor(p.majorId)?.roleFamilies || [];
  const report = scoreResume(parsed, { targetSkills: demand.skills, profile: { ...p, families: fams } });
  lastText = text;
  state.resume = {
    fileName, at: new Date().toISOString(), score: report.overall, grade: report.grade,
    skills: parsed.skills.map(s => s.name), missing: report.keywords.missing.map(m => m.name), basedOn: demand.basedOn,
    report, contact: { name: parsed.name }, education: { graduation: parsed.education.graduation, gpa: parsed.education.gpa, umd: parsed.education.umd },
  };
  save();
}

export async function renderResume(view) {
  if (!state.resume) return renderUpload(view);
  return renderReport(view);
}

function renderUpload(view, error) {
  view.innerHTML = `
    <h1>Resume check</h1>
    <p class="muted">Get a score out of 100, specific fixes with rewritten bullets, the skills employers want that you’re missing, jobs that fit your resume, and UMD clubs and events to close the gaps.</p>
    ${!state.profile ? `<div class="callout info" style="margin-bottom:14px">${icon('info', 'sm')} <a href="#" data-act="onboard">Add your major and target roles</a> first for a more accurate keyword comparison.</div>` : ''}
    ${error ? `<div class="callout bad" style="margin-bottom:14px">${esc(error)}</div>` : ''}
    <label class="drop" id="drop" tabindex="0">
      <input type="file" id="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" hidden>
      ${icon('upload')}<h3 style="justify-content:center;display:flex">Drop your resume here or click to upload</h3>
      <p class="small muted" style="margin:0">PDF, Word (.docx), or .txt · up to 8 MB</p>
    </label>
    <p class="small muted" style="margin-top:10px">${icon('shield', 'sm')} Your resume is read and scored <b>in your browser</b>. Only the list of skills found is used to rank jobs; the text isn’t uploaded unless you ask for the optional AI review.</p>
    <details style="margin-top:14px"><summary>Paste text instead</summary>
      <textarea class="input" id="paste" rows="10" style="margin-top:8px" placeholder="Paste your resume text"></textarea>
      <button class="btn primary" style="margin-top:8px" data-act="paste">Analyze pasted text</button></details>`;
  const input = view.querySelector('#file');
  const drop = view.querySelector('#drop');
  const go = async (getText, name) => {
    drop.innerHTML = `<div class="skeleton" style="height:60px"></div><p class="small muted">Reading and scoring your resume…</p>`;
    try { await analyze(await getText(), name); renderReport(view); }
    catch (e) { renderUpload(view, e.message); }
  };
  input.addEventListener('change', () => input.files[0] && go(() => fileToText(input.files[0]), input.files[0].name));
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) go(() => fileToText(f), f.name); });
  view.querySelector('[data-act="paste"]').addEventListener('click', () => go(async () => view.querySelector('#paste').value, 'Pasted text'));
  view.querySelector('[data-act="onboard"]')?.addEventListener('click', e => { e.preventDefault(); openOnboarding(); });
}

function barClass(pct) { return pct >= 0.8 ? 'ok' : pct >= 0.55 ? 'warn' : 'bad'; }

async function renderReport(view) {
  const r = state.resume;
  const rep = r.report;
  const p = state.profile || {};
  view.innerHTML = `
    <div class="spread"><div><h1>Resume check</h1><p class="muted small" style="margin:0">${esc(r.fileName || 'Resume')} · analyzed ${fmtDate(r.at, { month: 'short', day: 'numeric' })} ${fmtTime(r.at)}</p></div>
      <div class="row"><button class="btn" data-act="new">${icon('upload')} Upload a new version</button><button class="btn ghost" data-act="forget">Delete my resume data</button></div></div>
    <div class="grid-detail" style="margin-top:14px">
      <div class="stack">
        <div class="card"><div class="row" style="gap:22px;align-items:center">
          ${ring(rep.overall, { big: true, label: 'out of 100' })}
          <div style="flex:1;min-width:220px"><h2 style="margin-bottom:4px">${rep.overall >= 85 ? 'Strong resume' : rep.overall >= 70 ? 'Solid — a few fixes will help' : 'Needs work before you apply'} <span class="badge ${rep.overall >= 80 ? 'verified' : rep.overall >= 65 ? 'likely' : 'flagged'}">Grade ${esc(rep.grade)}</span></h2>
            <p class="small muted">${rep.stats.bullets} bullets · ${rep.stats.quantifiedPct}% with numbers · ${rep.stats.actionVerbPct}% start with action verbs · ~${rep.stats.pages} page${rep.stats.pages > 1.05 ? 's' : ''}</p>
            ${rep.priorities.length ? `<h4 style="margin-top:10px">Fix these first</h4><ol class="list small">${rep.priorities.slice(0, 5).map(x => `<li>${esc(x.text)}</li>`).join('')}</ol>` : '<p class="small">No critical problems found — polish the suggestions below.</p>'}
          </div></div></div>
        <div class="card"><h3>${icon('list')} Score breakdown</h3>
          ${rep.categories.map(c => `<details><summary class="cat-row" style="cursor:pointer;list-style:none"><span>${esc(c.label)}</span><span class="bar ${barClass(c.score / c.max)}"><i style="width:${Math.round(100 * c.score / c.max)}%"></i></span><b>${c.score}/${c.max}</b></summary>
            <div style="padding:2px 0 10px">${c.findings.map(f => `<div class="finding"><span class="pill ${f.severity || 'improve'}">${f.severity === 'good' ? 'Good' : f.severity === 'fix' ? 'Fix' : 'Improve'}</span><span>${esc(f.text)}</span></div>`).join('') || '<p class="small muted">Looks good.</p>'}</div></details>`).join('')}
        </div>
        ${rep.rewrites.length ? `<div class="card"><h3>${icon('spark')} Bullet rewrites</h3><p class="small muted">Replace the [brackets] with your real numbers. Never invent results.</p>
          ${rep.rewrites.map(w => `<div class="rewrite"><div class="before">${esc(w.original)}</div><div class="after">→ ${esc(w.suggestion)}</div><div class="tiny muted" style="margin-top:4px">${esc(w.issues.join(' '))}</div></div>`).join('')}</div>` : ''}
        <div class="card"><h3>${icon('search')} Keywords employers want</h3>
          <p class="small muted">Compared with the ${r.basedOn || 'matching'} entry-level postings that fit ${p.majorId ? esc(findMajor(p.majorId)?.name || 'your profile') : 'your profile'}${p.cities?.length ? ' in your cities' : ''}.</p>
          <h4 class="small">On your resume</h4><div class="chips">${rep.keywords.present.map(s => `<span class="skill have">${icon('check', 'sm')}${esc(s)}</span>`).join('') || '<span class="small muted">None of the top skills yet.</span>'}</div>
          <h4 class="small" style="margin-top:12px">Missing — add if you have them, or build them</h4><div class="chips">${rep.keywords.missing.map(s => `<span class="skill miss">${esc(s.name)}</span>`).join('') || '<span class="small muted">You cover the most-requested skills.</span>'}</div>
          <h4 class="small" style="margin-top:12px">All skills we found (${r.skills.length})</h4><p class="small">${esc(r.skills.join(' · ') || 'None detected')}</p>
        </div>
        <div><div class="spread"><h2 class="section-title">${icon('briefcase')} Jobs that fit your resume</h2><a href="#/jobs">See all →</a></div><div class="job-list" id="resumeJobs"><div class="skeleton"></div></div></div>
      </div>
      <aside class="stack sticky">
        ${meta.value?.ai ? `<div class="card"><h3>${icon('spark')} AI coach (optional)</h3><p class="small muted">Get personalized feedback and a tailored summary. This sends your resume text to this server and Anthropic’s Claude API for this one review.</p><button class="btn primary block" data-act="ai">Get AI feedback</button><div id="aiOut" style="margin-top:10px"></div></div>` : ''}
        <div class="card"><h3>${icon('cap')} Build it at UMD</h3><div id="recs"><div class="skeleton" style="height:120px"></div></div></div>
        <div class="card"><h3>${icon('calendar')} Events that help</h3><div id="recEvents"><div class="skeleton" style="height:80px"></div></div></div>
      </aside>
    </div>`;

  view.querySelector('[data-act="new"]').addEventListener('click', () => renderUpload(view));
  view.querySelector('[data-act="forget"]').addEventListener('click', () => { state.resume = null; lastText = null; save(); toast('Resume data deleted from this device.'); renderUpload(view); });
  view.querySelector('[data-act="ai"]')?.addEventListener('click', async e => {
    const out = view.querySelector('#aiOut');
    if (!lastText) { out.innerHTML = '<p class="small">For privacy we don’t keep your resume text. Upload it again, then tap “Get AI feedback”.</p>'; return; }
    e.target.disabled = true; out.innerHTML = '<div class="skeleton" style="height:80px"></div><p class="tiny muted">This can take up to a minute.</p>';
    try {
      const ai = await api('/resume/ai-review', { method: 'POST', body: { text: lastText, majorId: p.majorId, targetRoles: (p.families || []).map(f => ROLE_FAMILIES[f]?.label).filter(Boolean), topSkills: rep.keywords.missing.map(m => m.name).concat(rep.keywords.present) } });
      out.innerHTML = `<p><b>${esc(ai.headline)}</b></p><h4 class="small">Strengths</h4><ul class="list small">${ai.strengths.map(s => `<li>${esc(s)}</li>`).join('')}</ul><h4 class="small">Improvements</h4>${ai.improvements.map(i => `<div class="rewrite"><b class="small">${esc(i.issue)}</b><div class="small">${esc(i.fix)}</div>${i.example ? `<div class="after small">→ ${esc(i.example)}</div>` : ''}</div>`).join('')}<h4 class="small">Suggested summary</h4><p class="small">${esc(ai.tailoredSummary)}</p>`;
    } catch (err) { out.innerHTML = `<div class="callout bad small">${esc(err.message)}</div>`; e.target.disabled = false; }
  });

  // Matched jobs
  api(`/jobs?${profileParams({ pageSize: 6, sort: 'match' })}`).then(d => {
    view.querySelector('#resumeJobs').innerHTML = d.items.length ? d.items.map(jobCard).join('') : '<p class="muted">No jobs loaded yet.</p>';
  }).catch(e => { view.querySelector('#resumeJobs').innerHTML = `<div class="callout bad">${esc(e.message)}</div>`; });

  // Recommendations (clubs, offices, skill builders, events)
  let events = [];
  try { events = (await loadEvents()).items; } catch { /* events optional */ }
  const rec = recommend({ profile: p, missingSkills: r.missing, resumeReport: rep, events });
  view.querySelector('#recs').innerHTML = `
    ${rec.orgs.slice(0, 5).map(o => `<div class="source-row"><div style="flex:1;min-width:0"><a href="${esc(o.url)}" target="_blank" rel="noopener"><b>${esc(o.name)}</b></a><div class="tiny muted">${esc(o.why.join(' · ') || o.blurb)}</div></div></div>`).join('')}
    <h4 class="small" style="margin-top:12px">Campus offices</h4>
    ${rec.resources.slice(0, 4).map(x => `<div class="source-row"><div style="flex:1;min-width:0"><a href="${esc(x.url)}" target="_blank" rel="noopener"><b>${esc(x.name)}</b></a><div class="tiny muted">${esc(x.blurb)}</div></div></div>`).join('')}
    ${rec.builders.length ? `<h4 class="small" style="margin-top:12px">Ways to build missing skills</h4>${rec.builders.map(b => `<p class="small"><b>${esc(b.skills.join(', '))}</b> — ${esc(b.ideas[0])}</p>`).join('')}` : ''}
    <a class="small" href="#/resources">All clubs & resources →</a>`;
  const evBox = view.querySelector('#recEvents');
  evBox.innerHTML = rec.events.length ? rec.events.slice(0, 5).map(x => `<div class="source-row"><div class="date-block" style="padding:4px 8px"><div class="m">${fmtDate(x.event.startsAt, { month: 'short' })}</div><div class="d" style="font-size:1.1rem">${fmtDate(x.event.startsAt, { day: 'numeric' })}</div></div><div style="flex:1;min-width:0"><b class="small">${esc(x.event.name)}</b><div class="tiny muted">${esc(x.why.slice(0, 2).join(' · '))}</div></div><button class="btn sm" data-ev="${esc(x.event.id)}" aria-label="Remind me">${icon('bell', 'sm')}</button></div>`).join('') : '<p class="small muted">No matching upcoming events right now.</p>';
  evBox.addEventListener('click', e => {
    const b = e.target.closest('[data-ev]'); if (!b) return;
    const ev = events.find(x => x.id === b.dataset.ev);
    openReminder({ kind: 'event', id: ev.id, title: ev.name, when: ev.startsAt, icsUrl: `/api/events/${encodeURIComponent(ev.id)}/ics`, googleUrl: ev.googleCalendarUrl, location: ev.location });
  });
}
