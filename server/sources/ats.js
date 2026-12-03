// Employer applicant-tracking-system connectors. These are PUBLIC job-board APIs that
// employers publish specifically so their openings can be displayed elsewhere.
// Postings from these sources are "direct": the apply link goes to the employer itself.

import { getJson, postJson, request, HttpError } from '../http.js';
import { normalizeSalary } from '../../shared/jobAnalysis.js';
import { htmlToText } from '../../shared/text.js';

// ---------------- Greenhouse ----------------
// Docs: https://developers.greenhouse.io/job-board.html
export const greenhouse = {
  platform: 'greenhouse',
  async fetchJobs(board) {
    const data = await getJson(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board.token)}/jobs?content=true`);
    return (data.jobs || []).map(j => {
      const payMeta = (j.metadata || []).find(m => /salary|compensation|pay/i.test(m.name || '') && m.value);
      return {
        source: `greenhouse:${board.token}`,
        platform: 'greenhouse',
        sourceJobId: String(j.id),
        title: j.title,
        company: board.company || j.company_name || board.token,
        companyDomain: board.domain || null,
        location: j.location?.name || (j.offices || []).map(o => o.name).join('; '),
        descriptionText: htmlToText(j.content || ''),
        url: j.absolute_url,
        applyUrl: j.absolute_url,
        postedAt: j.first_published || j.updated_at,
        updatedAt: j.updated_at,
        department: (j.departments || []).map(d => d.name).join(', '),
        salary: payMeta && typeof payMeta.value === 'object' && payMeta.value?.min_value ? normalizeSalary(+payMeta.value.min_value, +payMeta.value.max_value, 'year', payMeta.value.unit || 'USD') : null,
        isDirect: true,
      };
    });
  },
  async checkJob(src) {
    const [, token] = src.source.split(':');
    const res = await request(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs/${encodeURIComponent(src.source_job_id)}`, { retries: 1 });
    if (res.status === 404) return { status: 'gone', detail: 'Removed from employer’s Greenhouse board' };
    if (res.ok) return { status: 'active', detail: 'Live on employer’s Greenhouse board' };
    return { status: 'unknown', detail: `Greenhouse HTTP ${res.status}` };
  },
};

// ---------------- Lever ----------------
// Docs: https://github.com/lever/postings-api
export const lever = {
  platform: 'lever',
  async fetchJobs(board) {
    const data = await getJson(`https://api.lever.co/v0/postings/${encodeURIComponent(board.site)}?mode=json`);
    return (Array.isArray(data) ? data : []).map(j => {
      const lists = (j.lists || []).map(l => `\n${l.text}:\n${htmlToText(l.content || '').split('\n').map(x => (x.startsWith('•') ? x : '• ' + x)).join('\n')}`).join('\n');
      const sr = j.salaryRange;
      return {
        source: `lever:${board.site}`,
        platform: 'lever',
        sourceJobId: j.id,
        title: j.text,
        company: board.company || board.site,
        companyDomain: board.domain || null,
        location: [j.categories?.location, ...(j.categories?.allLocations || [])].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join('; '),
        descriptionText: [j.descriptionPlain || htmlToText(j.description || ''), lists, j.additionalPlain || htmlToText(j.additional || '')].join('\n\n'),
        url: j.hostedUrl,
        applyUrl: j.applyUrl || j.hostedUrl,
        postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null,
        employmentType: j.categories?.commitment || null,
        workMode: j.workplaceType === 'remote' ? 'remote' : j.workplaceType === 'hybrid' ? 'hybrid' : j.workplaceType === 'onsite' || j.workplaceType === 'on-site' ? 'onsite' : undefined,
        salary: sr?.min ? normalizeSalary(sr.min, sr.max, /hour/i.test(sr.interval || '') ? 'hour' : 'year', sr.currency) : null,
        isDirect: true,
      };
    });
  },
  async checkJob(src) {
    const [, site] = src.source.split(':');
    const res = await request(`https://api.lever.co/v0/postings/${encodeURIComponent(site)}/${encodeURIComponent(src.source_job_id)}`, { retries: 1 });
    if (res.status === 404) return { status: 'gone', detail: 'Removed from employer’s Lever board' };
    if (res.ok) return { status: 'active', detail: 'Live on employer’s Lever board' };
    return { status: 'unknown', detail: `Lever HTTP ${res.status}` };
  },
};

// ---------------- Ashby ----------------
// Docs: https://developers.ashbyhq.com/docs/public-job-posting-api
const ashbyCache = new Map();
async function ashbyBoard(org) {
  const hit = ashbyCache.get(org);
  if (hit && Date.now() - hit.t < 10 * 60 * 1000) return hit.data;
  const data = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(org)}?includeCompensation=true`);
  ashbyCache.set(org, { t: Date.now(), data });
  return data;
}
export const ashby = {
  platform: 'ashby',
  async fetchJobs(board) {
    const data = await ashbyBoard(board.org);
    return (data.jobs || []).filter(j => j.isListed !== false).map(j => {
      const comp = j.compensation?.summaryComponents?.find(c => c.compensationType === 'Salary') || null;
      return {
        source: `ashby:${board.org}`,
        platform: 'ashby',
        sourceJobId: j.id,
        title: j.title,
        company: board.company || board.org,
        companyDomain: board.domain || null,
        location: [j.location, ...(j.secondaryLocations || []).map(s => s.location)].filter(Boolean).join('; ') + (j.isRemote ? '; Remote' : ''),
        descriptionText: j.descriptionPlain || htmlToText(j.descriptionHtml || ''),
        url: j.jobUrl,
        applyUrl: j.applyUrl || j.jobUrl,
        postedAt: j.publishedAt,
        employmentType: j.employmentType,
        workMode: j.workplaceType ? j.workplaceType.toLowerCase().replace('onsite', 'onsite') : undefined,
        salary: comp?.minValue ? normalizeSalary(comp.minValue, comp.maxValue, /hour/i.test(comp.interval || '') ? 'hour' : 'year', comp.currencyCode) : null,
        isDirect: true,
      };
    });
  },
  async checkJob(src) {
    const [, org] = src.source.split(':');
    const data = await ashbyBoard(org);
    const found = (data.jobs || []).some(j => j.id === src.source_job_id && j.isListed !== false);
    return found ? { status: 'active', detail: 'Live on employer’s Ashby board' } : { status: 'gone', detail: 'No longer on employer’s Ashby board' };
  },
};

// ---------------- SmartRecruiters ----------------
// Docs: https://developers.smartrecruiters.com/docs/posting-api
export const smartrecruiters = {
  platform: 'smartrecruiters',
  async fetchJobs(board) {
    const out = [];
    for (let offset = 0; offset < (board.max || 400); offset += 100) {
      const page = await getJson(`https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(board.id)}/postings?limit=100&offset=${offset}${board.query ? '&q=' + encodeURIComponent(board.query) : ''}&country=us`);
      for (const p of page.content || []) {
        // Pre-filter on title/experience level before fetching detail (saves requests).
        const lvl = p.experienceLevel?.id || '';
        if (/senior|executive|director/i.test(lvl) || /\b(senior|sr\.?|principal|director|manager|lead)\b/i.test(p.name)) continue;
        let detail = null;
        try { detail = await getJson(`https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(board.id)}/postings/${p.id}`); } catch { /* list data only */ }
        const sec = detail?.jobAd?.sections || {};
        const text = ['companyDescription', 'jobDescription', 'qualifications', 'additionalInformation']
          .map(k => sec[k] ? `${sec[k].title || ''}\n${htmlToText(sec[k].text || '')}` : '').join('\n\n');
        const loc = p.location || {};
        out.push({
          source: `smartrecruiters:${board.id}`,
          platform: 'smartrecruiters',
          sourceJobId: p.id,
          title: p.name,
          company: board.company || p.company?.name || board.id,
          companyDomain: board.domain || null,
          location: [loc.city, loc.region].filter(Boolean).join(', ') + (loc.remote ? '; Remote' : ''),
          descriptionText: text,
          url: detail?.postingUrl || `https://jobs.smartrecruiters.com/${encodeURIComponent(p.company?.identifier || board.id)}/${p.id}`,
          applyUrl: detail?.applyUrl || detail?.postingUrl || `https://jobs.smartrecruiters.com/${encodeURIComponent(p.company?.identifier || board.id)}/${p.id}`,
          postedAt: p.releasedDate,
          employmentType: p.typeOfEmployment?.label,
          isDirect: true,
        });
      }
      if (!page.content || page.content.length < 100) break;
    }
    return out;
  },
  async checkJob(src) {
    const [, id] = src.source.split(':');
    const res = await request(`https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(id)}/postings/${encodeURIComponent(src.source_job_id)}`, { retries: 1 });
    if (res.status === 404) return { status: 'gone', detail: 'Removed from employer’s SmartRecruiters board' };
    if (res.ok) return { status: 'active', detail: 'Live on employer’s SmartRecruiters board' };
    return { status: 'unknown', detail: `SmartRecruiters HTTP ${res.status}` };
  },
};

// ---------------- Workday (career-site JSON used by myworkdayjobs.com pages) ----------------
// board: { host: 'acme.wd5.myworkdayjobs.com', tenant: 'acme', site: 'External', company, domain, searches: ['entry level','new grad'] }
export const workday = {
  platform: 'workday',
  async fetchJobs(board) {
    const base = `https://${board.host}/wday/cxs/${board.tenant}/${board.site}`;
    const seen = new Map();
    for (const searchText of board.searches || ['entry level', 'new grad', 'recent graduate', 'associate']) {
      for (let offset = 0; offset < (board.maxPerSearch || 60); offset += 20) {
        const page = await postJson(`${base}/jobs`, { appliedFacets: board.facets || {}, limit: 20, offset, searchText });
        for (const p of page.jobPostings || []) if (p.externalPath && !seen.has(p.externalPath)) seen.set(p.externalPath, p);
        if (!page.jobPostings || page.jobPostings.length < 20) break;
      }
    }
    const out = [];
    for (const [path, p] of seen) {
      if (/\b(senior|sr\.?|principal|director|manager|lead|staff)\b/i.test(p.title)) continue;
      let info = null;
      try { info = (await getJson(`${base}${path}`)).jobPostingInfo; } catch { /* skip detail */ }
      if (!info) continue;
      const url = info.externalUrl || `https://${board.host}/en-US/${board.site}${path}`;
      out.push({
        source: `workday:${board.tenant}/${board.site}`,
        platform: 'workday',
        sourceJobId: info.jobReqId || info.id || path,
        sourceRef: path,
        title: info.title || p.title,
        company: board.company,
        companyDomain: board.domain || null,
        location: [info.location, ...(info.additionalLocations || [])].filter(Boolean).join('; ') || p.locationsText,
        descriptionText: htmlToText(info.jobDescription || ''),
        url,
        applyUrl: url,
        postedAt: info.startDate || null,
        employmentType: info.timeType,
        isDirect: true,
      });
    }
    return out;
  },
  async checkJob(src) {
    const raw = JSON.parse(src.raw_json || '{}');
    const [, rest] = src.source.split(':');
    const [tenant, site] = rest.split('/');
    const host = new URL(src.url).host;
    if (!raw.sourceRef) return { status: 'unknown', detail: 'No Workday path stored' };
    const res = await request(`https://${host}/wday/cxs/${tenant}/${site}${raw.sourceRef}`, { retries: 1, headers: { Accept: 'application/json' } });
    if (res.status === 404 || res.status === 410) return { status: 'gone', detail: 'Removed from employer’s Workday site' };
    if (!res.ok) return { status: 'unknown', detail: `Workday HTTP ${res.status}` };
    const j = await res.json().catch(() => null);
    if (j?.jobPostingInfo?.canApply === false) return { status: 'gone', detail: 'Workday says applications are closed' };
    return { status: 'active', detail: 'Live on employer’s Workday site' };
  },
};

export { HttpError };
