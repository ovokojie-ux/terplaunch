// Event ingestion: fetch from every UMD source → tag → merge duplicates across sources → store.
// Detects time changes and removals so reminders stay accurate.

import { getDb, nowIso, parseJson, tx } from '../db.js';
import { loadSourcesConfig } from '../config.js';
import { buildEventTasks } from './sources.js';
import { hashString, normalizeWhitespace } from '../../shared/text.js';
import { onEventChanged } from '../notify/reminders.js';

const TAGS = [
  ['career', /\b(career|job|internship|resume|résumé|interview|recruit|employer|hiring|info(?:rmation)? session|coffee chat|alumni panel|industry night|career fair|job fair|linkedin|handshake)\b/i],
  ['networking', /\b(networking|meet (?:the|and greet)|mixer|alumni|mentor(?:ship|ing)?|panel)\b/i],
  ['workshop', /\b(workshop|bootcamp|training|tutorial|crash course|learn (?:how|to)|skill[- ]?building|certification)\b/i],
  ['hackathon', /\b(hackathon|hack night|bitcamp|technica|ctf|capture the flag|game jam|datathon|case competition|pitch competition)\b/i],
  ['tech', /\b(coding|programming|software|python|data science|machine learning|\bai\b|cyber|robotics|engineering|computer)\b/i],
  ['research', /\b(research|lab tour|symposium|seminar|colloquium|lecture|talk|poster session)\b/i],
  ['service', /\b(volunteer|service|community|fundrais|donation|philanthrop)\b/i],
  ['social', /\b(social|game night|mixer|party|movie|trivia|karaoke|hangout|celebration)\b/i],
  ['cultural', /\b(cultur|heritage|diwali|lunar new year|hispanic|latinx|black history|asian american|international)\b/i],
  ['wellness', /\b(wellness|mental health|yoga|meditation|mindful|stress)\b/i],
  ['arts', /\b(concert|performance|theat(?:er|re)|dance|art show|exhibit|gallery|film screening)\b/i],
];

export function tagEvent(e) {
  const text = `${e.name} ${e.organization || ''} ${(e.categories || []).join(' ')} ${(e.description || '').slice(0, 1500)}`;
  const tags = TAGS.filter(([, re]) => re.test(text)).map(([t]) => t);
  if ((e.perks || []).some(p => /food/i.test(p)) || /\b(free food|pizza|refreshments|snacks|lunch provided|dinner provided)\b/i.test(text)) tags.push('free-food');
  return [...new Set(tags)];
}

export function eventDedupeKey(e) {
  const name = normalizeWhitespace(String(e.name).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ')).replace(/\b(the|a|an|and|of|with|w)\b/g, '').replace(/\s+/g, ' ').trim();
  const slot = Math.round(new Date(e.startsAt).getTime() / (30 * 60000));
  return `${name}|${slot}`;
}

export function upsertEvent(e, { now = nowIso(), demo = false } = {}) {
  const db = getDb();
  const src = db.prepare('SELECT * FROM event_sources WHERE source = ? AND source_id = ?').get(e.source, e.sourceId);
  const key = eventDedupeKey(e);
  const tags = tagEvent(e);
  if (src) {
    const cur = db.prepare('SELECT * FROM events WHERE id = ?').get(src.event_id);
    db.prepare('UPDATE event_sources SET last_seen_at = ?, status = ?, url = ? WHERE id = ?').run(now, 'active', e.url, src.id);
    if (cur) {
      const moved = Math.abs(new Date(cur.starts_at) - new Date(e.startsAt)) > 60000;
      db.prepare(`UPDATE events SET name = ?, organization = COALESCE(?, organization), description = CASE WHEN length(?) > length(COALESCE(description,'')) THEN ? ELSE description END,
        starts_at = ?, ends_at = ?, location = COALESCE(NULLIF(?, ''), location), url = COALESCE(url, ?), image_url = COALESCE(image_url, ?), categories_json = ?, perks_json = ?, tags_json = ?, dedupe_key = ?,
        last_seen_at = ?, updated_at = ?, status = 'active' WHERE id = ?`)
        .run(e.name, e.organization, e.description || '', e.description || '', e.startsAt, e.endsAt, e.location || '', e.url, e.imageUrl, JSON.stringify(e.categories || []), JSON.stringify(e.perks || []), JSON.stringify(tags), key, now, now, cur.id);
      if (moved) onEventChanged(cur.id, { startsAt: e.startsAt }).catch(() => {});
      return 'updated';
    }
  }
  const dup = db.prepare(`SELECT * FROM events WHERE dedupe_key = ? AND status = 'active'`).get(key);
  if (dup) {
    db.prepare('INSERT OR IGNORE INTO event_sources (event_id, source, source_id, url, first_seen_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)').run(dup.id, e.source, e.sourceId, e.url, now, now);
    db.prepare(`UPDATE events SET last_seen_at = ?, location = COALESCE(NULLIF(location,''), ?), image_url = COALESCE(image_url, ?), description = CASE WHEN length(?) > length(COALESCE(description,'')) THEN ? ELSE description END WHERE id = ?`)
      .run(now, e.location || null, e.imageUrl, e.description || '', e.description || '', dup.id);
    return 'merged';
  }
  const id = 'e_' + hashString(`${e.source}:${e.sourceId}`);
  db.prepare(`INSERT OR REPLACE INTO events (id, dedupe_key, name, organization, description, starts_at, ends_at, location, url, image_url, categories_json, perks_json, tags_json, first_seen_at, last_seen_at, updated_at, status, demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`)
    .run(id, key, e.name, e.organization, e.description || '', e.startsAt, e.endsAt, e.location || '', e.url, e.imageUrl, JSON.stringify(e.categories || []), JSON.stringify(e.perks || []), JSON.stringify(tags), now, now, now, demo ? 1 : 0);
  db.prepare('INSERT OR IGNORE INTO event_sources (event_id, source, source_id, url, first_seen_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)').run(id, e.source, e.sourceId, e.url, now, now);
  return 'created';
}

function retireMissing(sourcePrefix, runStartedAt) {
  const db = getDb();
  // Only future events: past events simply age out of the feed.
  const missing = db.prepare(`SELECT es.id, es.event_id FROM event_sources es JOIN events ev ON ev.id = es.event_id
    WHERE es.source = ? AND es.status = 'active' AND es.last_seen_at < ? AND ev.starts_at > ?`).all(sourcePrefix, runStartedAt, nowIso());
  let removed = 0;
  for (const m of missing) {
    db.prepare(`UPDATE event_sources SET status = 'gone' WHERE id = ?`).run(m.id);
    const live = db.prepare(`SELECT COUNT(*) n FROM event_sources WHERE event_id = ? AND status = 'active'`).get(m.event_id).n;
    if (!live) {
      db.prepare(`UPDATE events SET status = 'gone', updated_at = ? WHERE id = ?`).run(nowIso(), m.event_id);
      onEventChanged(m.event_id, { removed: true }).catch(() => {});
      removed++;
    }
  }
  return removed;
}

export async function runEventIngest({ log = console.log } = {}) {
  const db = getDb();
  const tasks = buildEventTasks(loadSourcesConfig());
  const out = [];
  for (const task of tasks) {
    const startedAt = nowIso();
    const run = db.prepare(`INSERT INTO source_runs (source, kind, started_at) VALUES (?, 'events', ?)`).run(task.key, startedAt);
    const st = { fetched: 0, created: 0, merged: 0, updated: 0, removed: 0 };
    try {
      const events = await task.connector.fetchEvents(task.arg);
      st.fetched = events.length;
      tx(() => {
        for (const e of events) {
          if (!e.name || !e.startsAt || isNaN(new Date(e.startsAt))) continue;
          st[upsertEvent(e)]++;
        }
        if (task.full) st.removed = retireMissing(task.key, startedAt);
      });
      db.prepare(`UPDATE source_runs SET finished_at = ?, ok = 1, fetched = ?, created = ?, merged = ?, closed = ? WHERE id = ?`).run(nowIso(), st.fetched, st.created, st.merged + st.updated, st.removed, run.lastInsertRowid);
      log(`✓ ${task.label}: ${st.fetched} events (${st.created} new, ${st.merged} merged duplicates, ${st.removed} removed)`);
    } catch (e) {
      db.prepare(`UPDATE source_runs SET finished_at = ?, ok = 0, error = ? WHERE id = ?`).run(nowIso(), String(e.message).slice(0, 500), run.lastInsertRowid);
      log(`✗ ${task.label}: ${e.message}`);
    }
    out.push({ key: task.key, label: task.label, ...st });
  }
  return out;
}

export function eventFromDb(r) {
  const db = getDb();
  const sources = db.prepare(`SELECT source, url, status FROM event_sources WHERE event_id = ?`).all(r.id);
  return {
    id: r.id, name: r.name, organization: r.organization, description: r.description, startsAt: r.starts_at, endsAt: r.ends_at,
    location: r.location, url: r.url, imageUrl: r.image_url, categories: parseJson(r.categories_json, []), perks: parseJson(r.perks_json, []),
    tags: parseJson(r.tags_json, []), status: r.status, demo: !!r.demo, lastSeenAt: r.last_seen_at,
    sources: sources.map(s => ({ source: s.source.split(':')[0], url: s.url, status: s.status })),
  };
}
