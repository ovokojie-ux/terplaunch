// UMD event sources.
// - TerpLink (Campus Labs Engage): public event discovery API covering registered student orgs.
// - calendar.umd.edu: Craft CMS + Solspace Calendar GraphQL endpoint (needs a token from UMD's web team).
// - WordPress "The Events Calendar" REST API used by many department/college sites.
// - Any iCalendar feed (club Google Calendars, Outlook calendars, Localist exports).
// Social media (Instagram/TikTok) cannot be scraped within those platforms' terms; clubs that only
// post there can submit events through the site's moderated "Submit an event" form instead.

import { getJson, getText, postJson } from '../http.js';
import { config } from '../config.js';
import { htmlToText } from '../../shared/text.js';
import { parseIcs } from './ics.js';

export const terplink = {
  name: 'TerpLink',
  async fetchEvents(cfg = {}) {
    const base = (cfg.baseUrl || 'https://terplink.umd.edu').replace(/\/$/, '');
    const out = [];
    for (let skip = 0; skip < (cfg.max || 600); skip += 100) {
      const params = new URLSearchParams({ endsAfter: new Date().toISOString(), orderByField: 'endsOn', orderByDirection: 'ascending', status: 'Approved', take: '100', skip: String(skip), query: '' });
      const data = await getJson(`${base}/api/discovery/event/search?${params}`);
      for (const e of data.value || []) {
        if (e.visibility && !/public/i.test(e.visibility)) continue;
        out.push({
          source: 'terplink', sourceId: String(e.id),
          name: e.name, organization: e.organizationName || (e.organizationNames || [])[0] || null,
          description: htmlToText(e.description || ''), location: e.location || '',
          startsAt: new Date(e.startsOn).toISOString(), endsAt: e.endsOn ? new Date(e.endsOn).toISOString() : null,
          url: `${base}/event/${e.id}`,
          imageUrl: e.imagePath ? `https://se-images.campuslabs.com/clink/images/${e.imagePath}?preset=med-w` : null,
          categories: e.categoryNames || [], perks: e.benefitNames || [],
        });
      }
      if (!data.value || data.value.length < 100) break;
    }
    return out;
  },
};

const UMD_CAL_QUERY = `query getEvents($related: [QueryArgument]) {
  solspace_calendar { events(limit: 200, loadOccurrences: true, rangeStart: "today", rangeEnd: "+60 days", relatedTo: $related) {
    id title url startDate endDate
    ... on communications_Event { summary: commonRichTextTwo description: commonRichText image: commonAssetHeroImageSingle { url } }
    ... on submission_Event { summary: commonRichTextTwo description: commonRichText image: commonAssetHeroImageSingle { url } }
  } } }`;

export const umdCalendar = {
  name: 'UMD Events Calendar',
  enabled: () => !!config.keys.umdCalendarToken,
  async fetchEvents(cfg = {}) {
    const variables = cfg.categories?.length ? { related: cfg.categories.map(Number) } : {};
    const data = await postJson('https://calendar.umd.edu/graphql', { query: UMD_CAL_QUERY, variables }, { headers: { Authorization: `Bearer ${config.keys.umdCalendarToken}` } });
    if (data.errors?.length) throw new Error(data.errors.map(e => e.message).join('; '));
    return (data.data?.solspace_calendar?.events || []).map(e => ({
      source: 'umd-calendar', sourceId: `${e.id}@${e.startDate}`,
      name: e.title, organization: cfg.organization || 'University of Maryland',
      description: htmlToText([e.summary, e.description].filter(Boolean).join('\n')), location: '',
      startsAt: new Date(e.startDate).toISOString(), endsAt: e.endDate ? new Date(e.endDate).toISOString() : null,
      url: e.url, imageUrl: Array.isArray(e.image) ? e.image[0]?.url : e.image?.url || null, categories: cfg.tags || [], perks: [],
    }));
  },
};

export const tribe = {
  name: 'WordPress events',
  async fetchEvents(site) {
    const base = site.url.replace(/\/$/, '');
    const out = [];
    for (let page = 1; page <= (site.pages || 3); page++) {
      let data;
      try { data = await getJson(`${base}/wp-json/tribe/events/v1/events?start_date=now&per_page=50&page=${page}`); }
      catch (e) { if (page > 1 && /HTTP 400|HTTP 404/.test(e.message)) break; throw e; }
      for (const e of data.events || []) {
        out.push({
          source: `tribe:${new URL(base).host}`, sourceId: String(e.id),
          name: htmlToText(e.title), organization: (e.organizer || [])[0]?.organizer ? htmlToText(e.organizer[0].organizer) : site.organization,
          description: htmlToText(e.description || e.excerpt || ''),
          location: e.venue?.venue ? htmlToText(e.venue.venue) + (e.venue.address ? ', ' + e.venue.address : '') : '',
          startsAt: new Date((e.utc_start_date || e.start_date).replace(' ', 'T') + (e.utc_start_date ? 'Z' : '')).toISOString(),
          endsAt: e.utc_end_date ? new Date(e.utc_end_date.replace(' ', 'T') + 'Z').toISOString() : null,
          url: e.url, imageUrl: e.image?.url || null, categories: (e.categories || []).map(c => htmlToText(c.name)).concat(site.tags || []), perks: e.cost ? [e.cost] : [],
        });
      }
      if (!data.next_rest_url) break;
    }
    return out;
  },
};

export const ics = {
  name: 'iCal feed',
  async fetchEvents(feed) {
    const text = await getText(feed.url.replace(/^webcal:/, 'https:'), { headers: { Accept: 'text/calendar, text/plain, */*' } });
    return parseIcs(text, { horizonDays: feed.horizonDays || 75 }).map(e => ({
      source: `ics:${feed.id || new URL(feed.url.replace(/^webcal:/, 'https:')).host}`, sourceId: e.uid,
      name: e.name, organization: feed.organization || null, description: e.description, location: e.location,
      startsAt: e.startsAt, endsAt: e.endsAt, url: e.url || feed.link || null, imageUrl: null,
      categories: [...(e.categories || []), ...(feed.tags || [])], perks: [],
    }));
  },
};

export function buildEventTasks(cfg) {
  const ev = cfg.events || {};
  const t = [];
  if (ev.terplink?.enabled !== false) t.push({ key: 'terplink', label: 'TerpLink (student orgs)', connector: terplink, arg: ev.terplink || {}, full: true });
  if (umdCalendar.enabled()) t.push({ key: 'umd-calendar', label: 'calendar.umd.edu', connector: umdCalendar, arg: ev.umdCalendar || {}, full: true });
  for (const s of ev.wordpress || []) if (s.enabled !== false) t.push({ key: `tribe:${new URL(s.url).host}`, label: `${s.organization} (website)`, connector: tribe, arg: s, full: true });
  for (const f of ev.ics || []) if (f.enabled !== false) t.push({ key: `ics:${f.id || new URL(f.url.replace(/^webcal:/, 'https:')).host}`, label: `${f.organization} (calendar feed)`, connector: ics, arg: f, full: true });
  return t;
}
