import test from 'node:test';
import assert from 'node:assert/strict';
import { tailorResume, applySuggestions, coverLetter, interviewQuestions, sameThing, skillWording } from '../shared/applicationKit.js';

const RESUME = `Jordan Lee
College Park, MD | jlee@terpmail.umd.edu

EDUCATION
University of Maryland, College Park — B.S. Computer Science, May 2028

EXPERIENCE
Web Developer Intern, Campus Startup — Summer 2026
• Answered support tickets from users every week
• Built a dashboard in React and JS that cut report time by 40%
• Wrote Python scripts to clean survey data

PROJECTS
Study Buddy App
• Organized weekly team meetings
• Designed screens in Figma and ran usability testing with 6 students

SKILLS
Languages: Java, Python, JS, SQL
Tools: Git, Figma, Excel`;

const JOB = {
  title: 'Frontend Developer Intern', company: 'Acme',
  description: 'Build features in JavaScript and React. Python a plus. Must know Figma. Run user interviews. Experience with TypeScript and accessibility.',
  analysis: { skills: { required: ['JavaScript', 'React', 'TypeScript'], preferred: ['Python', 'Figma', 'UX Research', 'Accessibility'], soft: ['Communication', 'Teamwork'] } },
};

test('application kit: same thing, written another way', () => {
  assert.ok(sameThing('JS', 'JavaScript'));
  assert.ok(sameThing('ReactJS', 'React.js'));
  assert.ok(sameThing('ML', 'machine learning'));
  assert.ok(!sameThing('usability testing', 'user interviews'), 'two kinds of UX research are not the same thing');
  assert.ok(!sameThing('R', 'Ruby'));
  assert.equal(skillWording('Built it in JS.', 'JavaScript'), 'JS');
  assert.equal(skillWording('Nothing here', 'JavaScript'), null);
});

test('application kit: suggestions only reword, reorder, or point out gaps', () => {
  const t = tailorResume(RESUME, JOB);
  const ids = t.suggestions.map(s => s.id);
  assert.deepEqual(ids, ['word:JavaScript', 'skills:18', 'skills:19', 'bullets:8', 'bullets:14']);
  const js = t.suggestions[0];
  assert.equal(js.changes.length, 2, 'every line that changes is shown');
  assert.match(js.changes[0].after, /React and JavaScript that cut/);
  assert.ok(!t.suggestions.some(s => /user interviews/.test(JSON.stringify(s.changes))), 'never swaps one activity for another');
  assert.deepEqual(t.gaps, { required: ['TypeScript'], preferred: ['Accessibility'] });
  assert.equal(t.matched.find(m => m.skill === 'Figma').line, 'Designed screens in Figma and ran usability testing with 6 students');

  // Nothing changes until it's accepted.
  assert.equal(applySuggestions(RESUME, JOB, []), RESUME);
  const all = applySuggestions(RESUME, JOB, ids);
  assert.match(all, /Languages: Python, JavaScript, Java, SQL/);
  assert.match(all, /Tools: Figma, Git, Excel/);
  assert.match(all, /Summer 2026\n• Built a dashboard in React and JavaScript/);
  assert.match(all, /Study Buddy App\n• Designed screens in Figma/);
  // Same lines, same words otherwise; no skill you don't have appears.
  assert.equal(all.split('\n').length, RESUME.split('\n').length);
  assert.ok(!/TypeScript|accessibility/i.test(all));
  // Just one change.
  assert.match(applySuggestions(RESUME, JOB, ['skills:19']), /Tools: Figma, Git, Excel\n?$/);
  assert.match(applySuggestions(RESUME, JOB, ['skills:19']), /Languages: Java, Python, JS, SQL/);
});

test('application kit: the cover letter quotes your resume and leaves the rest to you', () => {
  const t = tailorResume(RESUME, JOB);
  const letter = coverLetter({ name: 'Jordan Lee', major: 'Computer Science', gradYear: '2028', job: JOB, matched: t.matched, today: new Date('2026-12-07T12:00:00') });
  assert.match(letter, /^Jordan Lee\nDecember 7, 2026\n/);
  assert.match(letter, /Frontend Developer Intern position at Acme\. I’m a Computer Science student at the University of Maryland, graduating in 2028\./);
  assert.match(letter, /• JavaScript and React: Built a dashboard in React and JS that cut report time by 40%\./, 'skills on the same line share one quote');
  assert.match(letter, /\[One sentence on why this role and this company, in your own words\.\]/);
  assert.ok(!/TypeScript|Accessibility/.test(letter), 'no skill your resume doesn’t show');
  const none = coverLetter({ job: { title: 'Analyst', company: 'Beta' }, matched: [] });
  assert.match(none, /^\[Your name\]/);
  assert.match(none, /\[Two or three things you’ve done/);
});

test('application kit: interview questions from the listing and your resume', () => {
  const t = tailorResume(RESUME, JOB);
  const q = interviewQuestions({ job: JOB, matched: t.matched, gaps: t.gaps });
  assert.equal(q.skills[0].q, 'Tell me about a time you used JavaScript and React.');
  assert.match(q.skills[0].use, /“Built a dashboard in React and JS that cut report time by 40%\.” Tell it/);
  assert.deepEqual(q.missing.map(x => x.q), ['This role uses TypeScript. How would you get up to speed?', 'This role uses Accessibility. How would you get up to speed?']);
  assert.equal(q.soft.length, 2);
  assert.match(q.common[1].q, /Acme/);
  assert.ok(q.ask.length >= 3);
});
