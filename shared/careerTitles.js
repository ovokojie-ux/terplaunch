// Match job-board titles to an O*NET career (E2 "hiring near campus"). Plain phrase matching on the
// career's own title and O*NET's other titles for it; nothing is guessed beyond those words.

const singular = w => (/ies$/.test(w) ? w.replace(/ies$/, 'y') : /(ss|us|is)$/.test(w) ? w : w.replace(/s$/, ''));
const clean = s => String(s).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9&+ -]/g, ' ').replace(/\s+/g, ' ').trim();
const lastSingular = p => { const w = p.split(' '); w[w.length - 1] = singular(w[w.length - 1]); return w.join(' '); };

/** The phrases a job title can contain to count as this career: ["software developer", "software engineer", ...]. */
export function careerPhrases(career) {
  const out = new Set();
  // "Accountants and Auditors" → accountant, auditor. "Computer and Information Research Scientists" stays whole.
  const main = clean(career.title.replace(/,\s*all other$/i, '').replace(/,.*$/, ''));
  const parts = main.split(/ and | & /);
  if (parts.length > 1 && parts.slice(0, -1).every(x => /s$/.test(x))) parts.forEach(x => out.add(lastSingular(x.trim())));
  else out.add(lastSingular(main));
  for (const t of career.titles || []) {
    const x = clean(t);
    if (x.split(' ').length >= 2 && x.length <= 40) out.add(lastSingular(x));
  }
  // One short word ("developer", "nurse") matches far too much on its own.
  return [...out].filter(p => p.length >= 6 && (p.includes(' ') || p.length >= 7));
}

/** True when a job title contains one of the phrases as whole words (plural is fine). */
export function titleMatches(title, phrases) {
  const t = ` ${clean(title)} `;
  return phrases.some(p => t.includes(` ${p} `) || t.includes(` ${p}s `) || t.includes(` ${p.replace(/y$/, 'ies')} `));
}
