// Time-zone helpers without dependencies (Intl-based). Used by the server and the pages.

/** Offset in minutes of `tz` at the given UTC instant (e.g., -300 for EST, -240 for EDT). */
export function tzOffsetMinutes(date, tz) {
  const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p = Object.fromEntries(dtf.formatToParts(date).map(x => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUtc - date.getTime()) / 60000);
}

/** Wall-clock time in tz → UTC Date. */
export function zonedToUtc(y, mo, d, h = 0, mi = 0, s = 0, tz = 'America/New_York') {
  const guess = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  const off1 = tzOffsetMinutes(guess, tz);
  const t = new Date(guess.getTime() - off1 * 60000);
  const off2 = tzOffsetMinutes(t, tz);
  return off1 === off2 ? t : new Date(guess.getTime() - off2 * 60000);
}

export function easternIso(dateStr, time = '09:00') {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return zonedToUtc(y, m, d, h, mi, 0, 'America/New_York').toISOString();
}
