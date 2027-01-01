import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { makeLimiters, originGuard } from './middleware/security.js';
import { apiNotFound, errorHandler } from './middleware/errors.js';
import { authRoutes } from './routes/auth.js';
import { inquiryRoutes } from './routes/inquiries.js';
import { bookingRoutes } from './routes/bookings.js';
import { paymentRoutes } from './routes/payments.js';
import { reviewRoutes } from './routes/reviews.js';
import { resetPageRoutes } from './routes/resetPage.js';
import { randomToken } from './utils/ids.js';
import { log } from './utils/logger.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DIST_DIR = path.resolve(here, '../dist');

/** Build the Express app. It serves the API under /api and the built website (dist/) from the same origin. */
export function createApp(config) {
  const cfg = { ...config };
  if (!cfg.jwtSecret && !cfg.isProd) cfg.jwtSecret = randomToken(32); // dev/test only: sessions end when the server restarts

  const limiters = makeLimiters(cfg);
  const app = express();
  app.disable('x-powered-by');
  if (cfg.trustProxy) app.set('trust proxy', cfg.trustProxy);

  const payhereHosts = ['https://sandbox.payhere.lk', 'https://www.payhere.lk'];
  const hasGa4 = Boolean(cfg.analytics && cfg.analytics.ga4Id);
  const gaScriptHosts = hasGa4 ? ['https://www.googletagmanager.com'] : [];
  const gaConnectHosts = hasGa4 ? ['https://www.google-analytics.com', 'https://region1.google-analytics.com', 'https://www.googletagmanager.com'] : [];
  const gaImgHosts = hasGa4 ? ['https://www.google-analytics.com'] : [];

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", ...gaScriptHosts],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https://lh3.googleusercontent.com', ...gaImgHosts],
          mediaSrc: ["'self'", 'blob:'],
          connectSrc: ["'self'", ...cfg.corsOrigins, ...gaConnectHosts],
          workerSrc: ["'self'", 'blob:'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'self'"],
          formAction: ["'self'", ...payhereHosts],
          ...(cfg.cookieSecure ? { upgradeInsecureRequests: [] } : {}),
        },
      },
      crossOriginEmbedderPolicy: false, // the site loads Google Fonts
      hsts: cfg.cookieSecure ? { maxAge: 31536000, includeSubDomains: true } : false,
    }),
  );
  app.use(compression());

  // ---- SEO canonical domain (HTTPS + www.wildyalasafari.com) & clean URL redirects
  const canonicalHost = (cfg.canonicalHost || 'www.wildyalasafari.com').toLowerCase();
  const apexHost = canonicalHost.startsWith('www.') ? canonicalHost.slice(4) : '';
  const canonicalizePath = (pathname) => {
    if (pathname === '/index.html') return '/';
    if (pathname === '/booking.html' || pathname === '/booking/') return '/booking';
    if (pathname === '/blog.html' || pathname === '/blog/') return '/blog';
    if (pathname.startsWith('/blog/')) {
      const slug = pathname
        .slice('/blog/'.length)
        .replace(/\.html$/i, '')
        .replace(/\/+$/, '');
      if (slug && !slug.includes('/')) return `/blog/${slug}`;
    }
    return pathname;
  };
  app.use((req, res, next) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api/')) return next();

    const rawHost = String(req.headers.host || '').split(':')[0].toLowerCase();
    const qIdx = req.originalUrl.indexOf('?');
    const qs = qIdx >= 0 ? req.originalUrl.slice(qIdx) : '';
    const cleanPath = canonicalizePath(req.path);

    // Production domain & HTTPS enforcement: http:// and non-www apex -> https://www.wildyalasafari.com
    if (cfg.isProd && !cfg.isTest && (rawHost === apexHost || rawHost === canonicalHost)) {
      const needsHttps = req.protocol !== 'https';
      const needsWww = Boolean(apexHost && rawHost === apexHost);
      if (needsHttps || needsWww || cleanPath !== req.path) {
        return res.redirect(301, `https://${canonicalHost}${cleanPath}${qs}`);
      }
    }

    // Clean canonical HTML paths (/index.html -> /, /booking.html -> /booking) on any host
    if (cleanPath !== req.path) {
      return res.redirect(301, `${cleanPath}${qs}`);
    }

    // Prevent indexing of authentication/utility routes via X-Robots-Tag header
    if (req.path === '/login' || req.path === '/login/' || req.path === '/login.html' || req.path === '/reset-password') {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    return next();
  });

  if (cfg.corsOrigins.length) {
    app.use('/api', cors({ origin: cfg.corsOrigins, credentials: true, methods: ['GET', 'POST', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Idempotency-Key', 'Authorization'], maxAge: 600 }));
  }
  app.use(cookieParser());

  // ---- API (never indexed by search engines)
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });
  app.use('/api', limiters.api, express.json({ limit: '20kb' }), express.urlencoded({ extended: false, limit: '20kb' }), originGuard(cfg));
  app.get('/api/health', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    const dbUp = mongoose.connection.readyState === 1;
    res.status(dbUp ? 200 : 503).json({
      status: dbUp ? 'ok' : 'degraded',
      database: dbUp ? 'up' : 'down',
      payments: cfg.payhere.enabled ? cfg.payhere.mode : 'not configured',
      email: cfg.email.enabled ? 'configured' : 'not configured',
      googleReviews: cfg.googleReviews.enabled ? 'configured' : 'not configured',
    });
  });
  app.use('/api/auth', authRoutes(cfg, limiters));
  app.use('/api/bookings', bookingRoutes(cfg, limiters));
  app.use('/api/inquiries', inquiryRoutes(cfg, limiters));
  app.use('/api/payments', paymentRoutes(cfg));
  app.use('/api/reviews', reviewRoutes(cfg));
  app.use('/api', apiNotFound);

  // ---- password-reset page linked from the reset e-mail
  app.use('/reset-password', express.urlencoded({ extended: false, limit: '4kb' }));
  app.use(resetPageRoutes(cfg, limiters));

  // ---- the website (built by `npm run build`)
  if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    // Serve /blog directly from dist/blog.html BEFORE express.static so the existing dist/blog/
    // directory never triggers serve-static's directory 301 redirect to /blog/.
    const blogIndexHtml = path.join(DIST_DIR, 'blog.html');
    app.get('/blog', (req, res, next) => {
      if (!fs.existsSync(blogIndexHtml)) return next();
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(blogIndexHtml);
    });
    app.use(
      express.static(DIST_DIR, {
        extensions: ['html'],
        index: 'index.html',
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.endsWith('robots.txt') || filePath.endsWith('sitemap.xml')) {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          } else if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'public, max-age=86400');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      }),
    );
    app.use((req, res, next) => {
      if (req.method === 'GET' && !path.extname(req.path) && req.accepts('html')) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        return res.status(404).sendFile(path.join(DIST_DIR, 'index.html'));
      }
      return next();
    });
  } else if (!cfg.isTest) {
    log.warn('dist/ not found — run "npm run build" to serve the website from this server (the API still works).');
  }

  app.use(errorHandler);
  return app;
}
