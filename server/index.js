import express from 'express';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config, ROOT } from './config.js';
import { getDb } from './db.js';
import { api } from './routes/api.js';
import { authRouter, authOptions } from './auth.js';
import { reviewsRouter } from './reviews.js';
import { unsubscribe } from './notify/reminders.js';
import { startScheduler } from './scheduler.js';
import { escapeHtml } from '../shared/text.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  // Gzip pages, scripts, styles and API answers (about 75% smaller over the network once hosted).
  app.use(compression());

  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self'; worker-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    next();
  });
  app.use(express.json({ limit: '300kb' }));

  app.use('/api', authRouter);
  app.use('/api', reviewsRouter);
  app.use('/api', api);

  app.get('/u/:token', (req, res) => {
    const ok = unsubscribe(req.params.token);
    res.type('html').send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribed</title>
      <body style="font-family:system-ui;max-width:520px;margin:15vh auto;padding:0 16px;color:#1b1b1b"><h1 style="color:#b5121b">TerpLaunch</h1>
      <p>${ok ? 'You’re unsubscribed. We cancelled all of your scheduled reminders and won’t message you again.' : escapeHtml('That unsubscribe link is invalid or already used.')}</p><p><a href="/">Back to TerpLaunch</a></p></body>`);
  });

  const staticOpts = { maxAge: '1h', setHeaders: (res, p) => { if (p.endsWith('.mjs') || p.endsWith('.js')) res.type('text/javascript'); } };
  app.use('/shared', express.static(path.join(ROOT, 'shared'), staticOpts));
  app.use('/vendor/pdfjs', express.static(path.join(ROOT, 'node_modules/pdfjs-dist/build'), staticOpts));
  app.use('/fonts', express.static(path.join(ROOT, 'node_modules/@fontsource'), { maxAge: '30d', immutable: true }));
  app.get('/vendor/mammoth.browser.min.js', (req, res) => res.sendFile(path.join(ROOT, 'node_modules/mammoth/mammoth.browser.min.js')));
  // Page addresses handled by the front-end router
  app.get(/^\/(find|plan|launch|tools|start|me|about)(\/.*)?$/, (req, res) => res.sendFile(path.join(ROOT, 'public', 'index.html')));
  app.use(express.static(path.join(ROOT, 'public'), { maxAge: 0 }));
  app.use((req, res) => {
    // Unknown page addresses get the site's friendly "not found" page; API and file requests get JSON.
    if (req.method === 'GET' && !req.path.startsWith('/api/') && !path.extname(req.path) && req.accepts('html')) return res.status(404).sendFile(path.join(ROOT, 'public', 'index.html'));
    res.status(404).json({ error: 'Not found' });
  });
  return app;
}

// Start only when run directly (works on Windows, macOS, and Linux paths).
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  getDb();
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`TerpLaunch running at ${config.publicUrl} (port ${config.port})${config.demo ? ' — DEMO MODE: showing fictional sample data' : ''}`);
    const o = authOptions();
    console.log(`Sign-in: Google ${o.google ? 'on' : 'off (add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env)'} · email codes ${o.email === 'smtp' ? 'sent by email' : o.email === 'console' ? 'shown in this window (add SMTP_USER and SMTP_PASS to .env to email them)' : 'off'}`);
    startScheduler();
  });
}
