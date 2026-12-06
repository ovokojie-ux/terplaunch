// shared/text.js: the text helpers every page and the job pipeline lean on.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as t from '../shared/text.js';

test('escapeHtml makes text safe to put in a page', () => {
  assert.equal(t.escapeHtml(`<a href="x">Tom & Jerry's</a>`), '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
  assert.equal(t.escapeHtml(null), '');
  assert.equal(t.escapeHtml(0), '0');
});

test('decodeEntities and htmlToText turn job-board HTML into readable lines', () => {
  assert.equal(t.decodeEntities('R&amp;D &ndash; caf&eacute; &#169; &#x2603; &bogus;'), 'R&D – café © ☃ &bogus;');
  assert.equal(t.decodeEntities('&#99999999;'), ''); // not a real character
  const html = '<h2>About</h2><p>We build&nbsp;things.</p><ul><li>Python</li><li>SQL</li></ul><script>alert(1)</script>';
  assert.equal(t.htmlToText(html), 'About\n\nWe build things.\n\n• Python\n\n• SQL');
  assert.deepEqual(t.lines(t.htmlToText(html)), ['About', 'We build things.', '• Python', '• SQL']);
  // Greenhouse sends HTML that is itself escaped.
  assert.equal(t.htmlToText('&lt;p&gt;Hello&lt;/p&gt;&lt;p&gt;World&lt;/p&gt;'), 'Hello\n\nWorld');
});

test('tokenize, jaccard, shingles and simhash find near-duplicate postings', () => {
  assert.deepEqual(t.tokenize('The C++ / Node.js developer, with SQL.'), ['c++', 'node.js', 'developer', 'sql']);
  assert.ok(t.tokenize('the job', { keepStop: true }).includes('the'));
  assert.equal(t.jaccard(['a', 'b'], ['b', 'c']), 1 / 3);
  assert.equal(t.jaccard([], []), 1);
  assert.equal(t.shingles('one two three four five', 4).size, 2);
  const a = 'Build data pipelines in Python and SQL for our analytics team, working with product managers on dashboards and reporting.';
  const b = a.replace('dashboards', 'dashboard');
  const c = 'Teach middle school science, plan lessons, grade labs and meet with parents each week during the school year.';
  assert.match(t.simhash(a), /^[0-9a-f]{16}$/);
  assert.ok(t.simhashDistance(t.simhash(a), t.simhash(b)) < t.simhashDistance(t.simhash(a), t.simhash(c)));
  assert.equal(t.simhashDistance(t.simhash(a), t.simhash(a)), 0);
  assert.equal(t.simhashDistance('', t.simhash(a)), 64);
  assert.equal(t.hashString('x'), t.hashString('x'));
  assert.notEqual(t.hashString('x'), t.hashString('y'));
});

test('slugify, truncate, escapeRegex and normalizeWhitespace', () => {
  assert.equal(t.slugify('  Café Analyst — Entry Level! '), 'cafe-analyst-entry-level');
  assert.equal(t.slugify('x'.repeat(100)).length, 80);
  assert.equal(t.truncate('short', 10), 'short');
  const long = 'Work with a small team on data pipelines, dashboards, and reports for the whole company.';
  const cut = t.truncate(long, 40);
  assert.ok(cut.endsWith('…') && cut.length <= 41, cut);
  assert.ok(!/[,\s]…$/.test(cut), 'no trailing comma or space before the ellipsis');
  assert.ok(new RegExp(t.escapeRegex('C++ (.NET)')).test('C++ (.NET)'));
  assert.equal(t.normalizeWhitespace('  a \n\t b  '), 'a b');
});

test('lines, isBullet and stripBullet read resume bullets', () => {
  assert.deepEqual(t.lines('a\n\n  b \n'), ['a', 'b']);
  for (const l of ['• Led a team', '- Led a team', '* Led a team', '1. Led a team', '2) Led a team', '➤ Led a team']) {
    assert.ok(t.isBullet(l), l);
    assert.equal(t.stripBullet(l), 'Led a team');
  }
  assert.ok(!t.isBullet('Led a team'));
  assert.ok(!t.isBullet('-5% costs')); // a minus sign right before a number isn't a bullet
});

test('timeAgo and formatMoney', () => {
  const now = Date.parse('2026-12-06T12:00:00Z');
  assert.equal(t.timeAgo('2026-12-06T11:59:30Z', now), 'just now');
  assert.equal(t.timeAgo('2026-12-06T11:00:00Z', now), '1 hour ago');
  assert.equal(t.timeAgo('2026-12-03T12:00:00Z', now), '3 days ago');
  assert.equal(t.timeAgo('2026-12-20T12:00:00Z', now), 'in 2 weeks');
  assert.equal(t.timeAgo('2025-11-01T12:00:00Z', now), '1 year ago');
  assert.equal(t.timeAgo('not a date', now), '');
  assert.equal(t.formatMoney(85000), '$85k');
  assert.equal(t.formatMoney(950.4), '$950');
  assert.equal(t.formatMoney(null), '');
  assert.equal(t.formatMoney('x'), '');
});
