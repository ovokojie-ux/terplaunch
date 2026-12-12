// Transfer path (E9): which semester you can start, the deadlines for it, whether MTAP still fits, and a
// checklist from your own answers. Data: shared/data/transfer.js (UMD Admissions). Dates are calendar days
// in College Park ('YYYY-MM-DD').
import { dateFormat } from './text.js';
import { DEADLINES, MTAP, MTAP_COLLEGES, MIN_TRANSFER_CREDITS, HS_TRANSCRIPT_BELOW, TRANSFER_SOURCES as SRC } from './data/transfer.js';

const pad = n => String(n).padStart(2, '0');
const ymd = (y, [m, d]) => `${y}-${pad(m)}-${pad(d)}`;
/** Today in College Park, 'YYYY-MM-DD'. */
export function campusToday(now = new Date()) {
  const p = Object.fromEntries(dateFormat({ timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
/** 'YYYY-MM-DD' → 'March 1, 2027'. */
export const niceDay = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' });
export const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);

/** A semester of entry: deadlines (spring's are in the year before) and the MTAP deadline before your last community college semester. */
export function entryTerm(season, year) {
  const d = DEADLINES[season];
  const y = d.priorYear ? year - 1 : year;
  // Fall entry: your last semester there is spring → the November 15 MTAP deadline the year before.
  // Spring entry: your last semester is fall → the June 1 MTAP deadline that year (the year before entry).
  const mtap = season === 'fall' ? ymd(year - 1, MTAP.applyDeadlines[1]) : ymd(year - 1, MTAP.applyDeadlines[0]);
  return { id: `${season}-${year}`, season, year, label: `${season === 'fall' ? 'Fall' : 'Spring'} ${year}`, earlyAction: ymd(y, d.earlyAction), regular: ymd(y, d.regular), mtap, eaDecision: d.eaDecision, regDecision: d.regDecision };
}

/** The next `n` semesters you could start (spring starts in late January, fall in late August), soonest first. */
export function entryTerms(now = new Date(), n = 4) {
  const today = campusToday(now);
  const y = +today.slice(0, 4);
  const out = [];
  for (let year = y; out.length < n; year++) {
    for (const season of ['spring', 'fall']) {
      const starts = season === 'spring' ? `${year}-01-20` : `${year}-08-20`;
      if (starts > today && out.length < n) out.push(entryTerm(season, year));
    }
  }
  return out;
}

export const termById = id => { const m = /^(spring|fall)-(\d{4})$/.exec(String(id)); return m ? entryTerm(m[1], +m[2]) : null; };

/** Where an application for this term stands today. */
export function deadlineState(term, today) {
  if (today <= term.earlyAction) return { state: 'early', days: daysBetween(today, term.earlyAction) };
  if (today <= term.regular) return { state: 'regular', days: daysBetween(today, term.regular) };
  return { state: 'late', days: 0 };
}

/** The soonest semester (from `terms`) whose MTAP deadline hasn't passed. */
export const nextMtapTerm = (terms, today) => terms.find(t => t.mtap >= today) || null;

/** Clean answers: { college, credits, inProgress, gpa, english, math, term, major }. */
export function cleanTransfer(x) {
  const o = x && typeof x === 'object' ? x : {};
  const num = (v, max) => { const n = parseFloat(v); return Number.isFinite(n) && n >= 0 ? Math.min(max, Math.round(n * 10) / 10) : null; };
  const kinds = ['other-md', 'out', 'four-year'];
  return {
    college: MTAP_COLLEGES.includes(o.college) || kinds.includes(o.college) ? o.college : '',
    credits: num(o.credits, 200), inProgress: num(o.inProgress, 30), gpa: num(o.gpa, 4),
    english: o.english === true, math: o.math === true,
    term: termById(o.term) ? o.term : '', major: typeof o.major === 'string' ? o.major.slice(0, 80) : '',
  };
}

/**
 * Your checklist: [{ id, status: 'done'|'todo'|'warn'|'info', title, text }].
 * todo = something to do that's on track; warn = needs attention now; info = good to know.
 */
export function transferChecklist(input, now = new Date()) {
  const a = cleanTransfer(input);
  const today = campusToday(now);
  const term = termById(a.term);
  const out = [];
  const have = a.credits ?? 0, soon = have + (a.inProgress ?? 0);
  const pl = n => `${n} credit${n === 1 ? '' : 's'}`;

  if (a.credits == null) out.push({ id: 'credits', status: 'todo', title: `At least ${MIN_TRANSFER_CREDITS} college credits after high school`, text: 'Enter your credits to check.' });
  else if (have >= MIN_TRANSFER_CREDITS) out.push({ id: 'credits', status: 'done', title: `At least ${MIN_TRANSFER_CREDITS} college credits after high school`, text: `You have ${pl(have)}.` });
  else if (soon >= MIN_TRANSFER_CREDITS) out.push({ id: 'credits', status: 'todo', title: `At least ${MIN_TRANSFER_CREDITS} college credits after high school`, text: `You have ${pl(have)}, and ${pl(soon)} once this term’s classes are done.` });
  else out.push({ id: 'credits', status: 'warn', title: `At least ${MIN_TRANSFER_CREDITS} college credits after high school`, text: `You have ${pl(have)}${a.inProgress ? ` (${pl(soon)} after this term)` : ''}. You need ${MIN_TRANSFER_CREDITS - soon} more ${MIN_TRANSFER_CREDITS - soon === 1 ? 'credit' : 'credits'} to apply as a transfer student. AP/IB credit doesn’t count toward this.` });

  out.push({ id: 'english', status: a.english ? 'done' : 'todo', title: 'English composition', text: a.english ? 'Done.' : 'UMD expects transfer students to have finished an English composition course.' });
  out.push({ id: 'math', status: a.math ? 'done' : 'todo', title: 'A college-level math course', text: a.math ? 'Done.' : 'UMD expects a college-level math course too.' });

  if (a.credits != null && have < HS_TRANSCRIPT_BELOW) out.push({ id: 'hs', status: 'info', title: 'Send your high school transcript too', text: `UMD asks for your final high school transcript when you have fewer than ${HS_TRANSCRIPT_BELOW} credits after high school. You have ${pl(have)}.` });

  if (term) {
    const st = deadlineState(term, today);
    const dd = n => `${n} day${n === 1 ? '' : 's'}`;
    if (st.state === 'early') out.push({ id: 'deadline', status: 'todo', title: `Apply by ${niceDay(term.earlyAction)} for ${term.label}`, text: `That’s the early action deadline, ${st.days ? `${dd(st.days)} from now` : 'today'}. Early action gets priority for admission and merit scholarships, and you’d hear back ${term.eaDecision}. The regular deadline is ${niceDay(term.regular)}.` });
    else if (st.state === 'regular') out.push({ id: 'deadline', status: 'warn', title: `Apply by ${niceDay(term.regular)} for ${term.label}`, text: `Early action (${niceDay(term.earlyAction)}) has passed. The regular deadline is ${st.days ? `${dd(st.days)} from now` : 'today'}, and you’d hear back ${term.regDecision}.` });
    else out.push({ id: 'deadline', status: 'warn', title: `${term.label} deadlines have passed`, text: `After the regular deadline (${niceDay(term.regular)}), UMD considers applications on a rolling, space-available basis. Or aim for a later semester.` });
  } else out.push({ id: 'deadline', status: 'todo', title: 'Pick the semester you want to start', text: 'Then we’ll show its deadlines.' });

  if (MTAP_COLLEGES.includes(a.college)) {
    const ok = term && term.mtap >= today;
    const later = term && !ok ? nextMtapTerm(entryTerms(now, 6), today) : null;
    const gpaText = a.gpa == null ? 'a 3.0 GPA or higher' : `a 3.0 GPA or higher (yours is ${a.gpa.toFixed(2)})`;
    const lowGpa = a.gpa != null && a.gpa < 3 ? ' Your GPA is under 3.0 right now, so the guarantee wouldn’t apply yet.' : '';
    out.push({
      id: 'mtap', status: !term ? 'info' : ok ? (lowGpa ? 'warn' : 'todo') : 'warn', title: 'MTAP: guaranteed admission from your community college',
      text: !term ? `${a.college} is an MTAP partner. Pick a semester to see the MTAP deadline.`
        : ok ? `Apply to MTAP by ${niceDay(term.mtap)} to transfer in ${term.label}. Before you transfer you need 30 credits or an associate’s degree (you have ${pl(have)}${a.inProgress ? `, ${soon} after this term` : ''}), English and math, ${gpaText}, and your UMD application in by early action (${niceDay(term.earlyAction)}).${lowGpa}`
          : `The MTAP deadline for ${term.label} was ${niceDay(term.mtap)}. You can still apply to UMD without it.${later ? ` To use MTAP, the soonest semester is ${later.label}: apply to MTAP by ${niceDay(later.mtap)}.` : ''}`,
    });
  } else if (!a.college) out.push({ id: 'mtap', status: 'info', title: 'MTAP: guaranteed admission', text: 'For students at 13 Maryland community colleges. Pick your college to check if it fits you.' });
  else if (a.college === 'four-year') out.push({ id: 'mtap', status: 'info', title: 'MTAP isn’t for you', text: 'MTAP is for community college students. Students enrolled at a four-year college now can’t join it, so you apply as a regular transfer student.' });
  else if (a.college === 'other-md' || a.college === 'out') out.push({ id: 'mtap', status: 'info', title: 'MTAP', text: 'MTAP (guaranteed admission) is only for the 13 partner Maryland community colleges.' });

  return out;
}

/** Your transfer deadlines still ahead, for calendars and reminders: MTAP (partner colleges only), then
 *  UMD's early action and regular deadlines for the semester you picked. [{ id, title, from, details }] */
export function transferDates(input, now = new Date()) {
  const a = cleanTransfer(input);
  const t = termById(a.term);
  if (!t) return [];
  const today = campusToday(now);
  const out = [];
  const why = `Transferring to UMD for ${t.label}. From ${SRC.deadlines} (unofficial reminder from TerpLaunch).`;
  if (MTAP_COLLEGES.includes(a.college) && t.mtap >= today) out.push({ id: `mtap-${t.id}`, title: 'Apply to MTAP', from: t.mtap, details: `MTAP deadline for transferring in ${t.label}. ${SRC.mtap}` });
  if (t.earlyAction >= today) out.push({ id: `ea-${t.id}`, title: `UMD transfer application: early action (${t.label})`, from: t.earlyAction, details: why });
  if (t.regular >= today) out.push({ id: `reg-${t.id}`, title: `UMD transfer application: regular deadline (${t.label})`, from: t.regular, details: why });
  return out.sort((x, y) => x.from.localeCompare(y.from));
}
