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
import { securityHeaders, sameSiteWrites, errorHandler, securityTxt } from './security.js';
import { rateLimit } from './ratelimit.js';
import { escapeHtml } from '../shared/text.js';
import { SECTIONS } from '../public/js/features.js';
import { FIELDS } from '../shared/data/fields.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  // Gzip pages, scripts, styles and API answers (about 75% smaller over the network once hosted).
  app.use(compression());

  app.use(securityHeaders);
  // The API: changes only from this site's own pages; no one address can flood it (about 2 requests a second,
  // well above anyone using the site); account answers are never cached.
  app.use('/api', sameSiteWrites, rateLimit('api', 1200, 600_000), (req, res, next) => {
    if (/^\/(auth|account|admin)\b/.test(req.path)) res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '300kb' }));
  app.get('/.well-known/security.txt', securityTxt);

  // One address for search engines: visits to Railway's own address go to the site's real name (PUBLIC_URL).
  const home = new URL(config.publicUrl);
  app.use((req, res, next) => {
    if (config.production && req.hostname.endsWith('.up.railway.app') && req.hostname !== home.hostname && (req.method === 'GET' || req.method === 'HEAD')) return res.redirect(301, home.origin + req.originalUrl);
    next();
  });

  // For search engines: what to read (every public page) and what to skip (personal pages, the admin page, the API).
  app.get('/robots.txt', (req, res) => res.type('text/plain').send(['User-agent: *', 'Disallow: /api/', 'Disallow: /me', 'Disallow: /u/', 'Disallow: /admin.html', 'Disallow: /styleguide.html', 'Disallow: /classic.html', '', `Sitemap: ${config.publicUrl}/sitemap.xml`, ''].join('\n')));
  app.get('/sitemap.xml', (req, res) => {
    const tools = Object.values(SECTIONS).flatMap(s => s.groups.flatMap(([, list]) => list)).filter(f => f.now && f.href?.startsWith('/') && !f.href.startsWith('/me'));
    const paths = [...new Set(['/', '/about', '/ask', '/tools', ...tools.map(f => f.href.split(/[?#]/)[0]), ...FIELDS.map(f => `/find/fields/${f.id}`)])];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `  <url><loc>${escapeHtml(config.publicUrl + p)}</loc></url>`).join('\n')}\n</urlset>\n`);
  });

  app.use('/api', authRouter);
  app.use('/api', reviewsRouter);
  app.use('/api', api);

  app.get('/u/:token', (req, res) => {
    const ok = unsubscribe(req.params.token);
    res.type('html').send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribed</title>
      <body style="font-family:system-ui;max-width:520px;margin:15vh auto;padding:0 16px;color:#1b1b1b"><h1 style="color:#b5121b">TerpLaunch</h1>
      <p>${ok ? 'You’re unsubscribed. We cancelled all of your scheduled reminders and won’t message you again.' : escapeHtml('That unsubscribe link is invalid or already used.')}</p><p><a href="/">Back to TerpLaunch</a></p></body>`);
  });

  const jsType = (res, p) => { if (p.endsWith('.mjs') || p.endsWith('.js')) res.type('text/javascript'); };
  // /shared changes with the site's own code, so browsers check it on every load like the pages that import
  // it (an unchanged file is a quick "not modified"). Caching it for an hour mixed new pages with old shared
  // files after an update, and the site couldn't start.
  app.use('/shared', express.static(path.join(ROOT, 'shared'), { maxAge: 0, setHeaders: jsType }));
  app.use('/vendor/pdfjs', express.static(path.join(ROOT, 'node_modules/pdfjs-dist/build'), { maxAge: '1h', setHeaders: jsType }));
  app.use('/fonts', express.static(path.join(ROOT, 'node_modules/@fontsource'), { maxAge: '30d', immutable: true }));
  app.get('/vendor/mammoth.browser.min.js', (req, res) => res.sendFile(path.join(ROOT, 'node_modules/mammoth/mammoth.browser.min.js')));
  // Page addresses handled by the front-end router
  app.get(/^\/(find|plan|launch|tools|start|me|about|ask|home)(\/.*)?$/, (req, res) => res.sendFile(path.join(ROOT, 'public', 'index.html')));
  app.use(express.static(path.join(ROOT, 'public'), { maxAge: 0 }));
  app.use((req, res) => {
    // Unknown page addresses get the site's friendly "not found" page; API and file requests get JSON.
    if (req.method === 'GET' && !req.path.startsWith('/api/') && !path.extname(req.path) && req.accepts('html')) return res.status(404).sendFile(path.join(ROOT, 'public', 'index.html'));
    res.status(404).json({ error: 'Not found' });
  });
  app.use(errorHandler);
  return app;
}

// Start only when run directly (works on Windows, macOS, and Linux paths).
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  getDb();
  const app = createApp();
  // A promise nobody caught is logged, not a crash that takes the site down for everyone.
  process.on('unhandledRejection', e => console.error('[unhandled]', e));
  const server = app.listen(config.port, () => {
    console.log(`TerpLaunch running at ${config.publicUrl} (port ${config.port})${config.demo ? ' — DEMO MODE: showing fictional sample data' : ''}`);
    const o = authOptions();
    console.log(`Sign-in: Google ${o.google ? 'on' : 'off (add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env)'} · email codes ${o.email === 'smtp' ? 'sent by email' : o.email === 'console' ? 'shown in this window (add SMTP_USER and SMTP_PASS to .env to email them)' : 'off'}`);
    startScheduler();
  });
  // A visitor gets 20 seconds to send their request headers and 60 for the whole request (stops slow-drip
  // connections from tying the server up). Idle connections stay open a little longer than Railway's proxy keeps them.
  server.headersTimeout = 20_000;
  server.requestTimeout = 60_000;
  server.keepAliveTimeout = 65_000;
}
