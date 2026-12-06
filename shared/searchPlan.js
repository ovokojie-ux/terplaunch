// The 90-day job search plan (L1): 13 weeks from a start day, the dated things that fall in each week, and
// how your applications (from the tracker) compare with the weekly number you set. Pure; used by the page
// and the tests. Days are 'YYYY-MM-DD' in the student's own time zone.

export const WEEKS = 13; // 13 weeks = 91 days

const toUtc = day => Date.parse(`${day}T12:00:00Z`);
export const addDays = (day, n) => new Date(toUtc(day) + n * 86400000).toISOString().slice(0, 10);
/** The Monday on or before a day. */
export const mondayOf = day => addDays(day, -((new Date(toUtc(day)).getUTCDay() + 6) % 7));
/** A timestamp as a day in this browser's time zone. */
export const localDay = iso => { const d = new Date(iso); return Number.isNaN(+d) ? null : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Weeks 1–13: { n, from, to } (Monday to Sunday), starting the week of `start`. */
export function planWeeks(start) {
  const first = mondayOf(start);
  return Array.from({ length: WEEKS }, (_, i) => ({ n: i + 1, from: addDays(first, 7 * i), to: addDays(first, 7 * i + 6) }));
}
export const weekOf = (weeks, day) => weeks.find(w => day >= w.from && day <= w.to)?.n ?? null;
export const planEnd = weeks => weeks.at(-1).to;

/**
 * The day you applied to a tracked job: when you moved it to Applied (saved since this plan existed), or,
 * for jobs moved along before that, the last change if it's past Applied. Null for jobs you haven't applied to.
 */
export function appliedDay(t) {
  if (t?.appliedAt) return localDay(t.appliedAt);
  return ['applied', 'interviewing', 'offer'].includes(t?.stage) && t.updatedAt ? localDay(t.updatedAt) : null;
}

/** Applications per week of the plan, plus any before it started. */
export function appliedByWeek(weeks, tracker = {}) {
  const counts = weeks.map(() => 0);
  let before = 0;
  for (const t of Object.values(tracker)) {
    const d = appliedDay(t);
    if (!d) continue;
    const n = weekOf(weeks, d);
    if (n) counts[n - 1]++; else if (d < weeks[0].from) before++;
  }
  return { counts, before };
}

/**
 * Where you are against your own weekly number: this week's count, the total so far, and the total you
 * aimed for by the end of this week. `goal` null = you haven't set one.
 */
export function planProgress(weeks, today, tracker, goal) {
  const { counts, before } = appliedByWeek(weeks, tracker);
  const now = today < weeks[0].from ? 0 : weekOf(weeks, today) ?? WEEKS + 1; // 14 = the plan is over
  const through = Math.min(now, WEEKS);
  const total = counts.slice(0, through).reduce((s, n) => s + n, 0);
  const aim = goal ? goal * through : null;
  return {
    week: now, counts, before, total,
    thisWeek: now >= 1 && now <= WEEKS ? counts[now - 1] : 0,
    aim, short: aim != null ? Math.max(0, aim - total) : null,
    weeksMet: goal ? counts.slice(0, Math.max(0, through - 1)).filter(n => n >= goal).length : null, // finished weeks only
  };
}

/** Dated items into their weeks. Each item: { date, ... }; items outside the plan are left out. */
export function placeItems(weeks, items) {
  const out = weeks.map(w => ({ ...w, items: [] }));
  for (const it of items) {
    const n = it.date ? weekOf(weeks, it.date) : null;
    if (n) out[n - 1].items.push(it);
  }
  for (const w of out) w.items.sort((a, b) => a.date.localeCompare(b.date) || (a.order ?? 5) - (b.order ?? 5) || String(a.title).localeCompare(String(b.title)));
  return out;
}

// Registrar dates that matter while you job-hunt: when classes and exams are (interviews and fairs
// compete with them), breaks, and graduation steps. The rest (refund deadlines and the like) are left out.
const TERM_DATES = /first day of classes|last day of classes|final exams|spring break|thanksgiving|winter term|summer|graduat|commencement/i;
export const jobSearchDate = d => TERM_DATES.test(d.name) && !/refund|tuition|withdraw/i.test(d.name);
