// Opt-in reminders for events and application deadlines, delivered by email or SMS.
// Flow: start verification (code sent) → confirm code (returns a private manage token) →
// create reminders. Every message carries an unsubscribe link; SMS also honors STOP (Twilio).

import crypto from 'node:crypto';
import { getDb, nowIso, parseJson } from '../db.js';
import { config } from '../config.js';
import { sendEmail, sendSms } from './providers.js';
import { escapeHtml } from '../../shared/text.js';
import { easternIso } from '../events/time.js';
import { CAREER_FAIRS, FAIRS_SOURCE } from '../../shared/data/careerFairs.js';
import { datesBetween } from '../data/termDates.js';
import { appSecret } from '../security.js';

const TZ = 'America/New_York';
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const SECRET = () => appSecret('contact-codes');

export function normalizeAddress(channel, address = '') {
  const a = String(address).trim();
  if (channel === 'email') {
    const e = a.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e) || e.length > 200) throw new UserError('Enter a valid email address.');
    return e;
  }
  if (channel === 'sms') {
    const d = a.replace(/[^\d+]/g, '');
    const digits = d.replace(/^\+/, '');
    if (/^\d{10}$/.test(digits)) return '+1' + digits;
    if (/^1\d{10}$/.test(digits)) return '+' + digits;
    throw new UserError('Enter a 10-digit U.S. mobile number.');
  }
  throw new UserError('Unknown channel.');
}

export class UserError extends Error { constructor(m, status = 400) { super(m); this.status = status; } }

export function fmtWhen(iso) {
  return new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

export async function deliver(contact, { subject, text, sms }) {
  const unsub = `${config.publicUrl}/u/${contact.unsubscribe_token}`;
  if (contact.channel === 'email') {
    const html = `<div style="font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:560px;color:#1a1a1a">
      <p style="font-weight:700;color:#b5121b;margin:0 0 8px">TerpLaunch</p>
      ${text.split('\n').map(l => `<p style="margin:0 0 10px">${escapeHtml(l).replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')}</p>`).join('')}
      <hr style="border:none;border-top:1px solid #ddd;margin:16px 0"><p style="font-size:12px;color:#666">You asked TerpLaunch (an unofficial student-built hub, not affiliated with UMD) for this reminder. <a href="${unsub}">Unsubscribe from all reminders</a>.</p></div>`;
    return sendEmail({ to: contact.address, subject, text: `${text}\n\n—\nUnsubscribe: ${unsub}`, html });
  }
  return sendSms({ to: contact.address, body: `${sms || text}\nStop: ${unsub} or reply STOP` });
}

// ------------------------------------------------------------------ verification
const recentStarts = new Map(); // address -> [timestamps]

export async function startVerification({ channel, address, consent }) {
  if (!consent) throw new UserError('Please confirm you agree to receive reminder messages.');
  const addr = normalizeAddress(channel, address);
  const key = `${channel}:${addr}`;
  const hits = (recentStarts.get(key) || []).filter(t => Date.now() - t < 3600_000);
  if (hits.length >= 4) throw new UserError('Too many codes requested. Try again in an hour.', 429);
  recentStarts.set(key, [...hits, Date.now()]);

  const db = getDb();
  let c = db.prepare('SELECT * FROM contacts WHERE channel = ? AND address = ?').get(channel, addr);
  if (!c) {
    db.prepare('INSERT INTO contacts (channel, address, unsubscribe_token, created_at) VALUES (?, ?, ?, ?)')
      .run(channel, addr, crypto.randomBytes(18).toString('base64url'), nowIso());
    c = db.prepare('SELECT * FROM contacts WHERE channel = ? AND address = ?').get(channel, addr);
  }
  const code = String(crypto.randomInt(100000, 1000000));
  db.prepare('UPDATE contacts SET code_hash = ?, code_expires_at = ?, code_attempts = 0, consent_at = ?, disabled = 0 WHERE id = ?')
    .run(sha(`${code}:${c.id}:${SECRET()}`), new Date(Date.now() + 10 * 60_000).toISOString(), nowIso(), c.id);
  await deliver(c, {
    subject: `Your TerpLaunch code: ${code}`,
    text: `Your TerpLaunch verification code is ${code}. It expires in 10 minutes. If you didn’t request this, ignore this message.`,
    sms: `TerpLaunch code: ${code} (expires in 10 min). Msg&data rates may apply.`,
  });
  return { contactId: c.id, channel, masked: channel === 'email' ? addr.replace(/^(.).*(@.*)$/, '$1•••$2') : addr.replace(/^(\+1)(\d{3})\d{4}(\d{3})$/, '$1 ($2) •••-•$3') };
}

export function confirmVerification({ contactId, code }) {
  const db = getDb();
  const c = db.prepare('SELECT * FROM contacts WHERE id = ?').get(contactId);
  if (!c || !c.code_hash) throw new UserError('Request a new code.');
  if (c.code_attempts >= 5) throw new UserError('Too many attempts. Request a new code.', 429);
  if (new Date(c.code_expires_at).getTime() < Date.now()) throw new UserError('That code expired. Request a new one.');
  db.prepare('UPDATE contacts SET code_attempts = code_attempts + 1 WHERE id = ?').run(c.id);
  const ok = crypto.timingSafeEqual(Buffer.from(sha(`${String(code).trim()}:${c.id}:${SECRET()}`)), Buffer.from(c.code_hash));
  if (!ok) throw new UserError('That code is not correct.');
  const token = crypto.randomBytes(24).toString('base64url');
  db.prepare('UPDATE contacts SET verified = 1, code_hash = NULL, token_hash = ? WHERE id = ?').run(sha(token), c.id);
  return { token, channel: c.channel };
}

export function contactFromToken(token) {
  if (!token) return null;
  const c = getDb().prepare('SELECT * FROM contacts WHERE token_hash = ? AND verified = 1 AND disabled = 0').get(sha(token));
  return c || null;
}

// ------------------------------------------------------------------ reminders CRUD
function itemInfo(kind, itemId, extra) {
  const db = getDb();
  if (kind === 'event') {
    const e = db.prepare('SELECT * FROM events WHERE id = ?').get(itemId);
    if (!e || e.status !== 'active') throw new UserError('That event is not available.', 404);
    return { title: e.name, url: e.url, time: e.starts_at, location: e.location, org: e.organization };
  }
  if (kind === 'job') {
    const j = db.prepare('SELECT * FROM jobs WHERE id = ?').get(itemId);
    if (!j || j.status !== 'active') throw new UserError('That job is not available.', 404);
    const a = parseJson(j.analysis_json, {});
    if (!a.deadline) throw new UserError('This job has no published deadline. Save it to your tracker instead.');
    // Deadline reminders target 9:00 AM Eastern on the deadline day.
    return { title: `${j.title} at ${j.company}`, url: `${config.publicUrl}/launch/jobs/${encodeURIComponent(j.id)}`, time: easternIso(a.deadline, '09:00') };
  }
  // Milestones (S4): a UMD career fair, a registrar date, or a date of your own. These remind you at 8 a.m.
  // College Park time, on the day or a set number of days before.
  if (kind === 'fair') {
    const f = CAREER_FAIRS.find(x => x.id === itemId);
    if (!f?.start) throw new UserError('That fair isn’t dated yet.', 404);
    return { title: f.name, url: FAIRS_SOURCE.url, time: easternIso(f.start, '08:00'), location: f.place };
  }
  if (kind === 'term') {
    const [from, ...rest] = String(itemId).split('|');
    const name = rest.join('|');
    const d = /^\d{4}-\d{2}-\d{2}$/.test(from) ? datesBetween(from, from).items.find(x => x.from === from && x.name === name) : null;
    if (!d) throw new UserError('That UMD date isn’t on the registrar’s calendar.', 404);
    return { title: `${d.name} (${d.label})`, url: d.source, time: easternIso(d.from, '08:00') };
  }
  if (kind === 'milestone') {
    const m = cleanMilestone(extra);
    return { title: m.title, url: `${config.publicUrl}${m.path}`, time: easternIso(m.date, '08:00') };
  }
  throw new UserError('Unknown reminder type.');
}

/** Your own milestone: a short title, a day within the next year, and a page on this site to open. */
export function cleanMilestone({ title, date, path } = {}) {
  const t = String(title || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!t) throw new UserError('Give the date a name.');
  const day = String(date || '');
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
  const max = new Date(Date.parse(`${today}T12:00:00Z`) + 366 * 86400000).toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) || day < today || day > max) throw new UserError('Pick a day between today and a year from now.');
  const pth = /^\/[A-Za-z0-9/_\-?=&.%]{0,200}$/.test(String(path || '')) && !String(path).startsWith('//') ? String(path) : '/me/reminders';
  return { title: t, date: day, path: pth };
}

// When each kind can remind you, in minutes before its time.
export const OFFSETS = {
  event: [10080, 1440, 180, 60, 30],
  job: [10080, 4320, 1440],
  // fairs, UMD dates and your own: 2 weeks, 1 week, 3 days and 1 day before, and that morning
  fair: [20160, 10080, 4320, 1440, 0], term: [20160, 10080, 4320, 1440, 0], milestone: [20160, 10080, 4320, 1440, 0],
};
const DEFAULT_OFFSET = { event: 1440, job: 4320, fair: 1440, term: 1440, milestone: 1440 };

export function createReminders({ token, kind, itemId, offsets, extra }) {
  const c = contactFromToken(token);
  if (!c) throw new UserError('Verify your email or phone first.', 401);
  if (!OFFSETS[kind]) throw new UserError('Unknown reminder type.');
  if (typeof itemId !== 'string' || !itemId || itemId.length > 200) throw new UserError('Unknown item.');
  if (kind === 'milestone' && !/^[a-z0-9-]{1,40}$/.test(itemId)) throw new UserError('Unknown item.');
  const info = itemInfo(kind, itemId, extra);
  const allowed = OFFSETS[kind];
  const list = [...new Set((offsets || [DEFAULT_OFFSET[kind]]).map(Number))].filter(o => allowed.includes(o));
  if (!list.length) throw new UserError('Pick when to be reminded.');
  const db = getDb();
  const created = [];
  for (const off of list) {
    const sendAt = new Date(new Date(info.time).getTime() - off * 60_000);
    if (sendAt.getTime() < Date.now() - 60_000) continue;
    db.prepare(`INSERT INTO reminders (contact_id, kind, item_id, item_title, item_url, item_time, offset_minutes, send_at, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?)
      ON CONFLICT(contact_id, kind, item_id, offset_minutes) DO UPDATE SET status = 'scheduled', send_at = excluded.send_at, item_time = excluded.item_time, item_title = excluded.item_title, item_url = excluded.item_url, attempts = 0, error = NULL`)
      .run(c.id, kind, itemId, info.title, info.url, info.time, off, sendAt.toISOString(), nowIso());
    created.push({ offsetMinutes: off, sendAt: sendAt.toISOString() });
  }
  if (!created.length) throw new UserError('Those reminder times have already passed.');
  return { created, channel: c.channel };
}

export function listReminders(token) {
  const c = contactFromToken(token);
  if (!c) throw new UserError('Not verified.', 401);
  return getDb().prepare(`SELECT id, kind, item_id, item_title, item_url, item_time, offset_minutes, send_at, status FROM reminders WHERE contact_id = ? AND status IN ('scheduled','sent') ORDER BY send_at`).all(c.id);
}

export function cancelReminder(token, id) {
  const c = contactFromToken(token);
  if (!c) throw new UserError('Not verified.', 401);
  const r = getDb().prepare(`UPDATE reminders SET status = 'cancelled' WHERE id = ? AND contact_id = ?`).run(id, c.id);
  return { cancelled: r.changes };
}

export function unsubscribe(unsubToken) {
  const db = getDb();
  const c = db.prepare('SELECT * FROM contacts WHERE unsubscribe_token = ?').get(unsubToken);
  if (!c) return false;
  db.prepare('UPDATE contacts SET disabled = 1, token_hash = NULL WHERE id = ?').run(c.id);
  db.prepare(`UPDATE reminders SET status = 'cancelled' WHERE contact_id = ? AND status = 'scheduled'`).run(c.id);
  db.prepare(`UPDATE seat_alerts SET status = 'cancelled' WHERE contact_id = ? AND status = 'watching'`).run(c.id);
  return true;
}

// ------------------------------------------------------------------ dispatch
function messageFor(r, extra = {}) {
  const when = fmtWhen(r.item_time);
  if (r.kind === 'event') {
    return {
      subject: `Reminder: ${r.item_title} — ${when}`,
      text: `Reminder: “${r.item_title}” starts ${when}${extra.location ? ' at ' + extra.location : ''}.${extra.org ? '\nHosted by ' + extra.org + '.' : ''}\nDetails: ${r.item_url || config.publicUrl}`,
      sms: `TerpLaunch: “${r.item_title.slice(0, 80)}” starts ${when}${extra.location ? ' @ ' + extra.location.slice(0, 50) : ''}. ${r.item_url || ''}`,
    };
  }
  if (r.kind === 'fair' || r.kind === 'term' || r.kind === 'milestone') {
    const day = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(r.item_time));
    const soon = r.offset_minutes === 0 ? 'today' : `on ${day}`;
    const head = r.kind === 'fair' ? `“${r.item_title}” is ${soon}${extra.hours ? `, ${extra.hours}` : ''}${extra.location ? `, at ${extra.location}` : ''}.`
      : r.kind === 'term' ? `UMD date: ${r.item_title} is ${soon}.` : `${r.item_title}: ${soon}.`;
    const link = r.kind === 'fair' ? `Details from the University Career Center: ${r.item_url}` : r.kind === 'term' ? `From the registrar’s calendar: ${r.item_url}` : `Open TerpLaunch: ${r.item_url}`;
    return { subject: `${r.kind === 'term' ? 'UMD date' : 'Reminder'}: ${r.item_title} — ${r.offset_minutes === 0 ? 'today' : day}`, text: `${head}\n${link}`, sms: `TerpLaunch: ${head.slice(0, 120)} ${r.item_url}` };
  }
  return {
    subject: `Deadline reminder: ${r.item_title}`,
    text: `The application for ${r.item_title} closes ${new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(r.item_time))}.\nReview and apply: ${r.item_url}`,
    sms: `TerpLaunch: application for ${r.item_title.slice(0, 90)} closes ${when.split(',').slice(0, 2).join(',')}. ${r.item_url}`,
  };
}

export async function dispatchDue({ limit = 100 } = {}) {
  const db = getDb();
  const due = db.prepare(`SELECT r.*, c.channel, c.address, c.unsubscribe_token, c.disabled FROM reminders r JOIN contacts c ON c.id = r.contact_id
    WHERE r.status = 'scheduled' AND r.send_at <= ? ORDER BY r.send_at LIMIT ?`).all(nowIso(), limit);
  let sent = 0, failed = 0;
  for (const r of due) {
    if (r.disabled) { db.prepare(`UPDATE reminders SET status = 'cancelled' WHERE id = ?`).run(r.id); continue; }
    let extra = {};
    if (r.kind === 'event') {
      const e = db.prepare('SELECT * FROM events WHERE id = ?').get(r.item_id);
      if (!e || e.status !== 'active') { db.prepare(`UPDATE reminders SET status = 'cancelled', error = 'event no longer listed' WHERE id = ?`).run(r.id); continue; }
      extra = { location: e.location, org: e.organization };
    } else if (r.kind === 'fair') {
      // The Career Center can move or drop a fair; we only remind for the date we still have.
      const f = CAREER_FAIRS.find(x => x.id === r.item_id);
      if (!f?.start || easternIso(f.start, '08:00') !== r.item_time) { db.prepare(`UPDATE reminders SET status = 'cancelled', error = 'fair moved or removed' WHERE id = ?`).run(r.id); continue; }
      const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'a.m.' : 'p.m.'}`; };
      extra = { location: f.place, hours: f.from && f.to ? `${clock(f.from)} to ${clock(f.to)}` : '' };
    } else if (r.kind === 'term' || r.kind === 'milestone') {
      // Registrar dates and your own dates have nothing to re-check.
    } else {
      const j = db.prepare('SELECT status FROM jobs WHERE id = ?').get(r.item_id);
      if (!j || j.status !== 'active') { db.prepare(`UPDATE reminders SET status = 'cancelled', error = 'job closed' WHERE id = ?`).run(r.id); continue; }
    }
    try {
      await deliver(r, messageFor(r, extra));
      db.prepare(`UPDATE reminders SET status = 'sent', sent_at = ?, attempts = attempts + 1 WHERE id = ?`).run(nowIso(), r.id);
      sent++;
    } catch (e) {
      const attempts = r.attempts + 1;
      db.prepare(`UPDATE reminders SET attempts = ?, error = ?, status = ?, send_at = ? WHERE id = ?`)
        .run(attempts, e.message.slice(0, 300), attempts >= 3 ? 'failed' : 'scheduled', new Date(Date.now() + 5 * 60_000 * attempts).toISOString(), r.id);
      failed++;
    }
  }
  return { sent, failed, due: due.length };
}

/** A job closed early: tell anyone with a pending deadline reminder, then cancel those reminders. */
export async function onJobClosed(jobId) {
  const db = getDb();
  const rows = db.prepare(`SELECT r.*, c.channel, c.address, c.unsubscribe_token, c.disabled FROM reminders r JOIN contacts c ON c.id = r.contact_id
    WHERE r.kind = 'job' AND r.item_id = ? AND r.status = 'scheduled'`).all(jobId);
  const notified = new Set();
  for (const r of rows) {
    db.prepare(`UPDATE reminders SET status = 'cancelled', error = 'job closed early' WHERE id = ?`).run(r.id);
    if (r.disabled || notified.has(r.contact_id)) continue;
    notified.add(r.contact_id);
    await deliver(r, { subject: `Closed early: ${r.item_title}`, text: `Heads up — ${r.item_title} is no longer accepting applications, so we cancelled your deadline reminder.\nBrowse similar roles: ${config.publicUrl}`, sms: `TerpLaunch: ${r.item_title.slice(0, 100)} closed early. Reminder cancelled.` }).catch(() => {});
  }
}

/** Event time changed or event was removed: reschedule or cancel reminders (and tell people). */
export async function onEventChanged(eventId, { startsAt = null, removed = false } = {}) {
  const db = getDb();
  const rows = db.prepare(`SELECT r.*, c.channel, c.address, c.unsubscribe_token, c.disabled FROM reminders r JOIN contacts c ON c.id = r.contact_id
    WHERE r.kind = 'event' AND r.item_id = ? AND r.status = 'scheduled'`).all(eventId);
  const notified = new Set();
  for (const r of rows) {
    if (removed) db.prepare(`UPDATE reminders SET status = 'cancelled', error = 'event removed' WHERE id = ?`).run(r.id);
    else db.prepare(`UPDATE reminders SET item_time = ?, send_at = ? WHERE id = ?`).run(startsAt, new Date(new Date(startsAt).getTime() - r.offset_minutes * 60_000).toISOString(), r.id);
    if (r.disabled || notified.has(r.contact_id)) continue;
    notified.add(r.contact_id);
    const text = removed ? `“${r.item_title}” is no longer listed by its organizer (it may be cancelled). We cancelled your reminder.` : `“${r.item_title}” moved to ${fmtWhen(startsAt)}. Your reminder was updated.`;
    await deliver(r, { subject: removed ? `Event removed: ${r.item_title}` : `Time changed: ${r.item_title}`, text, sms: `TerpLaunch: ${text}` }).catch(() => {});
  }
}
