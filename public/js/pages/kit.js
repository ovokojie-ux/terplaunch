// Launch → Application kit (L2), free version: no AI. Pick a job and your resume; get changes to fit your resume
// to the job (each one shown, nothing applied until you tick it), the skills it asks for that your resume
// doesn't show, a cover letter draft from your resume's own lines, and likely interview questions.
// Everything runs in this browser; the resume isn't stored or sent anywhere.
import { escapeHtml as esc } from '/shared/text.js';
import { tailorResume, applySuggestions, coverLetter, interviewQuestions, listingSkills } from '/shared/applicationKit.js';
import { parseResume } from '/shared/resume.js';
import { findMajor } from '/shared/umd.js';
import { store, api, jobProfile } from '../state/launch.js';
import { fileToText, resumeThisVisit } from '../ui/resumeFile.js';
import { toast } from '../ui/toast.js';

const copy = async (text, what) => {
  try { await navigator.clipboard.writeText(text); toast(`${what} copied`); } catch { toast('Couldn’t copy. Select the text and copy it yourself.'); }
};
const download = (text, name) => {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
const fileSafe = s => String(s || '').replace(/[^\w -]+/g, '').trim().replace(/\s+/g, '-').slice(0, 50) || 'job';

export function renderKit(main) {
  const wanted = new URLSearchParams(location.search).get('job');
  let job = null, text = resumeThisVisit.text, fileName = resumeThisVisit.name, accepted = new Set(), timer, asked = 0;

  main.innerHTML = `<div class="kt-page" data-kt>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Application kit</h1><span class="label">Made in your browser</span></div>
    <p class="page-lede">Pick a job and your resume. You get changes that fit your resume to that job (you choose which to make), a cover letter draft built from your own resume, and the interview questions to expect.</p>
    <div class="kt-steps">
      <section class="card kt-step" style="--r:-.2deg"><div class="body" data-job-step></div></section>
      <section class="card kt-step" style="--r:.25deg"><div class="body" data-resume-step></div></section>
    </div>
    <div data-out aria-live="polite"></div>
  </div>`;
  const root = main.querySelector('[data-kt]');
  const $ = s => root.querySelector(s);

  // ---------- 1. the job
  function drawJobStep() {
    const box = $('[data-job-step]');
    if (job) {
      box.innerHTML = `<span class="label">1 · The job</span>
        <p class="kt-chosen"><b>${esc(job.title)}</b><br><span class="small">${esc(job.company)}${job.location ? ` · ${esc(job.location)}` : ''}</span></p>
        <p class="small"><a href="/launch/jobs/${encodeURIComponent(job.id)}" data-link>See the listing</a> · <button type="button" class="linkish small" data-change-job>Pick another job</button></p>`;
      return;
    }
    const tracked = Object.values(store.tracker).filter(t => t.stage !== 'closed').sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 6);
    box.innerHTML = `<span class="label">1 · The job</span>
      ${tracked.length ? `<p class="small">From your tracker:</p><div class="kt-picks">${tracked.map(t => `<button type="button" class="choice-chip" data-pick="${esc(t.id)}">${esc(t.title)} · ${esc(t.company)}</button>`).join('')}</div>` : ''}
      <label class="field"><span class="small">${tracked.length ? 'Or search' : 'Search'} our jobs board</span>
        <input class="blank" type="search" data-q maxlength="80" autocomplete="off" placeholder="Job title or company"></label>
      <div data-hits></div>`;
    const q = $('[data-q]');
    q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(searchJobs, 200); });
  }
  async function searchJobs() {
    const q = $('[data-q]')?.value.trim() || '', hits = $('[data-hits]');
    const n = ++asked;
    if (q.length < 2) { hits.innerHTML = ''; return; }
    try {
      const r = await api(`/jobs?q=${encodeURIComponent(q)}&pageSize=6&sort=newest`);
      if (n !== asked || !hits.isConnected) return;
      hits.innerHTML = r.items.length ? `<ul class="kt-hits">${r.items.map(({ job: j }) => `<li><button type="button" class="kt-hit" data-pick="${esc(j.id)}"><b>${esc(j.title)}</b> <span class="small muted">${esc(j.company)}${j.demo ? ' · sample' : ''}</span></button></li>`).join('')}</ul>`
        : `<p class="small muted">No jobs on our board match “${esc(q)}”.</p>`;
    } catch (e) { if (n === asked) hits.innerHTML = `<p class="form-error">${esc(e.message)}</p>`; }
  }
  async function pickJob(id) {
    try {
      const r = await api(`/jobs/${encodeURIComponent(id)}`);
      job = r.job; accepted = new Set();
      drawJobStep(); drawOut();
    } catch (e) {
      toast(/404|not found/i.test(e.message) ? 'That job isn’t on our board anymore.' : e.message);
    }
  }

  // ---------- 2. your resume
  function drawResumeStep(error) {
    const box = $('[data-resume-step]');
    if (text) {
      box.innerHTML = `<span class="label">2 · Your resume</span>
        <p class="kt-chosen"><b>${esc(fileName || 'Your resume')}</b><br><span class="small">Read in this browser. Not saved or sent anywhere.</span></p>
        <p class="small"><button type="button" class="linkish small" data-change-resume>Use another file</button></p>`;
      return;
    }
    box.innerHTML = `<span class="label">2 · Your resume</span>
      ${error ? `<p class="form-error">${esc(error)}</p>` : ''}
      <label class="kt-drop" tabindex="0"><input type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" hidden data-file>
        <b>Pick your resume</b> <span class="small muted">PDF, Word (.docx) or text</span></label>
      <details class="lj-details"><summary>Paste the text instead</summary>
        <label class="field"><span class="sr-only">Resume text</span><textarea class="blank lj-paste" rows="8" data-paste placeholder="Paste your resume"></textarea></label>
        <button type="button" class="btn small" data-use-paste>Use this text</button></details>
      <p class="small muted">Read in this browser. Not saved or sent anywhere.</p>`;
    const input = $('[data-file]');
    input.addEventListener('change', () => input.files[0] && useFile(input.files[0]));
    $('.kt-drop').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  }
  async function useFile(file) {
    try { setResume(await fileToText(file), file.name); } catch (e) { drawResumeStep(e.message); }
  }
  function setResume(t, name) {
    if (!t || t.trim().length < 200) { drawResumeStep('We couldn’t read much text. If it’s a scanned picture, export a text PDF or paste the text instead.'); return; }
    text = t; fileName = name; accepted = new Set();
    Object.assign(resumeThisVisit, { text, name });
    drawResumeStep(); drawOut();
  }

  // ---------- what you get
  function drawOut() {
    const out = $('[data-out]');
    if (!job || !text) { out.innerHTML = ''; return; }
    const t = tailorResume(text, job);
    const edited = applySuggestions(text, job, [...accepted]);
    const now = tailorResume(edited, job); // the letter and questions quote your resume as it will read
    const { required, preferred } = listingSkills(job);
    const p = jobProfile() || {};
    const parsed = parseResume(edited);
    const letter = coverLetter({ name: parsed.name, major: findMajor(p.majorId)?.name, gradYear: String(p.grad || parsed.education.graduation || '').match(/\d{4}/)?.[0], job, matched: now.matched });
    const iq = interviewQuestions({ job, matched: now.matched, gaps: now.gaps });
    const n = accepted.size;
    const qList = list => `<ol class="kt-qs">${list.map(x => `<li><b>${esc(x.q)}</b><span class="small">${esc(x.use)}</span></li>`).join('')}</ol>`;
    out.innerHTML = `
      <section class="lj-block"><h2 class="t-head2">Fit your resume to this job</h2>
        ${required.length + preferred.length ? '' : '<p class="muted">This listing doesn’t name specific skills we recognize, so there’s nothing to match. The cover letter and questions below still work.</p>'}
        ${t.suggestions.length ? `<p class="small">Tick the changes you want. Nothing changes until you do.</p>
          <ul class="kt-sugs">${t.suggestions.map(s => `<li class="kt-sug${accepted.has(s.id) ? ' on' : ''}">
            <label class="kt-tick"><input type="checkbox" data-accept="${esc(s.id)}"${accepted.has(s.id) ? ' checked' : ''}> <b>${esc(s.title)}</b></label>
            <p class="small">${esc(s.why)}</p>
            ${s.changes.map(c => `<div class="kt-diff"><p class="kt-before"><span class="label">Now</span> ${esc(c.before)}</p><p class="kt-after"><span class="label">${s.kind === 'bullets' ? 'First instead' : 'Change to'}</span> ${esc(c.after)}</p></div>`).join('')}
          </li>`).join('')}</ul>`
          : (required.length + preferred.length ? '<p>Your resume already uses this listing’s words and leads with what it asks for. No changes to suggest.</p>' : '')}
        ${now.gaps.required.length || now.gaps.preferred.length ? `<div class="kt-gaps"><h3 class="t-head3">It asks for these, and your resume doesn’t show them</h3>
          <p class="small">Don’t add a skill you don’t have. If you do have it, add a line that shows where you used it.</p>
          <div class="chips">${now.gaps.required.map(s => `<span class="todo">${esc(s)} · required</span>`).join('')}${now.gaps.preferred.map(s => `<span class="chip">${esc(s)} · preferred</span>`).join('')}</div>
          <p class="small"><a href="/plan/courses" data-link>Find UMD classes that teach them</a> · <a href="/plan/projects" data-link>Project ideas</a></p></div>` : ''}
        <div class="kt-result"><h3 class="t-head3">Your resume${n ? ` with ${n} change${n > 1 ? 's' : ''}` : ''}</h3>
          <textarea class="blank kt-text" rows="12" readonly data-edited>${esc(edited)}</textarea>
          <p class="ci-acts"><button type="button" class="btn small" data-copy-resume>Copy</button><button type="button" class="btn small line" data-dl-resume>Download as text</button></p>
          <p class="small muted">Make the same changes in your formatted resume (Word or Google Docs) so it keeps its look.</p></div>
      </section>
      <section class="lj-block"><h2 class="t-head2">Cover letter draft</h2>
        <p class="small">Built from your resume’s own lines. Fill in the parts in [brackets]; only you can say those. Edit anything.</p>
        <textarea class="blank kt-text" rows="18" data-letter>${esc(letter)}</textarea>
        <p class="ci-acts"><button type="button" class="btn small" data-copy-letter>Copy</button><button type="button" class="btn small line" data-dl-letter>Download as text</button></p>
      </section>
      <section class="lj-block"><h2 class="t-head2">Interview questions to expect</h2>
        <p class="small">Answer with a real story: the situation, what you did, and what came of it.</p>
        ${iq.skills.length ? `<h3 class="t-head3">About the skills it asks for</h3>${qList(iq.skills)}` : ''}
        ${iq.missing.length ? `<h3 class="t-head3">About what you’d need to learn</h3>${qList(iq.missing)}` : ''}
        ${iq.soft.length ? `<h3 class="t-head3">About how you work</h3>${qList(iq.soft)}` : ''}
        <h3 class="t-head3">Asked in most interviews</h3>${qList(iq.common)}
        <h3 class="t-head3">Questions to ask them</h3><ul class="kt-ask">${iq.ask.map(a => `<li>${esc(a)}</li>`).join('')}</ul>
      </section>`;
  }

  root.addEventListener('click', e => {
    const pick = e.target.closest('[data-pick]');
    if (pick) return pickJob(pick.dataset.pick);
    if (e.target.closest('[data-change-job]')) { job = null; drawJobStep(); drawOut(); $('[data-q]')?.focus(); return; }
    if (e.target.closest('[data-change-resume]')) { text = null; drawResumeStep(); drawOut(); return; }
    if (e.target.closest('[data-use-paste]')) return setResume($('[data-paste]').value, 'Pasted text');
    if (e.target.closest('[data-copy-resume]')) return copy($('[data-edited]').value, 'Resume');
    if (e.target.closest('[data-dl-resume]')) return download($('[data-edited]').value, `resume-for-${fileSafe(job?.company)}.txt`);
    if (e.target.closest('[data-copy-letter]')) return copy($('[data-letter]').value, 'Cover letter');
    if (e.target.closest('[data-dl-letter]')) return download($('[data-letter]').value, `cover-letter-${fileSafe(job?.company)}.txt`);
  });
  root.addEventListener('change', e => {
    const box = e.target.closest('[data-accept]');
    if (!box) return;
    if (box.checked) accepted.add(box.dataset.accept); else accepted.delete(box.dataset.accept);
    const y = window.scrollY;
    drawOut();
    window.scrollTo(0, y);
    root.querySelector(`[data-accept="${CSS.escape(box.dataset.accept)}"]`)?.focus();
  });

  drawJobStep();
  drawResumeStep();
  if (wanted) pickJob(wanted);
}
