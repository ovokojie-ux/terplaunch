import test from 'node:test';
import assert from 'node:assert/strict';
import { parseResume, scoreResume } from '../shared/resume.js';

const TEXT = `Jordan Example
College Park, MD | jordan@example.com | (301) 555-0142 | linkedin.com/in/jordan
EDUCATION
University of Maryland, College Park — B.S. in Computer Science, Expected May 2027
GPA: 3.5/4.0
EXPERIENCE
Software Intern, Example Corp   June 2026 – Aug 2026
• Responsible for maintaining internal dashboards
• Developed a Python ETL pipeline that cut report time by 40%
• Helped with testing
SKILLS
Python, Java, SQL, Git`;

test('parses contact, education, bullets', () => {
  const p = parseResume(TEXT);
  assert.equal(p.name, 'Jordan Example');
  assert.equal(p.contact.email, 'jordan@example.com');
  assert.equal(p.contact.website, null);
  assert.equal(p.education.gpa, 3.5);
  assert.equal(p.education.graduation, 'May 2027');
  assert.ok(p.education.umd);
  assert.equal(p.bullets.length, 3);
});

test('scores and suggests rewrites + keyword gaps', () => {
  const p = parseResume(TEXT);
  const r = scoreResume(p, { targetSkills: [{ name: 'Python', count: 5 }, { name: 'AWS', count: 4 }] });
  assert.ok(r.overall > 40 && r.overall < 95, String(r.overall));
  assert.ok(r.rewrites.some(w => w.suggestion.startsWith('Maintained internal dashboards')));
  assert.deepEqual(r.keywords.missing.map(m => m.name), ['AWS']);
  assert.equal(r.categories.reduce((a, c) => a + c.max, 0), 100);
});

// Advice in the context of each role: a role that says "Present" keeps present tense, job titles that start
// with a verb-like word ("Research Assistant") aren't read as bullets, and questions fit what the bullet is about.
const NOW = new Date('2026-12-06T12:00:00');
const ROLES = `Alex Sample
College Park, MD | alex@example.com | (301) 555-0100
EDUCATION
University of Maryland, College Park, B.S. in Computer Science, Expected May 2030
EXPERIENCE
Research Assistant, Example Lab
Sept 2026 –
Present
• Collect survey data from campus participants
• Lead weekly lab meetings for 6 students
Cashier, Sample Grocery    June 2025 – Aug 2026
• Train new cashiers on the register
• Responsible for handling customer transactions
Teaching Assistant | Aug 2026 – Present
• Grading weekly projects
PROJECTS
Budget Tracker
• Built a budget tracker using Python
SKILLS
Python, Java, SQL, Git`;

test('resume: roles, their dates, and tense that fits each role', () => {
  const p = parseResume(ROLES, { now: NOW });
  assert.deepEqual(p.entries.map(e => [e.title, e.current]), [['Research Assistant, Example Lab', true], ['Cashier, Sample Grocery', false], ['Teaching Assistant', true], ['Budget Tracker', false]]);
  assert.ok(!p.bullets.some(b => /^(Present|Research Assistant)/.test(b.text)), 'date lines and titles are not bullets');
  const r = scoreResume(p, { targetSkills: [{ name: 'Python', count: 9 }, { name: 'SQL', count: 8 }, { name: 'AWS', count: 4 }], targetLabel: 'Software Developers jobs', now: NOW });
  const by = t => r.rewrites.find(w => w.original.startsWith(t));
  assert.ok(!by('Lead weekly')?.issues.some(i => /past tense/.test(i)), 'present tense is right for a current role');
  assert.equal(by('Train new').suggestion.split(',')[0], 'Trained new cashiers on the register');
  assert.match(by('Train new').issues[0], /ended \(Aug 2026\)/);
  assert.match(by('Grading').suggestion, /^Grade weekly projects/, 'current role: present tense, not past');
  assert.match(by('Responsible').suggestion, /^Handled customer transactions/);
  assert.ok(by('Responsible').questions.some(q => /per shift/.test(q)), 'cashier questions');
  assert.ok(by('Collect survey').questions.some(q => /data/.test(q)), 'research questions');
  assert.ok(!by('Built a budget').questions.some(q => /tools/.test(q)), 'already names Python');
  assert.equal(r.year, 1);
  assert.equal(r.roles[0].current, true);
});

test('resume: the top fixes are tied to the resume and the target job', () => {
  const r = scoreResume(parseResume(ROLES, { now: NOW }), { targetSkills: [{ name: 'Python', count: 9 }, { name: 'SQL', count: 8 }, { name: 'AWS', count: 4 }], targetLabel: 'Software Developers jobs', profile: { gpa: 3.6 }, now: NOW });
  const keys = r.actions.map(a => a.key);
  assert.ok(keys.includes('results'));
  assert.ok(keys.includes('proof') && r.actions.find(a => a.key === 'proof').title.includes('SQL'), 'listed under Skills but never shown');
  const r2 = scoreResume(parseResume(ROLES.replace('using Python', 'using Python and SQL'), { now: NOW }), { targetSkills: [{ name: 'Python', count: 9 }, { name: 'SQL', count: 8 }], now: NOW });
  assert.equal(r2.actions.find(a => a.key === 'order')?.title, 'Move Projects above Experience', 'Projects has the Python and SQL work, Experience has none');
  assert.ok(r.actions.find(a => a.key === 'gpa').title.includes('3.6'));
  assert.ok(!keys.includes('tense') || r.actions.findIndex(a => a.key === 'tense') > keys.indexOf('results'), 'tense is a small thing');
  for (let i = 1; i < r.actions.length; i++) assert.ok(r.actions[i - 1].impact >= r.actions[i].impact);
});
