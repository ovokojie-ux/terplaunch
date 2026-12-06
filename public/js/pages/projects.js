// Plan it → Project ideas (P9). One main thing: portfolio projects for your dream job, each built from real
// parts: one of the job's own tasks (O*NET), done with skills real listings ask for (ones you don't have yet
// first), and the employers whose listings ask for those skills. Side note: the employers hiring for the job
// near campus and what their listings ask for. The ideas are suggestions; every fact in them has a source.
import { escapeHtml as esc } from '/shared/text.js';
import { projectIdeas, projectTasks } from '/shared/careerPaths.js';
import { dreamJob } from '../state/dreamJob.js';
import { mySkills, skillChecker } from '../state/skills.js';

async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

export async function renderProjects(main) {
  const d = dreamJob();
  main.innerHTML = `<div class="pj-page" data-pj>
    <div class="page-head"><h1 class="t-head" tabindex="-1">Project ideas</h1>${d ? `<span class="label">For ${esc(d.title)}</span>` : ''}</div>
    <p class="page-lede">Portfolio projects that do a real part of the job, with the skills employers ask for. Something to show, not just list.</p>
    <div data-body><p class="muted">Loading…</p></div>
  </div>`;
  const root = main.querySelector('[data-pj]');
  const body = root.querySelector('[data-body]');
  if (!d) {
    body.innerHTML = `<div class="card empty"><div class="body"><p>Pick a dream job first. Then you’ll get project ideas built from what that job does and what employers ask for.</p><p><a class="btn" href="/plan/dream-job" data-link>Pick a dream job</a></p></div></div>`;
    return;
  }
  let r;
  try { r = await getJson(`/api/careers/${encodeURIComponent(d.code)}/projects`); }
  catch (err) { body.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
  if (!root.isConnected) return;

  const have = mySkills();
  const has = skillChecker();
  // Skills from listings when we have some; otherwise O*NET's in-demand tools for the job (no counts).
  const fromListings = r.skills.length > 0;
  const skills = fromListings ? r.skills : r.tools.map(name => ({ name, count: null }));
  const ideas = projectIdeas({ tasks: r.tasks, skills, employers: r.employers, have });
  const where = r.near ? `within ${r.miles} miles of campus` : 'on our board';

  const skillLine = u => `<li><span class="chip${u.have ? ' pj-have' : ''}">${u.have ? '✓ ' : ''}${esc(u.name)}</span>
    <span class="small muted">${u.count != null ? `asked in ${u.count} of ${r.listings} listing${r.listings === 1 ? '' : 's'}` : 'an in-demand tool (O*NET)'}${u.have ? ', you have it' : ', new for you'}</span></li>`;
  const ideaHtml = (x, i) => `<article class="card pj-idea" style="--r:${i % 2 ? '.2' : '-.2'}deg"><div class="body">
      <span class="label">Idea ${i + 1}</span>
      <h2 class="t-head3 pj-task">${esc(x.task)}</h2>
      <p class="small muted">A real task of ${esc(r.title)}, from O*NET. Make a small version of it you can share: a repo, a report or a demo.</p>
      ${x.use.length ? `<p class="label">Do it with</p><ul class="pj-use">${x.use.map(skillLine).join('')}</ul>` : ''}
      ${x.employers.length ? `<p class="small"><b>Employers asking for these:</b> ${esc(list(x.employers.map(e => `${e.name} (${plural(e.count, 'listing')})`)))}.</p>` : ''}
    </div></article>`;

  const noTasks = !projectTasks(r.tasks).length;
  body.innerHTML = `<div class="pj-layout">
    <section class="pj-main" aria-label="Ideas">
      ${noTasks ? `<div class="card empty"><div class="body"><p>None of O*NET’s main tasks for ${esc(r.title)} are hands-on ones you could do on your own as a project, so we don’t have ideas to suggest. See what the job asks for on <a href="/plan/readiness" data-link>How ready am I?</a></p>
          <p class="small"><a href="${esc(r.onetUrl)}" target="_blank" rel="noopener">Its tasks on O*NET ↗</a> · <a href="/plan/plan-b" data-link>Plan B paths</a></p></div></div>`
        : ideas.map(ideaHtml).join('')}
      <p class="small muted pj-src">Tasks are from <a href="${esc(r.onetUrl)}" target="_blank" rel="noopener">O*NET ↗</a> (U.S. Department of Labor). ${fromListings ? `Skills and employers are from ${plural(r.listings, 'listing')} ${where} titled like ${esc(r.title)}.` : `No listings on our board are titled like ${esc(r.title)} right now, so the tools are O*NET’s in-demand list.`} ${have.length ? '✓ marks skills from your resume check or How ready am I?' : 'Check your <a href="/plan/resume" data-link>resume</a> to mark the skills you already have.'}</p>
    </section>
    <aside class="pj-side"><div class="sticky pj-note" style="--r:1deg"><span class="tape"></span>
      <span class="label">Hiring ${where}</span>
      ${r.employers.length ? `<ul class="pj-emps">${r.employers.map(e => `<li><b>${esc(e.name)}</b> <span class="small muted">${plural(e.count, 'listing')}${e.tie ? ' · UMD tie' : ''}</span>${e.skills.length ? `<span class="small">Asks for ${esc(list(e.skills.slice(0, 4)))}</span>` : ''}</li>`).join('')}</ul>
        <p class="small"><a href="/launch/jobs?q=${encodeURIComponent(r.title)}" data-link>See the listings</a></p>`
        : '<p class="small">No employers on our board are hiring for this job right now.</p>'}
      ${!noTasks ? `<p class="small">${skills.filter(s => !has(s.name)).length ? `Done one? Add it to your resume, then run the <a href="/plan/resume" data-link>resume check</a> so the new skills count on <a href="/plan/readiness" data-link>How ready am I?</a>` : 'You have every skill these listings ask for. A project still shows you can use them.'}</p>` : ''}
    </div></aside>
  </div>`;
}
