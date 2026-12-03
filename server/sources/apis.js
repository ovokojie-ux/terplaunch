// Licensed/keyed aggregator APIs. These are how LinkedIn / Indeed / Glassdoor / ZipRecruiter
// listings get in legitimately (JSearch indexes Google for Jobs, which includes those boards),
// plus the official USAJOBS API for federal jobs.

import { getJson, request } from '../http.js';
import { config } from '../config.js';
import { normalizeSalary } from '../../shared/jobAnalysis.js';
import { htmlToText } from '../../shared/text.js';

// ---------------- USAJOBS (official) ----------------
// Docs: https://developer.usajobs.gov/  (free key; requires User-Agent = your email)
export const usajobs = {
  platform: 'usajobs',
  enabled: () => !!(config.keys.usajobsKey && config.keys.usajobsEmail),
  async fetchJobs(q) {
    const params = new URLSearchParams({ ResultsPerPage: '500', Fields: 'full', SortField: 'opendate', SortDirection: 'desc' });
    if (q.keyword) params.set('Keyword', q.keyword);
    if (q.location) params.set('LocationName', q.location);
    if (q.radius) params.set('Radius', String(q.radius));
    if (q.hiringPath) params.set('HiringPath', q.hiringPath);
    if (q.remote) params.set('RemoteIndicator', 'True');
    const data = await getJson(`https://data.usajobs.gov/api/search?${params}`, {
      headers: { Host: 'data.usajobs.gov', 'User-Agent': config.keys.usajobsEmail, 'Authorization-Key': config.keys.usajobsKey },
    });
    return (data.SearchResult?.SearchResultItems || []).map(item => {
      const d = item.MatchedObjectDescriptor;
      const det = d.UserArea?.Details || {};
      const pay = (d.PositionRemuneration || [])[0];
      const loc0 = (d.PositionLocation || [])[0] || {};
      const text = [
        'Summary:', det.JobSummary || d.QualificationSummary || '',
        'Duties:', ...(det.MajorDuties || []).map(x => '• ' + htmlToText(x)),
        'Qualifications:', htmlToText(d.QualificationSummary || ''),
        'Education:', htmlToText(det.Education || ''),
        'Requirements:', htmlToText(det.Requirements || ''),
        det.SecurityClearance ? `Security clearance: ${det.SecurityClearance}` : '',
        det.TeleworkEligible ? 'Telework eligible.' : '',
        'Who may apply:', (det.WhoMayApply?.Name || ''),
        d.ApplicationCloseDate ? `Applications close: ${d.ApplicationCloseDate.slice(0, 10)}` : '',
      ].join('\n');
      return {
        source: 'usajobs',
        platform: 'usajobs',
        sourceJobId: String(d.PositionID || d.MatchedObjectId || item.MatchedObjectId),
        title: d.PositionTitle,
        company: d.OrganizationName || d.DepartmentName,
        companyDomain: 'usajobs.gov',
        department: d.DepartmentName,
        location: d.PositionLocationDisplay,
        lat: loc0.Latitude ?? null,
        lng: loc0.Longitude ?? null,
        descriptionText: text,
        url: d.PositionURI,
        applyUrl: (d.ApplyURI || [])[0] || d.PositionURI,
        postedAt: d.PublicationStartDate,
        deadline: d.ApplicationCloseDate ? d.ApplicationCloseDate.slice(0, 10) : null,
        employmentType: (d.PositionSchedule || [])[0]?.Name,
        salary: pay ? normalizeSalary(+pay.MinimumRange, +pay.MaximumRange, /hour/i.test(pay.RateIntervalCode || pay.Description || '') ? 'hour' : 'year') : null,
        grade: (det.LowGrade && `${(d.JobGrade || [])[0]?.Code || 'GS'}-${det.LowGrade}${det.HighGrade && det.HighGrade !== det.LowGrade ? '/' + det.HighGrade : ''}`) || null,
        isDirect: true,
      };
    });
  },
};

// ---------------- The Muse ----------------
// Docs: https://www.themuse.com/developers/api/v2
export const themuse = {
  platform: 'themuse',
  enabled: () => true,
  async fetchJobs(q) {
    const out = [];
    for (let page = 0; page < (q.pages || 3); page++) {
      const params = new URLSearchParams({ page: String(page), level: 'Entry Level' });
      for (const l of q.locations || []) params.append('location', l);
      for (const c of q.categories || []) params.append('category', c);
      if (config.keys.museKey) params.set('api_key', config.keys.museKey);
      const data = await getJson(`https://www.themuse.com/api/public/jobs?${params}`);
      for (const j of data.results || []) {
        out.push({
          source: 'themuse',
          platform: 'themuse',
          sourceJobId: String(j.id),
          title: j.name,
          company: j.company?.name,
          location: (j.locations || []).map(l => l.name).join('; '),
          descriptionText: htmlToText(j.contents || ''),
          url: j.refs?.landing_page,
          applyUrl: j.refs?.landing_page,
          postedAt: j.publication_date,
          isDirect: false,
        });
      }
      if (page + 1 >= (data.page_count || 0)) break;
    }
    return out;
  },
};

// ---------------- Adzuna ----------------
// Docs: https://developer.adzuna.com/  (free key). Aggregates many US boards.
export const adzuna = {
  platform: 'adzuna',
  enabled: () => !!(config.keys.adzunaId && config.keys.adzunaKey),
  async fetchJobs(q) {
    const out = [];
    for (let page = 1; page <= (q.pages || 2); page++) {
      const params = new URLSearchParams({
        app_id: config.keys.adzunaId, app_key: config.keys.adzunaKey, results_per_page: '50',
        what: q.what || '', where: q.where || '', max_days_old: String(q.maxDays || 21),
        what_exclude: 'senior sr principal director manager lead staff', 'content-type': 'application/json',
      });
      if (q.distance) params.set('distance', String(q.distance));
      const data = await getJson(`https://api.adzuna.com/v1/api/jobs/us/search/${page}?${params}`);
      for (const j of data.results || []) {
        out.push({
          source: 'adzuna',
          platform: 'adzuna',
          sourceJobId: String(j.id),
          title: htmlToText(j.title),
          company: j.company?.display_name,
          location: j.location?.display_name,
          lat: j.latitude ?? null, lng: j.longitude ?? null,
          descriptionText: htmlToText(j.description || ''),
          descriptionIsSnippet: true,
          url: j.redirect_url,
          applyUrl: j.redirect_url,
          postedAt: j.created,
          employmentType: j.contract_time,
          salary: j.salary_min && j.salary_is_predicted !== '1' ? normalizeSalary(j.salary_min, j.salary_max, 'year') : null,
          isDirect: false,
        });
      }
      if (!data.results || data.results.length < 50) break;
    }
    return out;
  },
};

// ---------------- JSearch (RapidAPI; indexes Google for Jobs) ----------------
// Docs: https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch
const PUBLISHER_PLATFORM = [
  [/linkedin/i, 'linkedin'], [/indeed/i, 'indeed'], [/glassdoor/i, 'glassdoor'], [/ziprecruiter/i, 'ziprecruiter'],
  [/handshake/i, 'handshake'], [/monster/i, 'monster'], [/simplyhired/i, 'simplyhired'], [/dice/i, 'dice'],
  [/clearancejobs/i, 'clearancejobs'], [/usajobs/i, 'usajobs'], [/builtin/i, 'builtin'], [/wellfound|angellist/i, 'wellfound'],
];
export function publisherToPlatform(name = '') {
  for (const [re, p] of PUBLISHER_PLATFORM) if (re.test(name)) return p;
  return 'web';
}
export const jsearch = {
  platform: 'jsearch',
  enabled: () => !!config.keys.rapidApiKey,
  async fetchJobs(q) {
    const params = new URLSearchParams({
      query: q.query, page: '1', num_pages: String(q.pages || 3), date_posted: q.datePosted || 'week', country: 'us',
      job_requirements: 'under_3_years_experience,no_experience',
    });
    if (q.remote) params.set('work_from_home', 'true');
    const data = await getJson(`https://jsearch.p.rapidapi.com/search?${params}`, {
      headers: { 'X-RapidAPI-Key': config.keys.rapidApiKey, 'X-RapidAPI-Host': 'jsearch.p.rapidapi.com' },
    });
    return (data.data || []).map(j => {
      const hl = j.job_highlights || {};
      const text = [j.job_description || '',
        hl.Qualifications ? '\nQualifications:\n' + hl.Qualifications.map(x => '• ' + x).join('\n') : '',
        hl.Responsibilities ? '\nResponsibilities:\n' + hl.Responsibilities.map(x => '• ' + x).join('\n') : '',
        hl.Benefits ? '\nBenefits:\n' + hl.Benefits.map(x => '• ' + x).join('\n') : ''].join('\n');
      const options = (j.apply_options || []).map(o => ({ platform: publisherToPlatform(o.publisher), name: o.publisher, url: o.apply_link, isDirect: !!o.is_direct }));
      return {
        source: 'jsearch',
        platform: publisherToPlatform(j.job_publisher),
        publisherName: j.job_publisher,
        sourceJobId: j.job_id,
        title: j.job_title,
        company: j.employer_name,
        companyDomain: j.employer_website ? safeHost(j.employer_website) : null,
        location: [j.job_city, j.job_state].filter(Boolean).join(', ') + (j.job_is_remote ? '; Remote' : ''),
        lat: j.job_latitude ?? null, lng: j.job_longitude ?? null,
        descriptionText: text,
        url: j.job_apply_link,
        applyUrl: (options.find(o => o.isDirect) || {}).url || j.job_apply_link,
        postedAt: j.job_posted_at_datetime_utc,
        deadline: j.job_offer_expiration_datetime_utc ? j.job_offer_expiration_datetime_utc.slice(0, 10) : null,
        employmentType: j.job_employment_type,
        salary: j.job_min_salary ? normalizeSalary(j.job_min_salary, j.job_max_salary, /hour/i.test(j.job_salary_period || '') ? 'hour' : 'year') : null,
        isDirect: !!j.job_apply_is_direct,
        alsoListed: options,
      };
    });
  },
  async checkJob(src) {
    const res = await request(`https://jsearch.p.rapidapi.com/job-details?job_id=${encodeURIComponent(src.source_job_id)}&country=us`, {
      headers: { 'X-RapidAPI-Key': config.keys.rapidApiKey, 'X-RapidAPI-Host': 'jsearch.p.rapidapi.com' }, retries: 1,
    });
    if (!res.ok) return { status: 'unknown', detail: `JSearch HTTP ${res.status}` };
    const j = await res.json().catch(() => null);
    return j?.data?.length ? { status: 'active', detail: 'Still indexed by Google for Jobs' } : { status: 'gone', detail: 'No longer indexed by Google for Jobs' };
  },
};

function safeHost(u) { try { return new URL(u).host.replace(/^www\./, ''); } catch { return null; } }
