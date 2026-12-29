import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../app.js';
import { loadConfig } from '../config.js';

function makeCfg(overrides = {}) {
  return {
    ...loadConfig({ NODE_ENV: 'test', SITE_URL: 'https://www.wildyalasafari.com' }),
    ...overrides,
  };
}

test('SEO redirects: /index.html and /booking.html 301 to clean canonical URLs preserving query strings', async () => {
  const app = request(createApp(makeCfg()));

  const rHome = await app.get('/index.html');
  assert.equal(rHome.status, 301);
  assert.equal(rHome.headers.location, '/');

  const rBook = await app.get('/booking.html?s=morning.hilux.2.0.0.LKR');
  assert.equal(rBook.status, 301);
  assert.equal(rBook.headers.location, '/booking?s=morning.hilux.2.0.0.LKR');

  const rBookSlash = await app.get('/booking/');
  assert.equal(rBookSlash.status, 301);
  assert.equal(rBookSlash.headers.location, '/booking');
});

test('SEO redirects: production enforces HTTPS and www.wildyalasafari.com canonical host', async () => {
  const app = request(
    createApp(
      makeCfg({
        nodeEnv: 'production',
        isProd: true,
        isTest: false,
        trustProxy: 1,
        cookieSecure: true,
        siteUrl: 'https://www.wildyalasafari.com',
        canonicalHost: 'www.wildyalasafari.com',
      })
    )
  );

  // Non-www apex -> 301 https://www.wildyalasafari.com/
  const apex = await app.get('/').set('Host', 'wildyalasafari.com').set('X-Forwarded-Proto', 'https');
  assert.equal(apex.status, 301);
  assert.equal(apex.headers.location, 'https://www.wildyalasafari.com/');

  // HTTP on www -> 301 HTTPS
  const httpWww = await app.get('/booking?s=fullday.cruiser.4.0.0.USD').set('Host', 'www.wildyalasafari.com').set('X-Forwarded-Proto', 'http');
  assert.equal(httpWww.status, 301);
  assert.equal(httpWww.headers.location, 'https://www.wildyalasafari.com/booking?s=fullday.cruiser.4.0.0.USD');

  // API endpoints are NEVER redirected (PayHere webhooks & healthchecks must pass directly)
  const api = await app.get('/api/health').set('Host', 'wildyalasafari.com').set('X-Forwarded-Proto', 'https');
  assert.notEqual(api.status, 301);
  assert.equal(api.headers['x-robots-tag'], 'noindex, nofollow');
});

test('SEO indexing directives: API, login, and reset-password send X-Robots-Tag noindex, nofollow', async () => {
  const app = request(createApp(makeCfg()));

  const api = await app.get('/api/health');
  assert.equal(api.headers['x-robots-tag'], 'noindex, nofollow');

  const reset = await app.get('/reset-password');
  assert.equal(reset.headers['x-robots-tag'], 'noindex, nofollow');

  const login = await app.get('/login.html');
  assert.equal(login.headers['x-robots-tag'], 'noindex, nofollow');
});

test('CSP stays strict without GA4 and allows Google Analytics only when a valid GA4 ID is configured', async () => {
  const noGa = await request(createApp(makeCfg())).get('/api/health');
  assert.match(noGa.headers['content-security-policy'], /script-src 'self'(;|$)/);

  const withGa = await request(
    createApp(
      makeCfg({
        analytics: { ga4Id: 'G-TEST12345' },
      })
    )
  ).get('/api/health');
  assert.match(withGa.headers['content-security-policy'], /script-src 'self' https:\/\/www\.googletagmanager\.com/);
  assert.match(withGa.headers['content-security-policy'], /https:\/\/www\.google-analytics\.com/);
});
