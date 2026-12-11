// Loose keyword search (campus calendar, clubs, jobs board): word roots, a few topic names, "or" alternatives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { keywordMatcher, keywordScorer, stem, parseQuery } from '../shared/search.js';

const m = (q, text) => keywordMatcher(q)(text);

test('search: words match by their root', () => {
  assert.equal(stem('accounting'), 'account');
  assert.equal(stem('consultants'), 'consult');
  assert.equal(stem('sales'), 'sale');
  assert.equal(stem('law'), 'law', 'short words stay whole');
  assert.ok(m('accounting', 'Meet the accountants from KPMG'));
  assert.ok(m('consultant', '180 Degrees Consulting info night'));
  assert.ok(!m('law', 'Lawn games on the mall'), 'a short word must be the whole word');
  assert.ok(m('law', 'Pre-law society'));
});

test('search: topics find their everyday names', () => {
  assert.ok(m('accounting', 'CPA exam info session'));
  assert.ok(m('sales', 'Selling yourself: a workshop'));
  assert.ok(m('finance', 'Investment banking 101'));
  assert.ok(!m('accounting', 'Hackathon kickoff'));
});

test('search: "or" means either; otherwise every word', () => {
  assert.ok(m('accounting or sales', 'Account Executive panel'));
  assert.ok(m('accounting, sales', 'Sales career night'));
  assert.ok(m('data science', 'Intro to data science'));
  assert.ok(!m('data science', 'Data visualization workshop'), 'both words needed');
  assert.ok(m('something with accounting', 'Big Four night'), 'little words are ignored');
  assert.ok(m('', 'anything'), 'empty search shows everything');
  assert.ok(m('c++', 'Learn C++ basics'));
  assert.equal(parseQuery('events about sales').length, 1);
});

test('search: the jobs board uses it', async () => {
  process.env.DB_PATH = ':memory:';
  process.env.SCHEDULER = '0';
  const src = (await import('node:fs')).readFileSync(new URL('../server/routes/api.js', import.meta.url), 'utf8');
  assert.match(src, /keywordMatcher\(/);
});

test('search: events rank by what they are about (asked Dec 11)', () => {
  const s = q => keywordScorer(q);
  const hack = { title: 'Hack Night with the Coding Club', body: 'Bring a laptop.' };
  assert.ok(s('computer science events')(hack).score > 0, 'a phrase finds its topic');
  assert.match(s('computer science')(hack).why, /“coding”.*computer science/i);
  assert.equal(s('computer science')({ title: 'Bake sale' }).score, 0);
  assert.ok(s('cs')({ title: 'Intro to CS' }).score > 0);
  const own = s('yoga')({ title: 'Yoga on the mall' }).score, related = s('wellness')({ title: 'Yoga on the mall' }).score;
  assert.ok(own > related && related > 0, 'your own word counts more than a related one');
  assert.ok(s('pizza')({ title: 'Pizza night' }).score > s('pizza')({ body: 'Pizza provided' }).score, 'the title counts more');
  assert.equal(s('theater')({ body: 'Come play board games' }).score, 0, 'ambiguous words are not synonyms');
  assert.ok(s('accounting or music')({ title: 'Jazz concert' }).score > 0);
});
