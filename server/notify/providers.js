// Delivery providers. Email: any SMTP server (SendGrid, Mailgun, Amazon SES, Postmark, Gmail app password…).
// SMS: Twilio REST API. Without credentials, messages are written to the outbox table + console ("log" mode),
// so the full flow can be developed and tested without sending anything.

import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { getDb, nowIso } from '../db.js';

let transport;
export function emailConfigured() {
  const e = config.email;
  return !!(e.smtpUrl || (e.smtpUser && e.smtpPass));
}
function mailer() {
  const e = config.email;
  if (!emailConfigured()) return null;
  if (!transport) {
    if (e.smtpUrl) transport = nodemailer.createTransport(e.smtpUrl);
    else {
      // Gmail shows app passwords in groups of four ("abcd efgh ijkl mnop"); the spaces aren't part of it.
      const pass = /gmail\.com$/i.test(e.smtpHost) ? e.smtpPass.replace(/\s+/g, '') : e.smtpPass;
      transport = nodemailer.createTransport({ host: e.smtpHost, port: e.smtpPort, secure: e.smtpPort === 465, auth: { user: e.smtpUser, pass } });
    }
  }
  return transport;
}

export function providerStatus() {
  return {
    email: emailConfigured() ? 'smtp' : 'log',
    sms: config.sms.twilioSid && config.sms.twilioToken && (config.sms.twilioFrom || config.sms.twilioMessagingServiceSid) ? 'twilio' : 'log',
  };
}

function record(channel, to, subject, body, provider, status, providerId = null, error = null) {
  getDb().prepare('INSERT INTO outbox (channel, to_addr, subject, body, provider, provider_id, status, error, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(channel, to, subject || null, body, provider, providerId, status, error, nowIso());
}

/** `logAs` replaces the subject/body kept in the outbox table (used so sign-in codes are never stored). */
export async function sendEmail({ to, subject, text, html, logAs = null }) {
  const m = mailer();
  const kept = logAs || { subject, body: text };
  if (!m) {
    record('email', to, kept.subject, kept.body, 'log', 'logged');
    console.log(`[email:log] to=${to} subject="${subject}"\n${text}\n`);
    return { provider: 'log', id: null };
  }
  try {
    const info = await m.sendMail({ from: config.email.from, to, subject, text, html });
    record('email', to, kept.subject, kept.body, 'smtp', 'sent', info.messageId);
    return { provider: 'smtp', id: info.messageId };
  } catch (e) {
    record('email', to, kept.subject, kept.body, 'smtp', 'failed', null, e.message);
    throw e;
  }
}

export async function sendSms({ to, body }) {
  const { twilioSid, twilioToken, twilioFrom, twilioMessagingServiceSid } = config.sms;
  if (providerStatus().sms !== 'twilio') {
    record('sms', to, null, body, 'log', 'logged');
    console.log(`[sms:log] to=${to}\n${body}\n`);
    return { provider: 'log', id: null };
  }
  const form = new URLSearchParams({ To: to, Body: body });
  if (twilioMessagingServiceSid) form.set('MessagingServiceSid', twilioMessagingServiceSid); else form.set('From', twilioFrom);
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    record('sms', to, null, body, 'twilio', 'failed', null, data.message || `HTTP ${res.status}`);
    throw new Error(data.message || `Twilio HTTP ${res.status}`);
  }
  record('sms', to, null, body, 'twilio', 'sent', data.sid);
  return { provider: 'twilio', id: data.sid };
}
