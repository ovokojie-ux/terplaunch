// "Am I on track?" (L4): a check-in built only from what you've done on this site: your dream job, resume
// check, readiness, tracker, 90-day plan and reminders. Each line says Done, Update it or Not started, why,
// and where to go. A saved check-in lets the next one say what changed. Pure; used by the page and tests.
import { planWeeks, planProgress } from './searchPlan.js';

const DAY = 86400000;
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const short = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });

/** Your applications, by stage, from the tracker. */
export function trackerCounts(tracker = {}) {
  const all = Object.values(tracker);
  const n = k => all.filter(t => t.stage === k).length;
  return { saved: n('saved'), applied: n('applied') + n('interviewing') + n('offer'), interviewing: n('interviewing'), offer: n('offer'), total: all.length };
}

/** Saved jobs (not applied yet) whose deadline is within `days` days. */
export const closingSoon = (tracker = {}, today, days = 14) =>
  Object.values(tracker).filter(t => t.stage === 'saved' && t.deadline && t.deadline >= today && daysBetween(today, t.deadline) <= days)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

/**
 * The check-in. `s`: { today, dream: {code,title}|null, resume: {score, at, target}|null, readiness: [{d, score}],
 * tracker, plan: {start, goal}|null, reminders: number scheduled | null (unknown), contact: bool }.
 */
export function checkIn(s) {
  const today = s.today;
  const rows = [];
  const add = (id, label, status, text, href, link) => rows.push({ id, label, status, text, href, link });

  if (!s.dream) add('dream', 'Dream job', 'todo', 'Not picked yet. Readiness, deadlines and the plan all follow it.', '/plan/dream-job', 'Pick one');
  else add('dream', 'Dream job', 'done', s.dream.title, '/plan/dream-job', 'Change it');

  const planStart = s.plan?.start || null;
  if (!s.resume) add('resume', 'Resume', 'todo', 'Not checked yet.', '/plan/resume', 'Check it');
  else {
    const on = String(s.resume.at || '').slice(0, 10);
    const old = planStart ? on < planStart : on && daysBetween(on, today) > 90;
    const other = s.dream && s.resume.target && s.resume.target !== s.dream.title;
    const text = `Scored ${s.resume.score} out of 100 on ${short(on)}${other ? `, against ${s.resume.target}, not your dream job` : ''}.`;
    add('resume', 'Resume', old || other ? 'update' : 'done', old ? `${text} That was before ${planStart ? 'this 90-day plan started' : 'the last 90 days'}.` : text, '/plan/resume', old || other ? 'Check it again' : 'See it');
  }

  const log = s.readiness || [];
  if (!s.dream) add('ready', 'Readiness', 'todo', 'Pick a dream job first.', '/plan/readiness', 'How ready am I?');
  else if (!log.length) add('ready', 'Readiness', 'todo', `Not measured for ${s.dream.title} yet.`, '/plan/readiness', 'Measure it');
  else {
    const first = log[0], last = log.at(-1);
    const change = last.score - first.score;
    const text = `${last.score}% on ${short(last.d)}${log.length > 1 && first.d !== last.d ? `, ${change > 0 ? 'up' : change < 0 ? 'down' : 'the same as'} ${change ? `from ${first.score}%` : `${first.score}%`} on ${short(first.d)}` : ''}.`;
    add('ready', 'Readiness', daysBetween(last.d, today) > 30 ? 'update' : 'done', daysBetween(last.d, today) > 30 ? `${text} Your skills may have changed since.` : text, '/plan/readiness', 'See it');
  }

  const c = trackerCounts(s.tracker);
  const soon = closingSoon(s.tracker, today);
  if (!c.total) add('apps', 'Applications', 'todo', 'Nothing in your tracker yet.', '/launch/jobs', 'Find jobs');
  else add('apps', 'Applications', soon.length ? 'update' : 'done',
    `${plural(c.applied, 'application')}${c.interviewing ? `, ${c.interviewing} interviewing` : ''}${c.offer ? `, ${plural(c.offer, 'offer')}` : ''}; ${c.saved} saved.${soon.length ? ` ${plural(soon.length, 'saved job')} close${soon.length === 1 ? 's' : ''} in the next 14 days: ${soon.slice(0, 2).map(t => `${t.title} (${short(t.deadline)})`).join(', ')}${soon.length > 2 ? ' and more' : ''}.` : ''}`,
    '/launch/tracker', 'Open the tracker');

  let adjust = null;
  if (!s.plan) add('plan', '90-day plan', 'todo', 'Not started.', '/launch/plan', 'Start it');
  else {
    const weeks = planWeeks(s.plan.start);
    const p = planProgress(weeks, today, s.tracker, s.plan.goal);
    if (p.week === 0) add('plan', '90-day plan', 'done', `Starts ${short(weeks[0].from)}.`, '/launch/plan', 'See it');
    else if (p.week > weeks.length) add('plan', '90-day plan', 'update', `Ended ${short(weeks.at(-1).to)} with ${plural(p.total, 'application')}.`, '/launch/plan', 'Start a new one');
    else if (!s.plan.goal) add('plan', '90-day plan', 'done', `Week ${p.week} of 13: ${plural(p.total, 'application')} so far. No weekly number set.`, '/launch/plan', 'See it');
    else {
      add('plan', '90-day plan', p.short ? 'update' : 'done', `Week ${p.week} of 13: ${p.total} of the ${p.aim} you aimed for by this week${p.short ? `, ${p.short} short` : ''}.`, '/launch/plan', 'See it');
      // Adjusting the plan: after two finished weeks, offer the weekly number you've actually been doing.
      const finished = p.counts.slice(0, p.week - 1);
      if (finished.length >= 2) {
        const avg = Math.round(finished.reduce((a, b) => a + b, 0) / finished.length);
        if (avg !== s.plan.goal) adjust = { from: s.plan.goal, to: Math.max(1, avg), weeks: finished.length, average: finished.reduce((a, b) => a + b, 0) / finished.length };
      }
    }
  }

  const dated = Object.values(s.tracker || {}).filter(t => t.deadline && t.deadline >= today && t.stage === 'saved').length;
  if (s.reminders == null && !s.contact) add('remind', 'Reminders', dated ? 'todo' : 'done', dated ? `None set. ${plural(dated, 'saved job')} ${dated === 1 ? 'has' : 'have'} a deadline ahead.` : 'Nothing dated to remind you about yet.', '/me/reminders', 'Set them up');
  else add('remind', 'Reminders', s.reminders || !dated ? 'done' : 'todo', s.reminders ? `${plural(s.reminders, 'email')} scheduled.` : dated ? `None scheduled. ${plural(dated, 'saved job')} ${dated === 1 ? 'has' : 'have'} a deadline ahead.` : 'None scheduled.', '/me/reminders', 'See them');

  return { rows, done: rows.filter(r => r.status === 'done').length, total: rows.length, adjust };
}

/** What a check-in saves, to compare with the next one. */
export function snapshot(s) {
  const c = trackerCounts(s.tracker);
  return { d: s.today, dream: s.dream?.code || null, readiness: s.readiness?.at(-1)?.score ?? null, resume: s.resume?.score ?? null, applied: c.applied, interviewing: c.interviewing, offer: c.offer, saved: c.saved };
}

/** Plain-language changes since a saved check-in ("Applications: 3 → 7"). */
export function sinceLast(prev, now) {
  if (!prev) return [];
  const out = [];
  const pair = (label, a, b, unit = '') => { if (a != null && b != null && a !== b) out.push(`${label}: ${a}${unit} → ${b}${unit}`); };
  pair('Applications', prev.applied, now.applied);
  pair('Interviewing', prev.interviewing, now.interviewing);
  pair('Offers', prev.offer, now.offer);
  if (prev.dream === now.dream) pair('Readiness', prev.readiness, now.readiness, '%');
  pair('Resume score', prev.resume, now.resume);
  return out;
}
