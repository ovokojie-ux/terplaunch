import test from 'node:test';
import assert from 'node:assert/strict';
import { extractSkills } from '../shared/skills.js';
import { analyzeJob, classifyLevel, parseClearance, parseSponsorship, parseSalaryText, parseYears, parseDeadline } from '../shared/jobAnalysis.js';
import { detectUmdTies, matchCities, locationMatchesCities } from '../shared/umd.js';

const names = t => extractSkills(t).map(s => s.name);

test('skills: avoids common false positives', () => {
  const n = names('You will excel in a fast-paced team and react quickly. Spring 2027 start. Attend networking events.');
  for (const bad of ['Excel', 'React', 'Spring', 'Computer Networking']) assert.ok(!n.includes(bad), bad);
});

test('skills: finds real skills incl. special characters', () => {
  const n = names('Experience with C/C++, C#, .NET, Node.js, React, Microsoft Excel, AWS and Security+.');
  for (const want of ['C', 'C++', 'C#', '.NET', 'Node.js', 'React', 'Excel', 'AWS', 'Security+']) assert.ok(n.includes(want), want);
});

test('levels', () => {
  assert.equal(classifyLevel({ title: 'Staff Accountant (Entry Level)' }), 'entry');
  assert.equal(classifyLevel({ title: 'Staff Accountant' }), 'entry');
  assert.equal(classifyLevel({ title: 'Staff Software Engineer' }), 'senior');
  assert.equal(classifyLevel({ title: 'Senior Software Engineer' }), 'senior');
  assert.equal(classifyLevel({ title: 'Software Engineering Intern' }), 'intern');
  assert.equal(classifyLevel({ title: 'Software Engineer II' }), 'early');
  assert.equal(classifyLevel({ title: 'Analyst', years: 5 }), 'senior');
  assert.equal(classifyLevel({ title: 'Analyst', text: 'Open to recent graduates' }), 'entry');
});

test('clearance, sponsorship, salary, years, deadline', () => {
  assert.equal(parseClearance('Active TS/SCI with full scope polygraph required').level, 'TS/SCI');
  assert.equal(parseClearance('Active TS/SCI with full scope polygraph required').activeRequired, true);
  assert.equal(parseClearance('Must be able to obtain a Secret clearance').obtainable, true);
  assert.equal(parseClearance('We value security in our products'), null);
  assert.equal(parseSponsorship('We are unable to sponsor employment visas.'), 'no');
  assert.equal(parseSponsorship('Candidates must be authorized to work without sponsorship now or in the future.'), 'no');
  assert.equal(parseSponsorship('Visa sponsorship is available for this role.'), 'yes');
  assert.equal(parseSponsorship('We do not provide free lunch.'), 'unknown');
  assert.deepEqual(parseSalaryText('Pay: $74,000 - $86,000 / year').annualMin, 74000);
  assert.equal(parseSalaryText('$25 - $30 per hour').annualMax, 62400);
  assert.equal(parseSalaryText('$80k–$95k').annualMax, 95000);
  assert.equal(parseYears('0-2 years of experience'), 0);
  assert.equal(parseYears('3+ years of relevant professional experience'), 3);
  assert.equal(parseDeadline('Applications close December 15, 2026.'), '2026-12-15');
});

test('analyzeJob splits required vs preferred and generates experiences', () => {
  const a = analyzeJob({ title: 'Data Analyst', company: 'X', location: 'Rockville, MD', description: `Responsibilities\n• Build Tableau dashboards\nRequirements\n• Bachelor's degree in Statistics or Economics\n• Experience with SQL and Python\nPreferred Qualifications\n• Experience with AWS\nSalary $60,000 - $70,000.` });
  assert.equal(a.family, 'data');
  assert.ok(a.skills.required.includes('SQL') && a.skills.required.includes('Python'));
  assert.ok(a.skills.preferred.includes('AWS'));
  assert.ok(a.majors.includes('Economics'));
  assert.ok(a.preferredExperiences.length >= 3);
  assert.equal(a.salary.annualMax, 70000);
});

test('UMD ties and locations', () => {
  assert.ok(detectUmdTies({ company: 'Lockheed Martin Corporation', title: 'Engineer', description: '', location: 'Denver, CO' }).some(t => t.type === 'recruiter'));
  assert.ok(detectUmdTies({ company: 'IonQ, Inc.', title: 'x', description: '', location: '' }).some(t => t.type === 'spinout'));
  assert.ok(detectUmdTies({ company: 'Acme', title: 'x', description: 'We love hiring University of Maryland grads.', location: '' }).some(t => t.type === 'mentions'));
  assert.equal(detectUmdTies({ company: 'Acme', title: 'x', description: 'Graduates of the University of Maryland, Baltimore School of Medicine', location: '' }).length, 0);
  assert.deepEqual(matchCities('College Park, GA'), []);
  assert.ok(locationMatchesCities('Greenbelt, MD', ['college-park']));
  assert.ok(!locationMatchesCities('Seattle, WA', ['college-park']));
});
