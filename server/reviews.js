// TerpLaunch's own reviews: students who signed in write about a class and, if they like, the professor
// who taught it. Anonymous all the way down: nobody sees who wrote one, moderators included, and the
// database keeps only a keyed code for the writer (db.js authorKey), not the account. Signing in is
// what keeps it to one review per person. Limits keep it fair: one review per class + professor per person
// (edit it any time), a few a day, no links or contact details. Anyone can report a review; after a few
// reports it's hidden until a moderator keeps or removes it (admin page).

import express from 'express';
import { getDb, nowIso, parseJson, authorKey, reporterKey } from './db.js';
import { sessionUser, sameOrigin, onAccountDelete } from './auth.js';
import { rateLimit } from './ratelimit.js';

export const LIMITS = { perDay: 8, total: 80, minChars: 40, maxChars: 2000, hideAfterReports: 3 };
export const GRADES = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F', 'P', 'W'];
export const REPORT_REASONS = {
  personal: 'Personal attack, harassment or hate',
  private: 'Shares someone’s private information',
  false: 'False or about the wrong class or professor',
  spam: 'Spam or off-topic',
  other: 'Something else',
};
const COURSE = /^[A-Z]{4}\d{3}[A-Z]?$/;
const TERM = /^(Spring|Summer|Fall|Winter) (20\d\d)$/;

export class ReviewError extends Error { constructor(m, status = 400) { super(m); this.status = status; } }

/** The words people type, tidied: no stray spaces, at most one blank line in a row. */
export const tidy = s => String(s ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

const words = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** True when the text names its writer: their full name, or the name part of their email address. */
export function namesWriter(body, user = {}) {
  const text = ` ${words(body)} `;
  const full = words(user.name);
  const local = words(String(user.email || '').split('@')[0]);
  return [full, local].some(n => n.length >= 4 && /[a-z]/.test(n) && text.includes(` ${n} `));
}

/** What's wrong with a review's text, in words, or null. */
export function textProblem(body) {
  if (body.length < LIMITS.minChars) return `Write a little more (at least ${LIMITS.minChars} characters) so it helps someone choosing this class.`;
  if (body.length > LIMITS.maxChars) return `Keep it under ${LIMITS.maxChars} characters.`;
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(body)) return 'Leave out email addresses.';
  if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|edu|gov|ly|me|co)\b/i.test(body)) return 'Leave out links.';
  if (/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/.test(body)) return 'Leave out phone numbers.';
  if (/(.)\1{9,}/.test(body) || body.replace(/[^A-Za-z]/g, '').length < body.length * 0.4) return 'That doesn’t read like a review.';
  return null;
}

// Real classes and the people who taught them: Testudo's sections (any semester we have) and PlanetTerp's grade data.
export function courseKnown(id) {
  return !!getDb().prepare('SELECT 1 FROM courses WHERE id = ? LIMIT 1').get(id);
}
export function professorsOf(id) {
  const db = getDb();
  const names = new Set();
  for (const r of db.prepare('SELECT instructors_json FROM course_sections WHERE course_id = ?').all(id)) for (const n of parseJson(r.instructors_json, [])) if (n && !/^instructor: tba$/i.test(n)) names.add(n);
  const g = parseJson(db.prepare('SELECT summary_json FROM pt_grades WHERE course_id = ?').get(id)?.summary_json, null);
  for (const p of g?.professors || []) if (p.name) names.add(p.name);
  return [...names].filter(n => !/^(unknown|tba|staff|instructor:?\s*tba)$/i.test(n.trim())).sort((a, b) => a.localeCompare(b));
}

const shape = (r, me) => ({
  id: r.id, course: r.course_id, professor: r.professor || null, term: r.term || null,
  rating: r.rating, difficulty: r.difficulty ?? null, grade: r.grade || null, body: r.body,
  date: r.created_at.slice(0, 7), edited: r.updated_at !== r.created_at,
  mine: !!me && r.author === me,
  ...(me && r.author === me && r.status !== 'visible' ? { status: r.status } : {}),
});

const avg = list => (list.length ? Math.round((list.reduce((n, x) => n + x, 0) / list.length) * 10) / 10 : null);
function summarize(rows) {
  const d = rows.filter(r => r.difficulty != null).map(r => r.difficulty);
  return { count: rows.length, rating: avg(rows.map(r => r.rating)), difficulty: avg(d) };
}

/** Reviews of a class, or of a professor (across classes). Visible ones, plus your own whatever its state. */
export function listReviews({ course = '', professor = '', userId = null } = {}) {
  if (!course && !professor) throw new ReviewError('Ask for a class or a professor.');
  const where = [], args = [];
  if (course) { where.push('course_id = ?'); args.push(course); }
  if (professor) { where.push('professor = ?'); args.push(professor); }
  const me = userId ? authorKey(userId) : null;
  const rows = getDb().prepare(`SELECT * FROM reviews WHERE ${where.join(' AND ')} AND (status = 'visible' OR author = ?) ORDER BY created_at DESC LIMIT 300`).all(...args, me ?? '');
  const visible = rows.filter(r => r.status === 'visible');
  const byProf = {};
  for (const r of visible) if (r.professor) (byProf[r.professor] ??= []).push(r);
  return {
    items: rows.map(r => shape(r, me)),
    summary: summarize(visible),
    professors: Object.fromEntries(Object.entries(byProf).map(([n, l]) => [n, summarize(l)])),
  };
}

/** Counts and averages for a class and each of its professors, for the schedule page. */
export function reviewStats(courseIds) {
  if (!courseIds.length) return {};
  const rows = getDb().prepare(`SELECT course_id, professor, rating, difficulty FROM reviews WHERE status = 'visible' AND course_id IN (${courseIds.map(() => '?').join(',')})`).all(...courseIds);
  const out = {};
  for (const id of courseIds) {
    const mine = rows.filter(r => r.course_id === id);
    const profs = {};
    for (const r of mine) if (r.professor) (profs[r.professor] ??= []).push(r);
    out[id] = { ...summarize(mine), professors: Object.fromEntries(Object.entries(profs).map(([n, l]) => [n, summarize(l)])) };
  }
  return out;
}

export function saveReview(user, input = {}) {
  const course = String(input.course || '').toUpperCase().replace(/\s+/g, '');
  if (!COURSE.test(course) || !courseKnown(course)) throw new ReviewError('Pick a UMD class like CMSC131.');
  const professor = tidy(input.professor).slice(0, 80);
  if (professor && !professorsOf(course).includes(professor)) throw new ReviewError(`We don’t have ${professor} teaching ${course}. Pick a name from the list, or leave it blank.`);
  const term = tidy(input.term);
  if (term && !TERM.test(term)) throw new ReviewError('Pick the semester from the list.');
  if (term && +term.slice(-4) > new Date().getFullYear() + 1) throw new ReviewError('That semester hasn’t happened yet.');
  const rating = +input.rating;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ReviewError('Give it 1 to 5 stars.');
  const difficulty = input.difficulty == null || input.difficulty === '' ? null : +input.difficulty;
  if (difficulty != null && (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5)) throw new ReviewError('Difficulty is 1 to 5.');
  const grade = input.grade ? String(input.grade) : null;
  if (grade && !GRADES.includes(grade)) throw new ReviewError('Pick a grade from the list, or leave it blank.');
  if (input.agree !== true) throw new ReviewError('Please agree to the review guidelines.');
  const body = tidy(input.body);
  const bad = textProblem(body);
  if (bad) throw new ReviewError(bad);
  if (namesWriter(body, user)) throw new ReviewError('Leave out your own name. Reviews are anonymous, so don’t sign them.');

  const db = getDb();
  const me = authorKey(user.id);
  const existing = db.prepare('SELECT * FROM reviews WHERE author = ? AND course_id = ? AND professor = ?').get(me, course, professor);
  const now = nowIso();
  if (existing) {
    if (existing.status === 'removed') throw new ReviewError('A moderator removed your review of this class, so it can’t be changed.', 403);
    db.prepare('UPDATE reviews SET term = ?, rating = ?, difficulty = ?, grade = ?, body = ?, updated_at = ? WHERE id = ?').run(term || null, rating, difficulty, grade, body, now, existing.id);
    return { id: existing.id, updated: true };
  }
  const today = db.prepare('SELECT COUNT(*) n FROM reviews WHERE author = ? AND created_at > ?').get(me, new Date(Date.now() - 86_400_000).toISOString()).n;
  if (today >= LIMITS.perDay) throw new ReviewError(`That’s ${LIMITS.perDay} reviews today. Come back tomorrow for more.`, 429);
  const all = db.prepare('SELECT COUNT(*) n FROM reviews WHERE author = ?').get(me).n;
  if (all >= LIMITS.total) throw new ReviewError(`You’ve written ${LIMITS.total} reviews, the most one account can.`, 429);
  const r = db.prepare('INSERT INTO reviews (author, course_id, professor, term, rating, difficulty, grade, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(me, course, professor, term || null, rating, difficulty, grade, body, now, now);
  return { id: Number(r.lastInsertRowid), updated: false };
}

export function deleteReview(user, id) {
  const r = getDb().prepare(`DELETE FROM reviews WHERE id = ? AND author = ? AND status != 'removed'`).run(id, authorKey(user.id));
  if (!r.changes) throw new ReviewError('That review isn’t yours, or it’s gone.', 404);
  return { deleted: true };
}

/** `who`: { userId } when signed in, else { ip }. Only a keyed code for either is stored. */
export function reportReview({ id, who = {}, reason }) {
  if (!REPORT_REASONS[reason]) throw new ReviewError('Pick a reason.');
  const db = getDb();
  const r = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  if (!r || r.status === 'removed') throw new ReviewError('That review is gone.', 404);
  if (who.userId && r.author === authorKey(who.userId)) throw new ReviewError('That’s your own review. Edit or delete it instead.');
  const reporter = reporterKey(who);
  const added = db.prepare('INSERT OR IGNORE INTO review_reports (review_id, reporter, reason, created_at) VALUES (?, ?, ?, ?)').run(id, reporter, reason, nowIso()).changes;
  if (added) {
    const n = db.prepare('SELECT COUNT(*) n FROM review_reports WHERE review_id = ?').get(id).n;
    db.prepare(`UPDATE reviews SET reports = ?, status = CASE WHEN status = 'visible' AND ? >= ? THEN 'hidden' ELSE status END WHERE id = ?`).run(n, n, LIMITS.hideAfterReports, id);
  }
  return { reported: true };
}

// ---------------------------------------------------------------- moderators (admin page)
// Moderators never see who wrote a review either. They get a short writer code instead, the same for all of
// one person's reviews, so they can tell when one writer keeps breaking the rules.
export function moderationQueue() {
  const db = getDb();
  const rows = db.prepare(`SELECT * FROM reviews WHERE reports > 0 AND status != 'removed' ORDER BY status = 'hidden' DESC, reports DESC, updated_at DESC LIMIT 100`).all();
  const recent = db.prepare(`SELECT * FROM reviews ORDER BY created_at DESC LIMIT 30`).all();
  const reasons = id => db.prepare('SELECT reason, COUNT(*) n FROM review_reports WHERE review_id = ? GROUP BY reason').all(id).map(x => `${REPORT_REASONS[x.reason] || x.reason} (${x.n})`);
  const writer = a => {
    const n = db.prepare(`SELECT COUNT(*) n, SUM(status = 'removed') removed FROM reviews WHERE author = ?`).get(a);
    return { code: a.slice(0, 8), reviews: n.n, removed: n.removed || 0 };
  };
  const full = r => ({ ...shape(r, null), status: r.status, reports: r.reports, writer: writer(r.author), reasons: reasons(r.id), note: r.moderator_note || null });
  return { reported: rows.map(full), recent: recent.map(full), counts: db.prepare('SELECT status, COUNT(*) n FROM reviews GROUP BY status').all() };
}

export function moderate(id, action, note = '') {
  const db = getDb();
  if (action === 'keep') db.prepare(`UPDATE reviews SET status = 'visible', reports = 0, moderator_note = ? WHERE id = ?`).run(note || 'kept', id);
  else if (action === 'remove') db.prepare(`UPDATE reviews SET status = 'removed', moderator_note = ? WHERE id = ?`).run(note || 'removed', id);
  else throw new ReviewError('Unknown action.');
  if (action === 'keep') db.prepare('DELETE FROM review_reports WHERE review_id = ?').run(id);
  return { ok: true };
}

// ---------------------------------------------------------------- routes
export const reviewsRouter = express.Router();
const wrap = fn => (req, res) => Promise.resolve(fn(req, res)).catch(e => {
  if (e instanceof ReviewError) return res.status(e.status).json({ error: e.message });
  console.error(e);
  res.status(500).json({ error: 'Something went wrong on our side.' });
});
const signedIn = (req, res, next) => {
  const u = sessionUser(req, res);
  if (!u) return res.status(401).json({ error: 'Sign in to write a review. It keeps reviews fair: one per person.' });
  req.user = u;
  next();
};

reviewsRouter.get('/reviews', rateLimit('reviews', 300, 600_000), wrap(async (req, res) => {
  const course = String(req.query.course || '').toUpperCase().replace(/\s+/g, '');
  const professor = tidy(req.query.professor).slice(0, 80);
  if (course && !COURSE.test(course)) throw new ReviewError('Add a course code like CMSC131.');
  const u = sessionUser(req, res);
  res.json({
    ...listReviews({ course, professor, userId: u?.id }),
    professorsTaught: course ? professorsOf(course) : [],
    signedIn: !!u, limits: LIMITS, grades: GRADES, reasons: REPORT_REASONS,
  });
}));
reviewsRouter.post('/reviews', sameOrigin, rateLimit('review-write', 30, 3600_000), signedIn, wrap(async (req, res) => res.json(saveReview(req.user, req.body || {}))));
reviewsRouter.delete('/reviews/:id', sameOrigin, signedIn, wrap(async (req, res) => res.json(deleteReview(req.user, parseInt(req.params.id, 10)))));
reviewsRouter.post('/reviews/:id/report', sameOrigin, rateLimit('review-report', 20, 3600_000), wrap(async (req, res) => {
  const u = sessionUser(req, res);
  // Signed out, one report per address. Either way only a keyed code is stored, never the account or address.
  res.json(reportReview({ id: parseInt(req.params.id, 10), who: u ? { userId: u.id } : { ip: req.ip }, reason: String(req.body?.reason || '') }));
}));

// Deleting an account deletes its reviews and reports. Reviews don't point to the account, so the
// database can't do this by itself; the account's author code finds them.
onAccountDelete.push(userId => {
  const db = getDb();
  db.prepare('DELETE FROM reviews WHERE author = ?').run(authorKey(userId));
  db.prepare('DELETE FROM review_reports WHERE reporter = ?').run(reporterKey({ userId }));
});
