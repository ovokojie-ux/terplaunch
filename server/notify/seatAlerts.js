// "Tell me when a seat opens." A verified contact (email or text, same sign-up as reminders) watches a
// full section, or any section of a class. Every few minutes the scheduler asks Testudo once for all
// watched classes (one request covers up to 60) and sends one message per alert when a seat opens.
// After it sends, the alert stops; you can turn it on again from the schedule page.

import { getDb, nowIso } from '../db.js';
import { config } from '../config.js';
import { contactFromToken, deliver, UserError } from './reminders.js';
import { courseTerms, getCourse, liveSections } from '../data/testudo.js';

export const MAX_ALERTS = 25;          // watching at once, per person
const KEEP_DAYS = 150;                 // an alert nobody needed stops after this long
const TESTUDO = 'https://app.testudo.umd.edu/';

const label = term => courseTerms().find(t => t.term === term)?.label || term;

export function createSeatAlert({ token, term, courseId, section = '' }) {
  const c = contactFromToken(token);
  if (!c) throw new UserError('Verify your email or phone first.', 401);
  if (!courseTerms().some(t => t.term === term)) throw new UserError('We don’t have that semester.');
  const course = getCourse(courseId, term);
  if (!course) throw new UserError(`${courseId} isn’t offered in ${label(term)}.`, 404);
  const sec = section ? course.sections.find(s => s.section === section) : null;
  if (section && !sec) throw new UserError(`${courseId} has no section ${section}.`, 404);
  const open = sec ? sec.open : course.sections.reduce((n, s) => n + (s.open || 0), 0);
  if (open > 0) throw new UserError(`${sec ? `${courseId} ${section}` : courseId} has open seats right now. Register on Testudo before they go.`, 409);
  const db = getDb();
  const n = db.prepare(`SELECT COUNT(*) n FROM seat_alerts WHERE contact_id = ? AND status = 'watching'`).get(c.id).n;
  const had = db.prepare(`SELECT status FROM seat_alerts WHERE contact_id = ? AND term = ? AND course_id = ? AND section = ?`).get(c.id, term, course.id, section);
  if (n >= MAX_ALERTS && had?.status !== 'watching') throw new UserError(`You can watch up to ${MAX_ALERTS} sections at once. Turn one off first.`, 429);
  db.prepare(`INSERT INTO seat_alerts (contact_id, term, course_id, section, status, created_at) VALUES (?, ?, ?, ?, 'watching', ?)
    ON CONFLICT(contact_id, term, course_id, section) DO UPDATE SET status = 'watching', created_at = excluded.created_at, sent_at = NULL, error = NULL`)
    .run(c.id, term, course.id, section, nowIso());
  return { ok: true, channel: c.channel, alert: { term, course: course.id, section } };
}

export function listSeatAlerts(token) {
  const c = contactFromToken(token);
  if (!c) throw new UserError('Not verified.', 401);
  return getDb().prepare(`SELECT id, term, course_id AS course, section, status, created_at AS createdAt, sent_at AS sentAt FROM seat_alerts
    WHERE contact_id = ? AND (status = 'watching' OR (status = 'sent' AND sent_at > ?)) ORDER BY created_at DESC`)
    .all(c.id, new Date(Date.now() - 14 * 86_400_000).toISOString());
}

export function cancelSeatAlert(token, { id, term, course, section = '' }) {
  const c = contactFromToken(token);
  if (!c) throw new UserError('Not verified.', 401);
  const r = id
    ? getDb().prepare(`UPDATE seat_alerts SET status = 'cancelled' WHERE id = ? AND contact_id = ?`).run(id, c.id)
    : getDb().prepare(`UPDATE seat_alerts SET status = 'cancelled' WHERE contact_id = ? AND term = ? AND course_id = ? AND section = ?`).run(c.id, term, course, section);
  return { cancelled: r.changes };
}

function message(a, s, term) {
  const where = a.section ? `${a.course_id} section ${a.section}` : `${a.course_id} section ${s.section}`;
  const seats = `${s.open} of ${s.seats} seat${s.seats === 1 ? '' : 's'} open`;
  return {
    subject: `A seat opened: ${where}`,
    text: `A seat just opened in ${where} for ${label(term)} (${seats} when we checked).\nSeats go fast, so register now on Testudo: ${TESTUDO}\nThis alert is now off. Turn it on again from your schedule: ${config.publicUrl}/plan/schedule`,
    sms: `TerpLaunch: seat open in ${where} (${label(term)}), ${seats}. Register on Testudo: ${TESTUDO}`,
  };
}

/** Called by the scheduler. `fetchText` and `now` are for tests. */
export async function checkSeatAlerts({ fetchText, now: at, maxCourses = 120 } = {}) {
  const db = getDb();
  const terms = new Set(courseTerms().map(t => t.term));
  const old = new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString();
  db.prepare(`UPDATE seat_alerts SET status = 'expired' WHERE status = 'watching' AND created_at < ?`).run(old);
  const rows = db.prepare(`SELECT a.*, c.channel, c.address, c.unsubscribe_token, c.disabled FROM seat_alerts a JOIN contacts c ON c.id = a.contact_id
    WHERE a.status = 'watching' ORDER BY a.checked_at IS NOT NULL, a.checked_at`).all();
  let sent = 0, failed = 0;
  const byTerm = new Map();
  for (const a of rows) {
    if (a.disabled) { db.prepare(`UPDATE seat_alerts SET status = 'cancelled' WHERE id = ?`).run(a.id); continue; }
    if (!terms.has(a.term)) { db.prepare(`UPDATE seat_alerts SET status = 'expired' WHERE id = ?`).run(a.id); continue; }
    if (!byTerm.has(a.term)) byTerm.set(a.term, new Map());
    const courses = byTerm.get(a.term);
    if (!courses.has(a.course_id)) courses.set(a.course_id, []);
    courses.get(a.course_id).push(a);
  }
  for (const [term, courses] of byTerm) {
    const ids = [...courses.keys()].slice(0, maxCourses); // least recently checked first
    let live;
    try { live = await liveSections(term, ids, { ...(fetchText ? { fetchText } : {}), ...(at ? { now: at } : {}) }); }
    catch (e) { console.error('[seat-alerts] Testudo:', e.message); continue; }
    const now = nowIso();
    for (const id of ids) {
      const list = live[id]?.sections || [];
      for (const a of courses.get(id)) {
        db.prepare('UPDATE seat_alerts SET checked_at = ? WHERE id = ?').run(now, a.id);
        const s = a.section ? list.find(x => x.section === a.section && x.open > 0) : list.filter(x => x.open > 0).sort((x, y) => y.open - x.open)[0];
        if (!s) continue;
        try {
          await deliver(a, message(a, s, term));
          db.prepare(`UPDATE seat_alerts SET status = 'sent', sent_at = ? WHERE id = ?`).run(now, a.id);
          sent++;
        } catch (e) {
          db.prepare('UPDATE seat_alerts SET error = ? WHERE id = ?').run(String(e.message).slice(0, 300), a.id);
          failed++;
        }
      }
    }
  }
  return { watching: rows.length, sent, failed };
}
