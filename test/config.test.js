// server/config.js: reading the .env file people make from .env.example.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseDotEnv } from '../server/config.js';

test('a copy of .env.example sets nothing: the notes after blank settings are not values', () => {
  const env = parseDotEnv(fs.readFileSync(new URL('../.env.example', import.meta.url), 'utf8'));
  for (const k of ['SMTP_USER', 'SMTP_PASS', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'USAJOBS_API_KEY', 'RAPIDAPI_KEY', 'TWILIO_ACCOUNT_SID', 'ANTHROPIC_API_KEY']) {
    if (k in env) assert.equal(env[k], '', `${k} should be blank, got "${env[k]}"`);
  }
  assert.equal(env.PUBLIC_URL, 'http://localhost:3000');
  assert.ok(!('EMAIL_FROM' in env), 'commented-out lines are skipped');
});

test('values, notes, quotes, Windows line endings, and a filled-in line added below a blank one', () => {
  const env = parseDotEnv([
    'SMTP_USER=                      # e.g. yourname@gmail.com',
    'SMTP_PASS=',
    'PORT=3000   # the port',
    'EMAIL_FROM="TerpLaunch <me@example.com>"',
    'HASHY="pa ss #1"',
    '# GOOGLE_CLIENT_ID=nope',
    'SMTP_USER=student@gmail.com',
    'SMTP_PASS=abcd efgh ijkl mnop\r',
    'SMTP_USER=',
  ].join('\n'));
  assert.equal(env.SMTP_USER, 'student@gmail.com', 'a later blank copy does not erase it');
  assert.equal(env.SMTP_PASS, 'abcd efgh ijkl mnop');
  assert.equal(env.PORT, '3000');
  assert.equal(env.EMAIL_FROM, 'TerpLaunch <me@example.com>');
  assert.equal(env.HASHY, 'pa ss #1');
  assert.ok(!('GOOGLE_CLIENT_ID' in env));
});

