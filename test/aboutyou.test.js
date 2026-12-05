// E1: the "About you" game. Every answer points at real fields, answers are cleaned before saving,
// and the ranking follows the answers (and doesn't favor a field just because it shows up more).
process.env.DB_PATH = ':memory:';
process.env.SCHEDULER = '0';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME, SUBJECTS, VALUES, EXAM_FIELDS, ABOUT_YOU_STATUS } from '../shared/data/about-you.js';
import { FIELDS } from '../shared/data/fields.js';
import { sanitizeFind, rankFields, examFields, progress } from '../shared/aboutYou.js';
import { sanitizeProfile, emptyProfile, mergeProfile } from '../shared/profile.js';
import { examList } from '../shared/examCredit.js';

const FIELD_IDS = new Set(FIELDS.map(f => f.id));

test('about you: every answer points at real fields, and the game is fair', () => {
  assert.equal(ABOUT_YOU_STATUS.draft, true);
  const ids = new Set();
  const seen = {};
  for (const p of GAME) {
    assert.ok(!ids.has(p.id), `${p.id} is unique`); ids.add(p.id);
    for (const s of [p.a, p.b]) {
      assert.ok(s.text.length > 8 && s.text.length < 60, s.text);
      assert.ok(s.fields.length >= 1 && s.fields.length <= 2);
      s.fields.forEach(f => { assert.ok(FIELD_IDS.has(f) && f !== 'own-path', f); seen[f] = (seen[f] || 0) + 1; });
    }
  }
  for (const f of FIELDS.filter(x => x.id !== 'own-path')) assert.ok(seen[f.id] >= 2, `${f.id} shows up in at least two pairs`);
  for (const x of [...SUBJECTS, ...VALUES]) x.fields.forEach(f => assert.ok(FIELD_IDS.has(f), `${x.id}: ${f}`));
  for (const [, fields] of EXAM_FIELDS) fields.forEach(f => assert.ok(FIELD_IDS.has(f), f));
});

test('about you: most AP and IB exams hint at a field', () => {
  const all = [...examList('ap'), ...examList('ib')];
  const none = all.filter(e => !examFields(e.id).length).map(e => e.id);
  assert.ok(none.length <= all.length * 0.25, `only a few exams point nowhere: ${none.join(', ')}`);
  assert.deepEqual(examFields('ap:biology'), ['life', 'health']);
  assert.deepEqual(examFields('ap:computer-science-a'), ['computing']);
});

test('about you: answers are cleaned before they are saved', () => {
  const f = sanitizeFind({
    game: { 'app-bridge': 'a', 'not-a-pair': 'a', 'teach-listen': 'maybe', 'robot-stars': 'both' },
    subjects: ['math', 'math', 'nope', 'biology', 'physics', 'art', 'music'],
    values: ['pay', 'helping', 'fake', 'world', 'puzzles'],
    exams: [{ kind: 'ap', exam: 'ap:biology', score: '5' }, { kind: 'ap', exam: 'ap:not-real', score: 5 }, { kind: 'ap', exam: 'ap:math-calculus-ab', score: 9 }],
    college: [{ name: 'PSY 101, Montgomery College', credits: 40, code: 'psyc100' }, { name: '' }],
    doneAt: '2026-12-05T10:00:00.000Z', extra: 'dropped',
  });
  assert.deepEqual(f.game, { 'app-bridge': 'a', 'robot-stars': 'both' });
  assert.deepEqual(f.subjects, ['math', 'biology', 'physics', 'art']);
  assert.deepEqual(f.values, ['pay', 'helping', 'world']);
  assert.deepEqual(f.exams, [{ kind: 'ap', exam: 'ap:biology', score: 5 }, { kind: 'ap', exam: 'ap:math-calculus-ab', score: null }]);
  assert.deepEqual(f.college, [{ name: 'PSY 101, Montgomery College', credits: 6, code: '' }]);
  assert.equal(f.extra, undefined);
  assert.deepEqual(sanitizeFind(null), { game: {}, subjects: [], values: [], exams: [], college: [], doneAt: null });
});

test('about you: the answers are part of the profile', () => {
  assert.deepEqual(emptyProfile().find, sanitizeFind({}));
  const p = sanitizeProfile({ stage: 'hs', find: { subjects: ['math', 'bogus'], game: { 'app-bridge': 'b' } } });
  assert.deepEqual(p.find.subjects, ['math']);
  const merged = mergeProfile(p, { find: { values: ['helping'] } });
  assert.deepEqual(merged.find.subjects, ['math'], 'saving one part keeps the others');
  assert.deepEqual(merged.find.values, ['helping']);
});

test('about you: the ranking follows the answers', () => {
  assert.deepEqual(rankFields({}), []);
  const techie = rankFields({ game: { 'app-bridge': 'a', 'hackers-community': 'a', 'robot-stars': 'a', 'park-poster': 'b' }, subjects: ['computer-science'], exams: [{ kind: 'ap', exam: 'ap:computer-science-a' }] });
  assert.equal(techie[0].id, 'computing');
  assert.equal(techie[0].level, 'strong');
  assert.ok(techie[0].reasons.some(r => /build an app/.test(r)));
  assert.ok(techie[0].reasons.some(r => /AP Computer Science A/.test(r)));

  const helper = rankFields({ game: { 'court-patient': 'b', 'hackers-community': 'b', 'medicine-economy': 'a', 'teach-listen': 'b' }, subjects: ['biology', 'health'], values: ['helping'] });
  assert.equal(helper[0].id, 'health');

  // Saying "neither" to everything gives nothing to rank; "both" counts half for each side.
  assert.deepEqual(rankFields({ game: Object.fromEntries(GAME.map(p => [p.id, 'neither'])) }), []);
  const both = rankFields({ game: { 'app-bridge': 'both' } });
  assert.deepEqual(both.map(r => r.id).sort(), ['computing', 'engineering']);
  assert.equal(both[0].score, both[1].score);

  // Values like pay don't push a field.
  assert.deepEqual(rankFields({ values: ['pay', 'stable'] }), []);
  // "Design your own" is never ranked.
  assert.ok(!techie.some(r => r.id === 'own-path'));
  assert.deepEqual(progress({ game: { 'app-bridge': 'a' }, subjects: ['math'] }), { answered: 1, of: GAME.length, subjects: 1, values: 0, exams: 0, done: false });
});

test('about you: the page is in the Find it menu and loads', async () => {
  const { SECTIONS } = await import('../public/js/features.js');
  const e1 = SECTIONS.find.groups.flatMap(([, l]) => l).find(f => f.id === 'E1');
  assert.equal(e1.now, true);
  assert.equal(e1.href, '/find/about-you');
  assert.match(fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8'), /renderAboutYou/);
  const { createApp } = await import('../server/index.js');
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const res = await fetch(`${base}/find/about-you`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /css\/findit\.css/);
    for (const f of ['/shared/aboutYou.js', '/shared/data/about-you.js', '/css/findit.css', '/js/pages/aboutyou.js']) assert.equal((await fetch(base + f)).status, 200, f);
  } finally { server.close(); }
});
