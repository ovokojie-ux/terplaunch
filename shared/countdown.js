// Countdown labels for events and deadlines ("Today", "Tomorrow", "in 3 days", "Happening now").
// Days are counted by calendar day in the visitor's own time zone, so an event at 9 a.m. tomorrow is
// "Tomorrow" even when it is less than 24 hours away.

const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** { text, tone } for an event, or null once it is over. tone: 'now' | 'soon' | 'later'. */
export function countdown(startsAt, endsAt = null, now = new Date()) {
  const start = new Date(startsAt), end = endsAt ? new Date(endsAt) : null;
  if (Number.isNaN(start.getTime())) return null;
  if (start <= now) return end && end > now ? { text: 'Happening now', tone: 'now' } : null;
  const days = Math.round((startOfDay(start) - startOfDay(now)) / 86400000);
  if (days <= 0) return { text: 'Today', tone: 'soon' };
  if (days === 1) return { text: 'Tomorrow', tone: 'soon' };
  if (days < 14) return { text: `in ${days} days`, tone: 'later' };
  if (days < 60) return { text: `in ${Math.floor(days / 7)} weeks`, tone: 'later' };
  return { text: `in ${Math.round(days / 30.44)} months`, tone: 'later' };
}

/** True when an event started before today but is still running (a semester-long club program, say). */
export function isOngoing(startsAt, endsAt, now = new Date()) {
  return new Date(startsAt).getTime() < startOfDay(now) && !!endsAt && new Date(endsAt) > now;
}
