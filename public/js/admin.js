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
  try { d = await call('/overview'); } catch (e) { return login(e.message); }
  const latest = new Map();
  for (const r of d.runs) if (!latest.has(r.source)) latest.set(r.source, r);
  root.innerHTML = `
    <div class="spread"><h1>Admin</h1><a class="btn" href="/">← Back to site</a></div>
    <div class="row" style="margin:10px 0 18px">${['jobs', 'events', 'verify', 'enrich'].map(w => `<button class="btn ${w === 'jobs' ? 'primary' : ''}" data-run="${w}">${icon('refresh', 'sm')} Run ${w}</button>`).join('')}<span id="runOut" class="small muted"></span></div>
    <div class="grid-detail"><div class="stack">
      <div class="card"><h3>Source health (latest run per source)</h3><div class="wrap"><table><tr><th>Source</th><th>Kind</th><th>Status</th><th>Fetched</th><th>New</th><th>Merged</th><th>Closed</th><th>When</th></tr>
        ${[...latest.values()].map(r => `<tr><td>${esc(r.source)}</td><td>${r.kind}</td><td>${r.ok ? '<span class="badge verified">OK</span>' : r.finished_at ? `<span class="badge flagged" title="${esc(r.error || '')}">FAIL</span><div class="tiny muted">${esc((r.error || '').slice(0, 120))}</div>` : '<span class="badge likely">running</span>'}</td><td>${r.fetched ?? ''}</td><td>${r.created ?? ''}</td><td>${r.merged ?? ''}</td><td>${r.closed ?? ''}</td><td>${timeAgo(r.finished_at || r.started_at)}</td></tr>`).join('') || '<tr><td colspan="8">No runs yet.</td></tr>'}</table></div></div>
      <div class="card"><h3>Pending event submissions (${d.submissions.length})</h3>${d.submissions.map(s => `<div class="rewrite"><b>${esc(s.payload.name)}</b> — ${esc(s.payload.organization)}<div class="small muted">${esc(new Date(s.payload.startsAt).toLocaleString())} · ${esc(s.payload.location || '')}</div><p class="small">${esc(s.payload.description || '')}</p>${s.payload.url ? `<a class="small" href="${esc(s.payload.url)}" target="_blank" rel="noopener">${esc(s.payload.url)}</a>` : ''}<div class="row" style="margin-top:8px"><button class="btn sm primary" data-sub="${s.id}" data-a="approve">Approve</button><button class="btn sm" data-sub="${s.id}" data-a="reject">Reject</button></div></div>`).join('') || '<p class="muted small">None.</p>'}</div>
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
  root.querySelectorAll('[data-job]').forEach(b => b.addEventListener('click', async () => { await call('/jobs/' + encodeURIComponent(b.dataset.job), { status: b.dataset.s, note: 'Removed from flagged queue' }); load(); }));
}
token ? load() : login();
