// Plain words for a job's outlook (projected change in the number of jobs over ten years), always next to
// the change for all jobs so the number means something. Used by the career panel, dream job, compare jobs
// and Plan B. The data says what's projected, not what will happen, and the words say so.

const pct = n => `${Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 1 })}%`;
const signed = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${pct(n)}`;
const count = n => Math.round(n).toLocaleString('en-US');

/** "+15.8%" / "−4.2%" / "0%". */
export const growthLabel = n => (n == null ? '' : signed(n));

/** "15.8% more jobs by 2034", "4.2% fewer jobs by 2034", "about the same number of jobs by 2034". */
export function growthWords(percent, to) {
  if (percent == null) return '';
  const by = to ? ` by ${to}` : '';
  if (Math.abs(percent) < 0.5) return `about the same number of jobs${by}`;
  return `${pct(percent)} ${percent > 0 ? 'more' : 'fewer'} jobs${by}`;
}

/** Faster, slower or about the same as all jobs, within half a point. */
export function versusAll(percent, all) {
  if (percent == null || all == null) return '';
  const d = percent - all;
  if (Math.abs(d) < 0.5) return `about the same as all jobs (${signed(all)})`;
  return `${d > 0 ? 'faster' : 'slower'} than all jobs (${signed(all)})`;
}

/** One place's line: "15.8% more jobs by 2034, faster than all jobs (+3.1%). About 115,200 openings a year." */
export function outlookLine(place, all, to) {
  if (!place) return '';
  const vs = versusAll(place.percent, all);
  const opens = place.openings ? ` About ${count(place.openings)} openings a year.` : '';
  const words = growthWords(place.percent, to);
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}${vs ? `, ${vs}` : ''}.${opens}`;
}
