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
