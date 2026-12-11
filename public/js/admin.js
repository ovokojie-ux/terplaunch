import { esc, icon, timeAgo } from './core.js';
const root = document.getElementById('admin');
let token = '';
try { token = sessionStorage.getItem('tl.admin') || ''; } catch { /* ignore */ }

async function call(path, body) {
  const res = await fetch('/api/admin' + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || res.status);
  return d;
}

function login(msg = '') {
  root.innerHTML = `<div class="card" style="max-width:420px;margin:10vh auto"><h2>TerpLaunch admin</h2>${msg ? `<div class="callout bad small">${esc(msg)}</div>` : ''}<form><label class="field"><span>Admin token</span><input class="input" type="password" name="t" required></label><button class="btn primary block">Sign in</button></form><p class="tiny muted">Set ADMIN_TOKEN in the server’s environment.</p></div>`;
  root.querySelector('form').addEventListener('submit', e => { e.preventDefault(); token = e.target.t.value; try { sessionStorage.setItem('tl.admin', token); } catch { /* ignore */ } load(); });
}

async function load() {
  let d;
  let rv = { reported: [], recent: [], counts: [] };
  try { d = await call('/overview'); } catch (e) { return login(e.message); }
  try { rv = await call('/reviews'); } catch { /* older server */ }
  const review = (r, queue) => `<div class="rewrite"><div class="spread small"><b>${esc(r.course)}${r.professor ? ` · ${esc(r.professor)}` : ''} · ${'★'.repeat(r.rating)}</b><span class="badge ${r.status === 'visible' ? 'platform' : 'flagged'}">${esc(r.status)}${r.reports ? ` · ${r.reports} report${r.reports === 1 ? '' : 's'}` : ''}</span></div>
    <p class="small" style="white-space:pre-line">${esc(r.body)}</p>
    <div class="tiny muted">${r.writer ? `Anonymous writer ${esc(r.writer.code)} (${r.writer.reviews} review${r.writer.reviews === 1 ? '' : 's'}${r.writer.removed ? `, ${r.writer.removed} removed` : ''})` : 'Anonymous'} · ${esc(r.date)}${r.reasons?.length ? ` · ${esc(r.reasons.join('; '))}` : ''}${r.note ? ` · note: ${esc(r.note)}` : ''}</div>
    ${r.status !== 'removed' ? `<div class="row" style="margin-top:8px">${queue || r.status !== 'visible' ? `<button class="btn sm primary" data-rev="${r.id}" data-a="keep">Keep</button>` : ''}<button class="btn sm" data-rev="${r.id}" data-a="remove">Remove</button></div>` : ''}</div>`;
  const latest = new Map();
  for (const r of d.runs) if (!latest.has(r.source)) latest.set(r.source, r);
  root.innerHTML = `
    <div class="spread"><h1>Admin</h1><a class="btn" href="/">← Back to site</a></div>
    <div class="row" style="margin:10px 0 18px">${['jobs', 'events', 'verify', 'enrich'].map(w => `<button class="btn ${w === 'jobs' ? 'primary' : ''}" data-run="${w}">${icon('refresh', 'sm')} Run ${w}</button>`).join('')}<span id="runOut" class="small muted"></span></div>
    <div class="grid-detail"><div class="stack">
      <div class="card"><h3>Source health (latest run per source)</h3><div class="wrap"><table><tr><th>Source</th><th>Kind</th><th>Status</th><th>Fetched</th><th>New</th><th>Merged</th><th>Closed</th><th>When</th></tr>
        ${[...latest.values()].map(r => `<tr><td>${esc(r.source)}</td><td>${r.kind}</td><td>${r.ok ? '<span class="badge verified">OK</span>' : r.finished_at ? `<span class="badge flagged" title="${esc(r.error || '')}">FAIL</span><div class="tiny muted">${esc((r.error || '').slice(0, 120))}</div>` : '<span class="badge likely">running</span>'}</td><td>${r.fetched ?? ''}</td><td>${r.created ?? ''}</td><td>${r.merged ?? ''}</td><td>${r.closed ?? ''}</td><td>${timeAgo(r.finished_at || r.started_at)}</td></tr>`).join('') || '<tr><td colspan="8">No runs yet.</td></tr>'}</table></div></div>
      <div class="card"><h3>Pending event submissions (${d.submissions.length})</h3>${d.submissions.map(s => `<div class="rewrite"><b>${esc(s.payload.name)}</b> — ${esc(s.payload.organization)}<div class="small muted">${esc(new Date(s.payload.startsAt).toLocaleString())} · ${esc(s.payload.location || '')}</div><p class="small">${esc(s.payload.description || '')}</p>${s.payload.url ? `<a class="small" href="${esc(s.payload.url)}" target="_blank" rel="noopener">${esc(s.payload.url)}</a>` : ''}<div class="row" style="margin-top:8px"><button class="btn sm primary" data-sub="${s.id}" data-a="approve">Approve</button><button class="btn sm" data-sub="${s.id}" data-a="reject">Reject</button></div></div>`).join('') || '<p class="muted small">None.</p>'}</div>
      <div class="card"><h3>Reported issues (${(d.issues || []).length})</h3>${(d.issues || []).map(s => `<div class="rewrite"><b>${esc({ broken: 'Something’s broken', wrong: 'Wrong information', idea: 'An idea' }[s.payload.kind] || 'Something else')}</b><div class="small muted">${esc(new Date(s.created_at).toLocaleString())} · ${esc(s.payload.page || 'no page')} · ${esc(s.payload.screen || '')}${s.submitter ? ` · reply to ${esc(s.submitter)}` : ''}</div><p class="small" style="white-space:pre-wrap">${esc(s.payload.what || '')}</p><div class="row" style="margin-top:8px"><button class="btn sm" data-sub="${s.id}" data-a="resolve">Mark done</button></div></div>`).join('') || '<p class="muted small">None.</p>'}</div>
      <div class="card"><h3>Reported reviews (${rv.reported.length})</h3><p class="tiny muted">Hidden after 3 reports until you keep or remove it. ${rv.counts.map(c => `${esc(c.status)}: ${c.n}`).join(' · ')}</p>${rv.reported.map(r => review(r, true)).join('') || '<p class="muted small">None.</p>'}
        <details><summary class="small">Newest reviews (${rv.recent.length})</summary>${rv.recent.map(r => review(r, false)).join('') || '<p class="muted small">None yet.</p>'}</details></div>
      ${d.freshness ? `<div class="card"><h3>Data freshness</h3><p class="tiny muted">Some data refreshes itself; the rest is rebuilt by hand once a year, when the source publishes a new version.</p><div class="wrap"><table><tr><th>Data</th><th>Updated</th><th>How often</th><th>State</th></tr>
        ${d.freshness.map(f => `<tr><td>${esc(f.name)}${f.detail ? `<div class="tiny muted">${esc(f.detail)}</div>` : ''}${f.state !== 'ok' ? `<div class="tiny muted">${esc(f.todo)}</div>` : ''}</td><td>${f.at ? esc(timeAgo(f.at)) : '—'}</td><td>${esc(f.every)}</td><td><span class="badge ${{ ok: 'verified', soon: 'likely', due: 'flagged', never: 'likely' }[f.state]}">${{ ok: 'Fresh', soon: 'Due soon', due: 'Due', never: 'Not yet' }[f.state]}</span></td></tr>`).join('')}</table></div></div>` : ''}
      <div class="card"><h3>Flagged jobs</h3>${d.flagged.map(j => `<div class="source-row"><div style="flex:1"><b>${esc(j.title)}</b> — ${esc(j.company)}<div class="tiny muted">${esc((j.trust?.reasons || []).filter(r => !r.ok).map(r => r.text).join(' · '))}</div></div><button class="btn sm" data-job="${esc(j.id)}" data-s="closed">Remove</button></div>`).join('') || '<p class="muted small">None.</p>'}</div>
    </div><aside class="stack">
      <div class="card"><h3>Jobs by status</h3>${d.status.map(s => `<div class="spread small"><span>${esc(s.status)}</span><b>${s.n}</b></div>`).join('')}<hr><h4>Trust</h4>${Object.entries(d.trust).map(([k, v]) => `<div class="spread small"><span>${esc(k)}</span><b>${v}</b></div>`).join('')}<hr><h4>Reminders</h4>${d.reminders.map(s => `<div class="spread small"><span>${esc(s.status)}</span><b>${s.n}</b></div>`).join('') || '<p class="small muted">None</p>'}</div>
      <div class="card"><h3>Recent messages (outbox)</h3>${d.outbox.map(o => `<div class="tiny" style="margin-bottom:8px"><b>${esc(o.channel)} → ${esc(o.to_addr)}</b> <span class="badge ${o.status === 'failed' ? 'flagged' : 'platform'}">${esc(o.provider)}:${esc(o.status)}</span><div class="muted">${esc(o.subject || o.body.slice(0, 120))}</div></div>`).join('') || '<p class="small muted">None</p>'}</div>
    </aside></div>`;
  root.querySelectorAll('[data-run]').forEach(b => b.addEventListener('click', async () => {
    const out = root.querySelector('#runOut'); out.textContent = `Running ${b.dataset.run}… (this can take a while)`;
    try { const r = await call('/run', { what: b.dataset.run }); out.textContent = (r.logs || []).slice(-3).join(' | ') || 'Done'; setTimeout(load, 1500); } catch (e) { out.textContent = e.message; }
  }));
  root.querySelectorAll('[data-sub]').forEach(b => b.addEventListener('click', async () => { await call('/submissions/' + b.dataset.sub, { action: b.dataset.a }); load(); }));
  root.querySelectorAll('[data-rev]').forEach(b => b.addEventListener('click', async () => {
    const note = b.dataset.a === 'remove' ? prompt('Why remove it? (kept for your records; the writer sees only that a moderator removed it)', 'Breaks the review guidelines') : '';
    if (note === null) return;
    await call('/reviews/' + b.dataset.rev, { action: b.dataset.a, note });
    load();
  }));
  root.querySelectorAll('[data-job]').forEach(b => b.addEventListener('click', async () => { await call('/jobs/' + encodeURIComponent(b.dataset.job), { status: b.dataset.s, note: 'Removed from flagged queue' }); load(); }));
}
token ? load() : login();
