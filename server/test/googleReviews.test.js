import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { loadConfig } from '../config.js';
import { createApp } from '../app.js';
import { setFetchOverride } from '../services/googleReviewsService.js';
import { setSilent } from '../utils/logger.js';
import { TEST_ENV } from './helpers.js';

setSilent(true);

test('GET /api/reviews/google reports missing credentials cleanly without fabricating reviews', async () => {
  const cfg = loadConfig({ ...TEST_ENV, GOOGLE_PLACES_API_KEY: '', GOOGLE_PLACE_ID: '' });
  const app = createApp(cfg);
  const res = await request(app).get('/api/reviews/google');

  assert.equal(res.status, 200);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.body.configured, false);
  assert.deepEqual(res.body.missing, ['GOOGLE_PLACES_API_KEY', 'GOOGLE_PLACE_ID']);
  assert.equal(res.body.rating, null);
  assert.equal(res.body.totalReviews, null);
  assert.deepEqual(res.body.reviews, []);
  assert.ok(res.body.profileUrl.includes('maps.app.goo.gl'));
});

test('GET /api/reviews/google returns authentic Google Places API (New) data and never leaks API key', async () => {
  const secretKey = 'SUPER_SECRET_TEST_GOOGLE_KEY_987654';
  const placeId = 'ChIJTestWildYalaPlaceId123';
  let capturedUrl = '';
  let capturedHeaders = null;

  setFetchOverride(async (url, opts) => {
    capturedUrl = url;
    capturedHeaders = opts.headers;
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          id: placeId,
          displayName: { text: 'Wild Yala Safari' },
          rating: 4.9,
          userRatingCount: 142,
          googleMapsUri: 'https://maps.google.com/?cid=1234567890',
          reviews: [
            {
              name: 'places/ChIJTest/reviews/older',
              rating: 5,
              text: { text: 'Older sunrise safari review.' },
              authorAttribution: {
                displayName: 'Liam K.',
                uri: 'https://www.google.com/maps/contrib/110',
                photoUri: 'https://lh3.googleusercontent.com/a/older',
              },
              publishTime: '2026-09-10T06:00:00Z',
              relativePublishTimeDescription: '3 months ago',
            },
            {
              name: 'places/ChIJTest/reviews/newest',
              rating: 5,
              text: { text: 'Unforgettable sunrise safari with two leopard sightings and a patient local guide.' },
              authorAttribution: {
                displayName: 'Elena M.',
                uri: 'https://www.google.com/maps/contrib/111',
                photoUri: 'https://lh3.googleusercontent.com/a/example',
              },
              publishTime: '2026-11-18T08:15:00Z',
              relativePublishTimeDescription: 'a month ago',
            },
          ],
        };
      },
    };
  });

  try {
    const cfg = loadConfig({
      ...TEST_ENV,
      GOOGLE_PLACES_API_KEY: secretKey,
      GOOGLE_PLACE_ID: placeId,
    });
    const app = createApp(cfg);
    const res = await request(app).get('/api/reviews/google');

    assert.equal(res.status, 200);
    assert.ok(capturedUrl.includes(`places/${placeId}`));
    assert.equal(capturedHeaders['X-Goog-Api-Key'], secretKey);
    assert.ok(capturedHeaders['X-Goog-FieldMask'].includes('reviews'));

    assert.equal(res.body.configured, true);
    assert.equal(res.body.unavailable, false);
    assert.equal(res.body.rating, 4.9);
    assert.equal(res.body.totalReviews, 142);
    assert.equal(res.body.profileUrl, 'https://maps.google.com/?cid=1234567890');
    assert.equal(res.body.writeReviewUrl, `https://search.google.com/local/writereview?placeid=${placeId}`);
    assert.equal(res.body.attribution, 'Powered by Google');
    assert.equal(res.body.reviews.length, 2);
    // Latest review must be sorted first
    assert.equal(res.body.reviews[0].authorName, 'Elena M.');
    assert.equal(res.body.reviews[1].authorName, 'Liam K.');
    assert.equal(res.body.reviews[0].rating, 5);
    assert.ok(res.body.reviews[0].text.includes('two leopard sightings'));
    assert.ok(!JSON.stringify(res.body).includes(secretKey), 'API key must NEVER appear in response');
  } finally {
    setFetchOverride(null);
  }
});

test('GET /api/reviews/google handles upstream API errors gracefully without crashing or leaking secrets', async () => {
  const secretKey = 'SUPER_SECRET_ERROR_KEY';
  setFetchOverride(async () => ({ ok: false, status: 403, async json() { return {}; } }));

  try {
    const cfg = loadConfig({
      ...TEST_ENV,
      GOOGLE_PLACES_API_KEY: secretKey,
      GOOGLE_PLACE_ID: 'ChIJTestWildYalaPlaceId123',
    });
    const app = createApp(cfg);
    const res = await request(app).get('/api/reviews/google');

    assert.equal(res.status, 200);
    assert.equal(res.body.configured, true);
    assert.equal(res.body.unavailable, true);
    assert.equal(res.body.rating, null);
    assert.deepEqual(res.body.reviews, []);
    assert.ok(!JSON.stringify(res.body).includes(secretKey));
  } finally {
    setFetchOverride(null);
  }
});
