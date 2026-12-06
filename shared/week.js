// This week (P10): one checklist built only from what we already know: UMD's official dates, the jobs you
// saved, campus events, and a few next steps that fit where you are. Plus your own to-dos.
//
//   buildWeek({ today: '2026-12-06', ...facts }) → { week: [item], soon: [item] }
//   item: { id, kind, title, why, when (YYYY-MM-DD or null), until, href, external, source }
//
// Ids are stable, so a box you tick stays ticked. Nothing here is guessed: each item says where it came from.

const DAY = 86400000;
export const ymd = d => new Date(d).toISOString().slice(0, 10);
const addDays = (day, n) => ymd(Date.parse(`${day}T12:00:00Z`) + n * DAY);
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDay = day => { const [, m, d] = day.split('-').map(Number); return `${MON[m - 1]} ${d}`; };
const fmtRange = (a, b) => (a === b ? fmtDay(a) : `${fmtDay(a)} to ${fmtDay(b)}`);

// Which of the registrar's dates a student acts on, and how to say it. Others (refund steps, transcripts,
// grade submission, graduate deadlines) are left out to keep the list short.
const OFFICIAL = [
  { re: /^(early|general) registration$/i, kind: 'register' },
  { re: /registration appointment|priority registration/i, kind: 'register-soon' },
  { re: /last day to drop a course with a w\b/i, kind: 'deadline' },
  { re: /last day to drop a course with 100% refund|last day to cancel registration|mandatory waitlist check-in|schedule adjustment period/i, kind: 'deadline' },
  { re: /last day to apply for .* graduation/i, kind: 'deadline', seniors: true },
  { re: /^(first|last) day of classes$|^reading day$|^final exams$|break$|^labor day$|mid-term grades/i, kind: 'calendar' },
  { re: /schedule of classes available/i, kind: 'calendar' },
];

function officialItems(dates, { today, end, year }) {
  const out = [];
  for (const d of dates) {
    const rule = OFFICIAL.find(r => r.re.test(d.name));
    if (!rule || (rule.seniors && year !== 4)) continue;
    if (d.to < today || d.from > end) continue;
    const ongoing = d.from <= today;
    const id = `umd:${d.term}:${d.name.toLowerCase().replace(/\W+/g, '-')}:${d.from}`;
    const base = { id, source: `UMD registrar, ${d.label}`, href: d.source || 'https://registrar.umd.edu/calendars/standard-registration-dates-deadlines', external: true };
    if (rule.kind === 'register') {
      // Early and general registration for the same term are one to-do.
      const said = `${d.name} ${ongoing ? `runs until ${fmtDay(d.to)}` : `runs ${fmtRange(d.from, d.to)}`}.`;
      const same = out.find(i => i.id === `umd:register:${d.term}`);
      if (same) { same.why = same.why.replace(' You register', ` ${said} You register`); continue; }
      out.push({ ...base, id: `umd:register:${d.term}`, kind: 'deadline', title: `Register for ${d.label} classes`, when: ongoing ? d.to : d.from, until: d.to,
        why: `${said} You register at your appointment time in Testudo.`, href: '/plan/schedule', external: false });
    } else if (rule.kind === 'register-soon') {
      out.push({ ...base, kind: 'calendar', title: d.name, when: d.from, why: `For ${d.label}.` });
    } else {
      out.push({ ...base, kind: rule.kind, title: d.from === d.to ? d.name : `${d.name} (${fmtRange(d.from, d.to)})`, when: ongoing ? d.to : d.from, until: d.to,
        why: rule.kind === 'deadline' ? `For ${d.label} classes.` : '' });
    }
  }
  return out;
}

function jobItems(tracker, { today, end }) {
  const out = [];
  const list = Object.values(tracker || {});
  const noDate = [];
  for (const t of list) {
    const day = t.deadline ? String(t.deadline).slice(0, 10) : null;
    if (t.stage === 'saved') {
      if (day && day >= today && day <= end) out.push({ id: `apply:${t.id}`, kind: 'job', title: `Apply: ${t.title}`, why: `${t.company}. Deadline ${fmtDay(day)}.`, when: day, href: `/launch/jobs/${encodeURIComponent(t.id)}`, source: 'Your saved jobs' });
      else if (!day || day > end) noDate.push(t);
    }
    if (t.stage === 'applied' && t.updatedAt && daysBetween(ymd(t.updatedAt), today) >= 14) {
      out.push({ id: `follow:${t.id}:${ymd(t.updatedAt)}`, kind: 'job', title: `Follow up: ${t.title}`, why: `You applied to ${t.company} ${daysBetween(ymd(t.updatedAt), today)} days ago. A short, polite email to the recruiter is normal now.`, when: null, href: '/launch/tracker', source: 'Your application tracker' });
    }
    if (t.stage === 'interviewing') {
      out.push({ id: `interview:${t.id}`, kind: 'job', title: `Get ready for your ${t.company} interview`, why: 'The Career Center does free mock interviews. Look up Terps who work there, too.', when: null, href: 'https://careers.umd.edu', external: true, source: 'Your application tracker' });
    }
  }
  if (noDate.length) out.push({ id: `apply-saved:${noDate.length}`, kind: 'job', title: noDate.length === 1 ? 'Apply to the job you saved' : `Apply to the ${noDate.length} jobs you saved`, why: noDate.slice(0, 3).map(t => `${t.title} (${t.company})`).join(', ') + (noDate.length > 3 ? '…' : ''), when: null, href: '/launch/tracker', source: 'Your saved jobs' });
  return out;
}

const USEFUL_TAGS = ['career', 'networking', 'workshop', 'hackathon'];
function eventItems(events, { today, weekEnd, words = [] }) {
  const re = words.length ? new RegExp(`\\b(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'i') : null;
  return (events || [])
    .filter(e => e.startsAt && ymd(e.startsAt) >= today && ymd(e.startsAt) <= weekEnd && (e.tags || []).some(t => USEFUL_TAGS.includes(t)))
    .map(e => ({ e, score: (re && re.test(`${e.name} ${e.description || ''}`) ? 3 : 0) + ((e.tags || []).includes('career') ? 2 : 0) + ((e.tags || []).includes('networking') ? 1 : 0) }))
    .sort((a, b) => b.score - a.score || a.e.startsAt.localeCompare(b.e.startsAt))
    .slice(0, 3)
    .map(({ e }) => ({ id: `event:${e.id}`, kind: 'event', title: `Go: ${e.name}`, why: [e.organization, e.location].filter(Boolean).join(' · '), when: ymd(e.startsAt), at: e.startsAt, href: e.url || '/plan/calendar', external: !!e.url, source: 'Campus calendar' }));
}

/** A few next steps that fit you, most useful first. Each disappears once it's done (or you tick it). */
function stepItems(f) {
  const out = [];
  const step = (id, title, why, href) => out.push({ id: `step:${id}`, kind: 'step', title, why, when: null, href, source: 'Next step for you' });
  if (f.stage === 'umd' && !f.grad) step('grad-date', 'Add your graduation date', 'Then the jobs board can tell which internships you can apply to now.', '/me');
  if (!f.dream && f.stage !== 'hs') step('dream-job', 'Pick a dream job', 'It powers your readiness score, the course finder and your four-year plan.', '/plan/dream-job');
  if (f.registering && f.stage === 'umd' && !(f.scheduleTerms || []).includes(f.registering.term)) step(`schedule-${f.registering.term}`, `Make your ${f.registering.label} schedule`, 'Plan A, B and C before your registration time, with open seats checked live.', '/plan/schedule');
  if (f.dream && !f.resume) step('resume', 'Check your resume', 'It finds the skills you already list and fills in your readiness score.', '/plan/resume');
  else if (f.resume && f.resume.score != null && f.resume.score < 70) step(`resume-fix-${f.resume.at?.slice(0, 10)}`, `Fix your resume (score ${f.resume.score})`, 'Your resume check lists what to change first.', '/plan/resume');
  if (f.topMissing) step(`learn-${f.topMissing.skill.toLowerCase().replace(/\W+/g, '-')}`, `Start learning ${f.topMissing.skill}`,
    f.topMissing.classes ? `${f.topMissing.classes} UMD class${f.topMissing.classes === 1 ? '' : 'es'} teach it this term. It’s the top skill you’re missing for ${f.dream?.title}.` : `No UMD class names it, so a club or a project is the way in. It’s the top skill you’re missing for ${f.dream?.title}.`,
    f.topMissing.classes ? '/plan/courses' : '/plan/readiness');
  if ([1, 2].includes(f.year) && f.openToFirstYears) step('first-years', `Look at the ${f.openToFirstYears} internship${f.openToFirstYears === 1 ? '' : 's'} open to ${f.year === 1 ? 'freshmen' : 'first- and second-years'}`, 'Most internships are for juniors and seniors. These say they take students like you.', '/launch/jobs?who=first');
  if (f.stage === 'umd' && !f.hasFourYear) step('four-year', 'Build your four-year plan', 'Starts from UMD’s official plan for your major and fills in classes for your interests.', '/plan/four-year');
  return out.slice(0, 4);
}

/**
 * facts: { today, stage, year, grad, dream, resume, tracker, dates, events, words, topMissing, openToFirstYears,
 *          scheduleTerms (terms with a schedule plan), hasFourYear, mine: [{ id, text, due }] }
 */
export function buildWeek(f = {}) {
  const today = f.today || ymd(Date.now());
  const weekEnd = addDays(today, 7), end = addDays(today, 21);
  const registering = (f.dates || []).find(d => /^(early|general) registration$/i.test(d.name) && d.from <= weekEnd && d.to >= today);
  const all = [
    ...(f.stage === 'umd' ? officialItems(f.dates || [], { today, end, year: f.year }) : []),
    ...jobItems(f.tracker, { today, end }),
    ...eventItems(f.events, { today, weekEnd, words: f.words || [] }),
    ...stepItems({ ...f, registering: registering && { term: registering.term, label: registering.label } }),
    ...(f.mine || []).map(m => ({ id: m.id, kind: 'mine', title: m.text, why: '', when: m.due || null, href: null, source: 'Your to-do' })),
  ];
  const ORDER = { deadline: 0, job: 1, mine: 2, event: 3, step: 4, calendar: 5 };
  const sort = (a, b) => (a.when || '9999').localeCompare(b.when || '9999') || ORDER[a.kind] - ORDER[b.kind];
  const week = all.filter(i => !i.when || i.when <= weekEnd).sort((a, b) => (a.when ? 0 : 1) - (b.when ? 0 : 1) || sort(a, b));
  const soon = all.filter(i => i.when && i.when > weekEnd).sort(sort);
  return { today, weekEnd, end, week, soon };
}

/** "Today", "Tomorrow", "Fri, Dec 11", or "in 9 days". */
export function whenText(day, today) {
  if (!day) return '';
  const n = daysBetween(today, day);
  if (n < 0) return 'now';
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(`${day}T12:00:00Z`).getUTCDay()];
  return n <= 7 ? `${wd}, ${fmtDay(day)}` : `${fmtDay(day)} · in ${n} days`;
}
