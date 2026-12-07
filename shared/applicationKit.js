// Application kit (L2), without AI: everything here comes from your resume's own lines and the listing's own
// words. Nothing is invented: a skill you don't show is listed as a gap, never added; the cover letter quotes
// your resume and leaves [brackets] for what only you can say. Every resume change is a suggestion you accept.
import { SKILL_BY_NAME, extractSkills } from './skills.js';
import { sectionOf } from './resume.js';

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const BULLET = /^\s*([•\-*▪◦–]|\d+[.)])\s+/;
const uniq = a => [...new Set(a)];

/** How a skill is written in some text ("JS", "Javascript"), or null when the text doesn't mention it. */
export function skillWording(text, name) {
  const s = SKILL_BY_NAME[name];
  if (!s || !text) return null;
  const m = String(text).match(new RegExp(s.re.source, 'i'));
  return m ? m[0].trim() : null;
}

/** The skills a listing names: { required, preferred, soft } (from the job's analysis). */
export function listingSkills(job) {
  const k = job?.analysis?.skills || {};
  const required = uniq(k.required || []), preferred = uniq((k.preferred || []).filter(n => !required.includes(n)));
  return { required, preferred, soft: uniq(k.soft || []) };
}

// Two ways of writing the very same thing: spelling or punctuation ("ReactJS", "React.js") or an abbreviation
// ("JS" for "JavaScript", "ML" for "machine learning"). "Usability testing" and "user interviews" both count as
// UX research but aren't the same thing, so one is never swapped for the other.
const squash = w => w.toLowerCase().replace(/[^a-z0-9+#]/g, '');
const initials = w => w.split(/[\s\-_./]+|(?<=[a-z])(?=[A-Z])/).filter(Boolean).map(p => p[0]).join('').toLowerCase();
export function sameThing(a, b) {
  if (squash(a) === squash(b)) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return /^[A-Za-z]{2,5}$/.test(short) && /[\s\-]|[a-z][A-Z]/.test(long) && initials(long) === short.toLowerCase();
}

const plain = line => line.replace(BULLET, '').trim();

/** Lines of the skills section ("Languages: Python, Java, SQL"), each with its label and items. */
function skillLines(lines) {
  const out = [];
  let section = null;
  lines.forEach((line, i) => {
    const s = sectionOf(line.trim());
    if (s) { section = s; return; }
    // "• Languages: Python, Java" → head "• Languages: ", body "Python, Java".
    const m = line.match(/^(\s*(?:[•\-*▪◦–]\s+)?)(?:([A-Za-z&/ ]{2,30}):\s*)?(.*)$/);
    const labelled = m[2] && /skill|language|tool|technolog|software|framework|platform/i.test(m[2]);
    if (!(section === 'skills' || section === 'languages' || labelled)) return;
    const body = m[3], head = line.slice(0, line.length - body.length);
    const items = body.split(/\s*[,;|•]\s*/).map(s => s.trim()).filter(Boolean);
    if (items.length >= 2) out.push({ i, head, items, sep: body.includes(';') && !body.includes(',') ? '; ' : body.includes('|') && !body.includes(',') ? ' | ' : ', ' });
  });
  return out;
}

/** Runs of 2+ bullet lines next to each other (one job's or project's bullets). */
function bulletRuns(lines, skip) {
  const runs = [];
  let cur = null;
  lines.forEach((line, i) => {
    if (BULLET.test(line) && !skip.has(i)) { if (!cur) runs.push(cur = []); cur.push(i); } else cur = null;
  });
  return runs.filter(r => r.length >= 2);
}

const hits = (line, want) => extractSkills(line).map(s => s.name).filter(n => want.includes(n));

/**
 * Suggestions for fitting your resume to one job, plus what it can't fix.
 * → { suggestions: [{ id, kind, title, why, changes: [{ before, after }] }], matched: [{ skill, line }], gaps: { required, preferred } }
 */
export function tailorResume(text, job) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const { required, preferred } = listingSkills(job);
  const want = [...required, ...preferred];
  const mine = new Set(extractSkills(text).map(s => s.name));
  const suggestions = [];

  // 1. Say it the way the listing does ("JS" → "JavaScript"): applicant tracking systems search for its words.
  for (const name of want.filter(n => mine.has(n))) {
    const theirs = skillWording(job?.description || '', name) || name;
    const yours = skillWording(text, name);
    // Only plain names: some matches carry the words around them ("in React", "JavaScript and React").
    const clean = w => w && w.length >= 2 && !/,|\b(with|in|using|and|or|like)\b/i.test(w);
    if (!clean(yours) || !clean(theirs)) continue;
    if (yours === theirs || !sameThing(yours, theirs)) continue;
    const re = new RegExp(`(?<![A-Za-z0-9+#.])${esc(yours)}(?![A-Za-z0-9+#]|\\.[A-Za-z0-9])`, 'g');
    const changes = lines.filter(l => re.test(l)).map(l => ({ before: l.trim(), after: l.replace(re, theirs).trim() }));
    if (changes.length) suggestions.push({ id: `word:${name}`, kind: 'wording', from: yours, to: theirs, title: `Write “${theirs}” the way the listing does`, why: `You wrote “${yours}”. Screening software often looks for the listing’s exact words.`, changes });
  }

  // 2. In your skills lines, the ones this job asks for go first.
  const sk = skillLines(lines);
  for (const s of sk) {
    const asked = s.items.filter(it => want.some(n => skillWording(it, n)));
    if (!asked.length) continue;
    const order = [...asked, ...s.items.filter(it => !asked.includes(it))];
    if (order.every((it, k) => it === s.items[k])) continue;
    suggestions.push({ id: `skills:${s.i}`, kind: 'skills', line: s.i, after: s.head + order.join(s.sep), title: 'Put the skills this job asks for first', why: 'Recruiters skim; the first few skills on a line get read.', changes: [{ before: lines[s.i].trim(), after: (s.head + order.join(s.sep)).trim() }] });
  }

  // 3. Under each job or project, lead with the bullet that shows the most of what this job asks for.
  const skip = new Set(sk.map(s => s.i));
  for (const run of bulletRuns(lines, skip)) {
    const counts = run.map(i => hits(lines[i], want).length);
    const best = counts.indexOf(Math.max(...counts));
    if (best <= 0 || counts[best] <= counts[0]) continue;
    const order = [run[best], ...run.filter((_, k) => k !== best)];
    suggestions.push({ id: `bullets:${run[0]}`, kind: 'bullets', run, order, title: 'Lead with your bullet that fits this job', why: `It shows ${hits(lines[run[best]], want).join(', ')}, which the listing asks for.`, changes: [{ before: plain(lines[run[0]]), after: plain(lines[run[best]]) }] });
  }

  // Where your resume shows each skill the listing asks for (a bullet first, else any line that names it).
  const matched = want.filter(n => mine.has(n)).map(skill => {
    const ls = lines.filter(l => skillWording(l, skill));
    const line = ls.find(l => BULLET.test(l)) || ls.find(l => !skip.has(lines.indexOf(l))) || ls[0];
    return { skill, required: required.includes(skill), line: line ? plain(line) : '' };
  });
  return { suggestions, matched, gaps: { required: required.filter(n => !mine.has(n)), preferred: preferred.filter(n => !mine.has(n)) } };
}

/** Your resume with the accepted suggestions applied (ids from tailorResume). */
export function applySuggestions(text, job, accepted) {
  const ok = new Set(accepted);
  let out = String(text || '').replace(/\r/g, '');
  // Wording first (it doesn't move lines), then line order on the result.
  for (const s of tailorResume(out, job).suggestions.filter(s => s.kind === 'wording' && ok.has(s.id))) {
    out = out.replace(new RegExp(`(?<![A-Za-z0-9+#.])${esc(s.from)}(?![A-Za-z0-9+#]|\\.[A-Za-z0-9])`, 'g'), s.to);
  }
  const lines = out.split('\n');
  const rest = tailorResume(out, job).suggestions;
  for (const s of rest) if (s.kind === 'skills' && ok.has(s.id)) lines[s.line] = s.after;
  for (const s of rest) {
    if (s.kind !== 'bullets' || !ok.has(s.id)) continue;
    const moved = s.order.map(i => lines[i]);
    s.run.forEach((i, k) => { lines[i] = moved[k]; });
  }
  return lines.join('\n');
}

/** Skills grouped by the resume line that shows them (required skills first): [{ skills, line, required }]. */
function byLine(matched) {
  const out = [];
  for (const m of [...matched.filter(x => x.required), ...matched.filter(x => !x.required)]) {
    if (!m.line) continue;
    const same = out.find(o => o.line === m.line);
    if (same) same.skills.push(m.skill); else out.push({ skills: [m.skill], line: m.line, required: m.required });
  }
  return out;
}

const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/**
 * A cover letter draft from your resume's own lines. [Brackets] mark what only you can write.
 * { name, major, gradYear, job, matched } → text
 */
export function coverLetter({ name, major, gradYear, job, matched = [], today = new Date() }) {
  const date = today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const company = job?.company || '[Company]';
  const best = byLine(matched).slice(0, 3);
  const me = major ? `I’m a ${major} student at the University of Maryland${gradYear ? `, graduating in ${gradYear}` : ''}.` : `I’m a student at the University of Maryland${gradYear ? `, graduating in ${gradYear}` : ''}.`;
  return [
    name || '[Your name]',
    date,
    '',
    `Hiring team, ${company}`,
    '',
    'Dear hiring team,',
    '',
    `I’m applying for the ${job?.title || '[job title]'} position at ${company}. ${me} [One sentence on why this role and this company, in your own words.]`,
    '',
    best.length
      ? [`The listing asks for ${list(best.flatMap(m => m.skills))}. Here’s where I’ve used ${best.flatMap(m => m.skills).length > 1 ? 'them' : 'it'}:`, ...best.map(m => `• ${list(m.skills)}: ${m.line.replace(/\.$/, '')}.`)].join('\n')
      : '[Two or three things you’ve done that show what this job asks for.]',
    '',
    `[One sentence on what you’d bring to ${company}, or what you want to learn there.]`,
    '',
    `Thank you for considering me. I’d welcome the chance to talk about how I could help ${company}.`,
    '',
    'Sincerely,',
    name || '[Your name]',
  ].join('\n');
}

// Questions for the soft skills a listing names (from the standard behavioral questions).
const SOFT_Q = {
  Communication: 'Tell me about a time you had to explain something complicated to someone without your background.',
  Teamwork: 'Tell me about a time you worked on a team that disagreed. What did you do?',
  'Problem Solving': 'Walk me through a hard problem you solved. How did you figure out what to try?',
  Leadership: 'Tell me about a time you led something without being the one in charge.',
  'Attention to Detail': 'Tell me about a mistake you caught (or made). What did you change afterward?',
  'Time Management': 'Tell me about a time you had more to do than time to do it. How did you decide what came first?',
  'Customer Service': 'Tell me about a time you helped someone who was frustrated.',
  Research: 'Tell me about something you researched on your own. How did you know your sources were good?',
};

/** Likely interview questions for this job, each with what from your resume to use. */
export function interviewQuestions({ job, matched = [], gaps = { required: [], preferred: [] } }) {
  const company = job?.company || 'this company';
  const skills = byLine(matched).slice(0, 5).map(m => ({
    q: `Tell me about a time you used ${list(m.skills)}.`,
    use: `Your resume’s example: “${m.line.replace(/[.!?]$/, '')}.” Tell it as the situation, what you did, and what came of it.`,
  }));
  const missing = [...gaps.required, ...gaps.preferred].slice(0, 3).map(s => ({
    q: `This role uses ${s}. How would you get up to speed?`,
    use: 'Your resume doesn’t show it, so be honest: say what you know, and the first thing you’d do to learn it (a class, a project, the docs).',
  }));
  const soft = listingSkills(job).soft.filter(s => SOFT_Q[s]).map(s => ({ q: SOFT_Q[s], use: `The listing asks for ${s.toLowerCase()}.` }));
  return {
    skills, missing, soft,
    common: [
      { q: 'Tell me about yourself.', use: 'Two minutes: your major and year, one or two things you’ve done that fit this job, and why you’re applying.' },
      { q: `Why do you want to work at ${company}?`, use: 'Name something specific you read about them, not just the job title.' },
      { q: `Why this role?`, use: `Connect it to what you’ve done and what you want to do next.` },
      { q: 'What’s something you’d do differently in a past project?', use: 'Pick a real one, and say what you learned.' },
      { q: 'Do you have any questions for us?', use: 'Always have two or three. Ideas below.' },
    ],
    ask: [
      'What does a typical week look like in this role?',
      'What would success look like in the first three months?',
      'How does the team give feedback and help new people learn?',
      'What do you like most about working here?',
      'What are the next steps after this interview?',
    ],
  };
}
