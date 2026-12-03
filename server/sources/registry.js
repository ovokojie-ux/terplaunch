// Maps config/sources.json entries to connector calls.
import { greenhouse, lever, ashby, smartrecruiters, workday } from './ats.js';
import { usajobs, themuse, adzuna, jsearch } from './apis.js';
import { jsonldPages } from './jsonld.js';

export const CONNECTORS = { greenhouse, lever, ashby, smartrecruiters, workday, usajobs, themuse, adzuna, jsearch, jsonld: jsonldPages };

/**
 * Expand the config into runnable tasks.
 * fullBoard=true means the fetch returns the employer's entire board, so anything we
 * previously saw from that source and did not see now has been taken down.
 */
export function buildTasks(cfg) {
  const t = [];
  for (const b of cfg.greenhouse || []) if (b.enabled !== false) t.push({ key: `greenhouse:${b.token}`, connector: greenhouse, arg: b, fullBoard: true, label: `${b.company} (Greenhouse)` });
  for (const b of cfg.lever || []) if (b.enabled !== false) t.push({ key: `lever:${b.site}`, connector: lever, arg: b, fullBoard: true, label: `${b.company} (Lever)` });
  for (const b of cfg.ashby || []) if (b.enabled !== false) t.push({ key: `ashby:${b.org}`, connector: ashby, arg: b, fullBoard: true, label: `${b.company} (Ashby)` });
  for (const b of cfg.smartrecruiters || []) if (b.enabled !== false) t.push({ key: `smartrecruiters:${b.id}`, connector: smartrecruiters, arg: b, fullBoard: !b.query, label: `${b.company} (SmartRecruiters)` });
  for (const b of cfg.workday || []) if (b.enabled !== false) t.push({ key: `workday:${b.tenant}/${b.site}`, connector: workday, arg: b, fullBoard: false, label: `${b.company} (Workday)` });
  for (const p of cfg.jsonldPages || []) if (p.enabled !== false) t.push({ key: `jsonld:${new URL(p.url).host}`, connector: jsonldPages, arg: p, fullBoard: true, label: `${p.company} (career page)` });
  if (usajobs.enabled()) (cfg.usajobs?.queries || []).forEach((q, i) => t.push({ key: `usajobs#${i}`, source: 'usajobs', connector: usajobs, arg: q, fullBoard: false, label: `USAJOBS: ${q.label || q.keyword || q.hiringPath}` }));
  if (cfg.themuse?.enabled !== false && cfg.themuse) t.push({ key: 'themuse', connector: themuse, arg: cfg.themuse, fullBoard: false, label: 'The Muse (entry level)' });
  if (adzuna.enabled()) (cfg.adzuna?.queries || []).forEach((q, i) => t.push({ key: `adzuna#${i}`, source: 'adzuna', connector: adzuna, arg: q, fullBoard: false, label: `Adzuna: ${q.what} / ${q.where}` }));
  if (jsearch.enabled()) (cfg.jsearch?.queries || []).forEach((q, i) => t.push({ key: `jsearch#${i}`, source: 'jsearch', connector: jsearch, arg: q, fullBoard: false, label: `LinkedIn/Indeed/Glassdoor via JSearch: ${q.query}` }));
  return t;
}

export function disabledKeyedSources() {
  const out = [];
  if (!usajobs.enabled()) out.push({ source: 'USAJOBS', need: 'USAJOBS_API_KEY + USAJOBS_EMAIL (free at developer.usajobs.gov)' });
  if (!adzuna.enabled()) out.push({ source: 'Adzuna', need: 'ADZUNA_APP_ID + ADZUNA_APP_KEY (free at developer.adzuna.com)' });
  if (!jsearch.enabled()) out.push({ source: 'LinkedIn / Indeed / Glassdoor / ZipRecruiter (via JSearch)', need: 'RAPIDAPI_KEY subscribed to JSearch' });
  return out;
}
