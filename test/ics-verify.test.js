import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIcs, buildIcs } from '../server/events/ics.js';
import { scamSignals, computeTrust } from '../server/pipeline/verify.js';
import { zonedToUtc } from '../server/events/time.js';

test('time zones handle DST', () => {
  assert.equal(zonedToUtc(2026, 7, 1, 9, 0, 0).toISOString(), '2026-07-01T13:00:00.000Z');
  assert.equal(zonedToUtc(2026, 12, 1, 9, 0, 0).toISOString(), '2026-12-01T14:00:00.000Z');
});

test('ICS parse with TZID and weekly recurrence; build with alarms', () => {
  const y = new Date().getFullYear() + 1;
  const ics = `BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:abc\r\nSUMMARY:Club meeting\\, weekly\r\nDTSTART;TZID=America/New_York:${y}0105T180000\r\nDTEND;TZID=America/New_York:${y}0105T190000\r\nRRULE:FREQ=WEEKLY;COUNT=3\r\nLOCATION:Room 1\r\nEND:VEVENT\r\nEND:VCALENDAR`;
  const ev = parseIcs(ics, { horizonDays: 800 });
  assert.equal(ev.length, 3);
  assert.equal(ev[0].name, 'Club meeting, weekly');
  assert.equal(ev[0].startsAt, `${y}-01-05T23:00:00.000Z`);
  const out = buildIcs([{ uid: 'x', title: 'T', startsAt: ev[0].startsAt, alarms: [60] }]);
  assert.match(out, /BEGIN:VALARM[\s\S]*TRIGGER:-PT60M/);
});

test('scam detection and trust levels', async () => {
  assert.ok(scamSignals('Interview on Telegram. We will send a check to deposit to purchase equipment.').length >= 2);
  assert.equal(scamSignals('Join our engineering team building satellites.').length, 0);
  const now = new Date().toISOString();
  const good = await computeTrust({ company: 'Acme', company_domain: 'acme.example', apply_url: 'https://boards.greenhouse.io/acme/jobs/1', description: 'x'.repeat(900), analysis_json: '{"salary":{"min":1}}' },
    [{ is_direct: 1, status: 'active', platform: 'greenhouse', last_seen_at: now, last_checked_at: now }], { checkDomain: false });
  assert.equal(good.level, 'verified');
  const bad = await computeTrust({ company: 'Quick', apply_url: 'https://x.example', description: 'Interview on Telegram; deposit a check to buy equipment; email me at a@gmail.com' }, [{ is_direct: 0, status: 'active', platform: 'web', last_seen_at: now }], { checkDomain: false });
  assert.equal(bad.level, 'flagged');
});
