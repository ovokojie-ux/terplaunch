// Plan it → Resume check (/plan/resume). One main thing: your resume's score and what to fix.
// Jobs that fit it, ways to build missing skills at UMD, and the optional AI coach sit in side panels.
// The resume is read and scored in this browser; its text is only sent anywhere if you ask for the AI coach.
import { parseResume, scoreResume } from '/shared/resume.js';
import { recommend } from '/shared/recommend.js';
import { findMajor } from '/shared/umd.js';
import { targetSkills } from '/shared/readiness.js';
import { dreamJob } from '../state/dreamJob.js';
import { ROLE_FAMILIES } from '/shared/roles.js';
import { store, saveStore, api, jobProfile, profileParams, loadEvents, getMeta } from '../state/launch.js';
import { esc, fmtDate, fmtTime, jobCard, bindSave, skillStickers, openReminder, eventReminder, STAR } from '../ui/launch.js';
import { sheet } from '../ui/sheet.js';
import { popButton, bindPop } from '../ui/popmenu.js';
import { toast } from '../ui/toast.js';

let lastText = null; // this visit only, for the AI coach; never stored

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

async function fileToText(file) {
  if (file.size > 8 * 1024 * 1024) throw new Error('That file is over 8 MB. Try exporting a smaller PDF.');
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || file.type === 'text/plain') return file.text();
  const buf = await file.arrayBuffer();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return pdfToText(buf);
  if (name.endsWith('.docx')) { await loadScript('/vendor/mammoth.browser.min.js'); return (await window.mammoth.extractRawText({ arrayBuffer: buf })).value; }
  if (name.endsWith('.doc')) throw new Error('Old .doc files don’t work. Save it as .docx or PDF.');
  throw new Error('Upload a PDF, a Word file (.docx), or a text file.');
}

async function analyze(text, fileName) {
  if (!text || text.trim().length < 200) throw new Error('We couldn’t read much text from that file. If it’s a scanned picture, export a text PDF or paste the text instead.');
  const d = dreamJob();
  // Compare with your dream job's skills when you've picked one (How ready am I?), else with jobs that fit your profile.
  const [demand, career] = await Promise.all([
    api(`/skills/demand?${profileParams()}`),
    d ? api(`/careers/${encodeURIComponent(d.code)}/skills`).catch(() => null) : null,
  ]);
  const dreamTargets = career ? targetSkills({ demand: career, listing: d.listing }).map(t => ({ name: t.name, count: Math.round(t.weight * 10), category: t.category })) : [];
  const parsed = parseResume(text);
  const p = jobProfile() || {};
  const fams = p.families?.length ? p.families : findMajor(p.majorId)?.roleFamilies || [];
  const report = scoreResume(parsed, {
    targetSkills: dreamTargets.length ? dreamTargets : demand.skills,
    targetLabel: dreamTargets.length ? `${d.title} jobs` : '',
    profile: { ...p, families: fams },
  });
  lastText = text;
  store.resume = {
    fileName, at: new Date().toISOString(), score: report.overall, grade: report.grade,
    skills: parsed.skills.map(s => s.name), missing: report.keywords.missing.map(m => m.name), basedOn: demand.basedOn, target: dreamTargets.length ? d.title : null,
    report, contact: { name: parsed.name }, education: { graduation: parsed.education.graduation, gpa: parsed.education.gpa, umd: parsed.education.umd },
  };
  saveStore();
}

export function renderResume(main) {
  main.innerHTML = '<div class="lj-page rs-page"></div>';
  const root = main.querySelector('.rs-page');
  if (store.resume) drawReport(root); else drawUpload(root);
}

function drawUpload(root, error) {
  root.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">Resume check</h1><span class="label">Scored in your browser</span></div>
    <p class="page-lede">A score out of 100, the fixes that matter most, rewritten bullets, and the skills employers want that your resume doesn’t show yet.</p>
    ${jobProfile() ? '' : '<p class="lj-note">Add your major and the kinds of jobs you want on the <a href="/me" data-link>Me page</a> first, so we compare your resume with the right jobs.</p>'}
    ${error ? `<p class="form-error">${esc(error)}</p>` : ''}
    <label class="card rs-drop" tabindex="0" style="--r:-.3deg">
      <input type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" hidden data-file>
      <span class="tape"></span>
      <span class="t-head3">Drop your resume here, or click to pick it</span>
      <span class="muted">PDF, Word (.docx), or text · up to 8 MB</span>
    </label>
    <p class="muted lj-fine">Your resume is read and scored in this browser. Only the list of skills we find is used to rank jobs. The text isn’t sent anywhere unless you ask for the optional AI coach.</p>
    <details class="lj-details"><summary>Paste the text instead</summary>
      <label class="field" style="margin-top:.6rem"><span class="sr-only">Resume text</span><textarea class="blank lj-paste" rows="10" placeholder="Paste your resume" data-paste></textarea></label>
      <button type="button" class="btn" data-go-paste>Score the pasted text</button></details>`;
  const input = root.querySelector('[data-file]');
  const drop = root.querySelector('.rs-drop');
  const go = async (getText, name) => {
    drop.innerHTML = '<span class="t-head3">Reading and scoring your resume…</span>';
    try { await analyze(await getText(), name); drawReport(root); }
    catch (e) { drawUpload(root, e.message); }
  };
  input.addEventListener('change', () => input.files[0] && go(() => fileToText(input.files[0]), input.files[0].name));
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) go(() => fileToText(f), f.name); });
  root.querySelector('[data-go-paste]').addEventListener('click', () => go(async () => root.querySelector('[data-paste]').value, 'Pasted text'));
}

const YEAR_WORD = { 0: 'high school student', 1: 'freshman', 2: 'sophomore', 3: 'junior', 4: 'senior', 5: 'graduate' };
const GRADE_PATH = 'M66 6 C 112 4, 130 30, 124 52 C 118 80, 70 90, 36 82 C 6 74, 2 44, 18 24 C 30 10, 60 4, 92 10';
const verdict = n => n >= 85 ? 'Strong resume' : n >= 70 ? 'Solid. A few fixes will help.' : 'Needs work before you apply';
const tagFor = s => s === 'good' ? '<span class="rs-tag good">Good</span>' : s === 'fix' ? '<span class="rs-tag fix">Fix</span>' : '<span class="rs-tag">Improve</span>';

async function drawReport(root) {
  const r = store.resume, rep = r.report;
  const p = jobProfile() || {};
  const meta = await getMeta();
  if (!root.isConnected) return;
  root.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">Resume check</h1><span class="label">${esc(r.fileName || 'Resume')} · ${fmtDate(r.at)} ${fmtTime(r.at)}</span></div>
    <div class="row lj-bar">
      <button type="button" class="btn line" data-new>Check a new version</button>
      <button type="button" class="btn line" data-jobs-open>Jobs that fit it</button>
      <button type="button" class="btn line" data-build-open>Build skills at UMD</button>
      ${popButton('more', 'More', { cls: 'btn line', align: 'right' })}
    </div>
    <section class="rs-score">
      <div class="card" style="--r:-.3deg"><div class="body">
        <div class="grade"><svg viewBox="0 0 132 92" aria-hidden="true"><path d="${GRADE_PATH}" stroke-width="3" fill="none" stroke-linecap="round"/></svg><b>${rep.overall}</b></div>
        <div>
          <span class="label">Out of 100 · grade ${esc(rep.grade)}</span>
          <h2 class="t-head2">${verdict(rep.overall)}</h2>
          <p class="muted">${rep.stats.bullets} bullets · ${rep.stats.quantifiedPct}% with numbers · ${rep.stats.actionVerbPct}% start with an action verb · about ${rep.stats.pages} page${rep.stats.pages > 1.05 ? 's' : ''}</p>
        </div>
      </div></div>
      <div class="sticky rs-first" style="--r:1.2deg">
        <span class="label">What we read</span>
        ${rep.roles ? `<ul class="t-sticky rs-roles">${rep.roles.slice(0, 6).map(x => `<li><b>${esc(x.title)}</b>${x.dates ? ` <span class="small">${esc(x.dates)}${x.current ? ' · still going' : ''}</span>` : ''}</li>`).join('') || '<li>No roles or projects found under clear headings.</li>'}</ul>
          <p class="small">${r.target ? `Compared with ${esc(r.target)} jobs (your dream job).` : 'Compared with jobs that fit your profile.'}${rep.year != null ? ` Read as a ${esc(YEAR_WORD[rep.year] || 'student')}.` : ''}</p>` : '<p class="t-sticky">This check is from an older version. Check it again (Check a new version) for advice tied to each role.</p>'}
      </div>
    </section>
    <section class="lj-block rs-actions"><h2 class="t-head2">What will get you more interviews</h2>
      ${(rep.actions || rep.priorities.map(x => ({ title: x.text }))).length ? `<ol class="rs-act-list">${(rep.actions || rep.priorities.map(x => ({ title: x.text }))).map(a => `<li><b>${esc(a.title)}</b>${a.why ? `<p>${esc(a.why)}</p>` : ''}${a.quotes?.length ? `<p class="small muted">From your resume: ${a.quotes.map(q => `“${esc(q)}”`).join(' · ')}</p>` : ''}</li>`).join('')}</ol>` : '<p>Nothing big. The bullet notes below are polish.</p>'}
    </section>
    <section class="lj-block"><h2 class="label">Score, part by part</h2><p class="muted small">Smaller things live here.</p>
      ${rep.categories.map(c => `<details class="rs-cat"><summary><span>${esc(c.label)}</span><span class="rs-bar"><i style="width:${Math.round(100 * c.score / c.max)}%"></i></span><b>${c.score}/${c.max}</b></summary>
        <ul class="rs-findings">${c.findings.map(f => `<li>${tagFor(f.severity)}<span>${esc(f.text)}</span></li>`).join('') || '<li class="muted">Looks good.</li>'}</ul></details>`).join('')}
    </section>
    ${rep.rewrites.length ? `<section class="lj-block"><h2 class="label">Bullet by bullet</h2><p class="muted">Answer the questions, then put your real answers where the [brackets] are. Never make up a number.</p>
      ${rep.rewrites.map(w => `<div class="rs-rewrite">${w.role ? `<p class="label rs-role">${esc(w.role)}${w.dates ? ` · ${esc(w.dates)}` : ''}</p>` : ''}<p class="rs-before">${esc(w.original)}</p><p class="rs-after">${esc(w.suggestion)}</p><p class="muted lj-fine">${esc(w.issues.join(' '))}</p>${w.questions?.length ? `<ul class="rs-ask">${w.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}</div>`).join('')}</section>` : ''}
    <section class="lj-block"><h2 class="label">Skills employers want</h2>
      <p class="muted">${r.target ? `Compared with what ${esc(r.target)} jobs ask for (your dream job, from real listings and O*NET).` : `Compared with ${r.basedOn ? `the ${esc(String(r.basedOn))}` : 'the'} entry-level jobs that fit ${p.majorId ? esc(findMajor(p.majorId)?.name || 'your profile') : 'your profile'}${p.cities?.length ? ' in your places' : ''}.`}</p>
      <h3 class="lj-sub">On your resume</h3>${rep.keywords.present.length ? `<div class="chips">${rep.keywords.present.map(s => `<span class="star">${STAR}${esc(s)}</span>`).join('')}</div>` : '<p class="muted">None of the top skills yet.</p>'}
      <h3 class="lj-sub">Missing: add them if you have them, or build them</h3>${rep.keywords.missing.length ? `<div class="chips">${rep.keywords.missing.map(s => `<span class="todo">${esc(s.name)}</span>`).join('')}</div>` : '<p class="muted">You cover the most-asked-for skills.</p>'}
      <h3 class="lj-sub">Every skill we found (${r.skills.length})</h3><p>${esc(r.skills.join(' · ') || 'None found')}</p>
    </section>`;

  const jobsSheet = sheet({ title: 'Jobs that fit your resume', kicker: 'Best fit first' });
  const buildSheet = sheet({ title: 'Build skills at UMD', kicker: 'Clubs, offices, and events' });
  const aiSheet = sheet({ title: 'AI coach', kicker: 'Optional' });

  root.querySelector('[data-new]').addEventListener('click', () => drawUpload(root));
  root.querySelector('[data-jobs-open]').addEventListener('click', async e => {
    jobsSheet.toggle(e.currentTarget);
    jobsSheet.body.innerHTML = '<p class="muted">Loading…</p>';
    try {
      const d = await api(`/jobs?${profileParams({ pageSize: 6, sort: 'match' })}`);
      jobsSheet.body.innerHTML = d.items.length ? `<div class="lj-list compact">${d.items.map(jobCard).join('')}</div><p style="margin-top:1rem"><a href="/launch/jobs" data-link>All jobs →</a></p>` : '<p class="muted">No jobs loaded yet.</p>';
      bindSaveOnce(jobsSheet.body, new Map(d.items.map(i => [i.job.id, i.job])));
    } catch (err) { jobsSheet.body.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; }
  });
  jobsSheet.el.addEventListener('click', e => { if (e.target.closest('a[data-link]')) jobsSheet.close({ focus: false }); });

  root.querySelector('[data-build-open]').addEventListener('click', async e => {
    buildSheet.toggle(e.currentTarget);
    buildSheet.body.innerHTML = '<p class="muted">Loading…</p>';
    let events = [];
    try { events = (await loadEvents()).items; } catch { /* events are optional */ }
    const rec = recommend({ profile: p, missingSkills: r.missing, resumeReport: rep, events });
    buildSheet.body.innerHTML = `
      <h3 class="label lj-h">Clubs and programs</h3>
      <ul class="lj-links">${rec.orgs.slice(0, 5).map(o => `<li><a href="${esc(o.url)}" target="_blank" rel="noopener"><b>${esc(o.name)} ↗</b></a><small>${esc(o.why.join(' · ') || o.blurb)}</small></li>`).join('')}</ul>
      <h3 class="label lj-h">Campus offices</h3>
      <ul class="lj-links">${rec.resources.slice(0, 4).map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener"><b>${esc(x.name)} ↗</b></a><small>${esc(x.blurb)}</small></li>`).join('')}</ul>
      ${rec.builders.length ? `<h3 class="label lj-h">Ways to build missing skills</h3>${rec.builders.map(b => `<p><b>${esc(b.skills.join(', '))}:</b> ${esc(b.ideas[0])}</p>`).join('')}` : ''}
      <h3 class="label lj-h">Events that help</h3>
      ${rec.events.length ? `<ul class="lj-links">${rec.events.slice(0, 5).map(x => `<li><b>${esc(x.event.name)}</b><small>${fmtDate(x.event.startsAt, { weekday: 'short', month: 'short', day: 'numeric' })} · ${esc(x.why.slice(0, 2).join(' · '))}</small><button type="button" class="btn small line" data-ev="${esc(x.event.id)}">Remind me</button></li>`).join('')}</ul>` : '<p class="muted">No matching events coming up right now.</p>'}
      <p style="margin-top:1rem"><a href="/plan/clubs" data-link>All clubs and offices →</a> · <a href="/plan/calendar" data-link>Campus calendar →</a></p>`;
    buildSheet.body.onclick = ev => {
      const b = ev.target.closest('[data-ev]');
      if (b) openReminder(eventReminder(events.find(x => x.id === b.dataset.ev)));
      if (ev.target.closest('a[data-link]')) buildSheet.close({ focus: false });
    };
  });

  const drawAi = () => {
    aiSheet.body.innerHTML = `<p>Personal feedback and a summary written for the jobs you want. This sends your resume text to this site’s server and to Anthropic’s Claude for this one review. Nothing is kept.</p>
      <button type="button" class="btn" data-ai>Get AI feedback</button><div data-ai-out style="margin-top:1rem"></div>`;
    aiSheet.body.querySelector('[data-ai]').addEventListener('click', async e => {
      const out = aiSheet.body.querySelector('[data-ai-out]');
      if (!lastText) { out.innerHTML = '<p>We don’t keep your resume’s text. Check your resume again (Check a new version), then come back here.</p>'; return; }
      e.target.disabled = true; out.innerHTML = '<p class="muted">Reading your resume. This can take up to a minute…</p>';
      try {
        const ai = await api('/resume/ai-review', { method: 'POST', body: { text: lastText, majorId: p.majorId, targetRoles: (p.families || []).map(f => ROLE_FAMILIES[f]?.label).filter(Boolean), topSkills: rep.keywords.missing.map(m => m.name).concat(rep.keywords.present) } });
        out.innerHTML = `<p><b>${esc(ai.headline)}</b></p><h3 class="label lj-h">Strengths</h3><ul class="lj-list-plain">${ai.strengths.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
          <h3 class="label lj-h">Improvements</h3>${ai.improvements.map(i => `<div class="rs-rewrite"><p><b>${esc(i.issue)}</b></p><p>${esc(i.fix)}</p>${i.example ? `<p class="rs-after">${esc(i.example)}</p>` : ''}</div>`).join('')}
          <h3 class="label lj-h">A summary you could use</h3><p>${esc(ai.tailoredSummary)}</p>`;
      } catch (err) { out.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; e.target.disabled = false; }
    });
  };
  bindPop(root, 'more', () => [
    ...(meta?.ai ? [{ label: 'AI coach', sub: 'Optional feedback from Claude. Sends your resume text for one review.', act: () => { drawAi(); aiSheet.open(root.querySelector('[data-pop=more]')); } }] : []),
    { label: 'Delete my resume results', sub: 'Removes the score and skills from this browser.', act: () => { store.resume = null; lastText = null; saveStore(); toast('Deleted from this browser'); drawUpload(root); } },
  ]);
}

const saveBound = new WeakSet();
function bindSaveOnce(el, map) {
  el._jobs = map;
  if (saveBound.has(el)) return;
  saveBound.add(el);
  bindSave(el, { get: id => el._jobs.get(id) });
}
