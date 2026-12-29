/**
 * Official Google Places API (New) v1 integration for WILD YALA SAFARI Google Reviews.
 *
 * Security & Google Maps Platform Terms compliance:
 * - Credentials (`GOOGLE_PLACES_API_KEY`, `GOOGLE_PLACE_ID`) remain strictly server-side.
 * - Reviews are fetched dynamically on demand (never stored long-term in a database or on disk).
 * - Concurrent identical requests share a single in-flight promise to avoid burst duplication.
 * - Original review text, star ratings, publication times, and author attributions are preserved verbatim.
 * - Never fabricates ratings, review counts, or testimonials when credentials are absent or upstream fails.
 */
import { log } from '../utils/logger.js';

const PLACES_API_BASE = 'https://places.googleapis.com/v1/places';
const FIELD_MASK = 'id,displayName,rating,userRatingCount,googleMapsUri,reviews';
const FETCH_TIMEOUT_MS = 8000;

let fetchOverride = null;
const inFlight = new Map();

/** Test hook: inject a custom fetch implementation without hitting the network. */
export function setFetchOverride(fn) {
  fetchOverride = fn;
  inFlight.clear();
}

export function buildWriteReviewUrl(placeId, explicitUrl, fallbackUrl) {
  if (explicitUrl) return explicitUrl;
  if (placeId) return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
  return fallbackUrl;
}

function normaliseReview(raw, fallbackProfileUrl, index) {
  const text = (raw?.text?.text || raw?.originalText?.text || '').trim();
  const rating = Number(raw?.rating);
  const author = raw?.authorAttribution || {};
  return {
    id: raw?.name || `google-review-${index}`,
    rating: Number.isFinite(rating) ? Math.max(1, Math.min(5, rating)) : null,
    text,
    authorName: author.displayName || 'Google Guest',
    authorUrl: author.uri || '',
    authorPhoto: author.photoUri || '',
    publishTime: raw?.publishTime || '',
    relativeTime: raw?.relativePublishTimeDescription || '',
    reviewUrl: raw?.googleMapsUri || fallbackProfileUrl,
  };
}

/**
 * Retrieve live Google Business Profile summary & available reviews via Google Places API (New).
 * Always returns a predictable structured payload and never leaks secrets or throws raw upstream errors.
 */
export async function fetchGoogleReviews(cfg) {
  const gr = cfg?.googleReviews || {};
  const apiKey = String(gr.apiKey || '').trim();
  const placeId = String(gr.placeId || '').trim();
  const defaultProfileUrl = gr.profileUrl || 'https://maps.app.goo.gl/ZcMr5eEC11MMNrmQ7?g_st=aw';
  const defaultWriteUrl = buildWriteReviewUrl(placeId, gr.writeReviewUrl, defaultProfileUrl);

  const missing = [];
  if (!apiKey) missing.push('GOOGLE_PLACES_API_KEY');
  if (!placeId) missing.push('GOOGLE_PLACE_ID');

  if (missing.length) {
    return {
      configured: false,
      unavailable: false,
      missing,
      businessName: 'Wild Yala Safari',
      rating: null,
      totalReviews: null,
      reviews: [],
      profileUrl: defaultProfileUrl,
      writeReviewUrl: defaultWriteUrl,
      attribution: 'Powered by Google',
    };
  }

  // Deduplicate simultaneous in-flight requests without caching review content after completion
  if (inFlight.has(placeId)) return inFlight.get(placeId);

  const work = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const doFetch = fetchOverride || globalThis.fetch;
      const url = `${PLACES_API_BASE}/${encodeURIComponent(placeId)}?languageCode=en`;
      const res = await doFetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': FIELD_MASK,
        },
      });

      if (!res.ok) {
        log.warn(`Google Places API returned HTTP ${res.status} for configured Place ID.`);
        return {
          configured: true,
          unavailable: true,
          missing: [],
          businessName: 'Wild Yala Safari',
          rating: null,
          totalReviews: null,
          reviews: [],
          profileUrl: defaultProfileUrl,
          writeReviewUrl: defaultWriteUrl,
          attribution: 'Powered by Google',
        };
      }

      const data = await res.json();
      const profileUrl = data?.googleMapsUri || defaultProfileUrl;
      const writeReviewUrl = buildWriteReviewUrl(data?.id || placeId, gr.writeReviewUrl, profileUrl);
      const ratingNum = Number(data?.rating);
      const totalNum = Number(data?.userRatingCount);

      const reviews = Array.isArray(data?.reviews)
        ? data.reviews
            .map((r, i) => normaliseReview(r, profileUrl, i))
            .filter((r) => r.rating !== null && (r.text.length > 0 || r.authorName))
            .sort((a, b) => {
              const ta = a.publishTime ? Date.parse(a.publishTime) : 0;
              const tb = b.publishTime ? Date.parse(b.publishTime) : 0;
              return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
            })
        : [];

      return {
        configured: true,
        unavailable: false,
        missing: [],
        businessName: data?.displayName?.text || 'Wild Yala Safari',
        rating: Number.isFinite(ratingNum) ? +ratingNum.toFixed(1) : null,
        totalReviews: Number.isFinite(totalNum) ? Math.round(totalNum) : null,
        reviews,
        profileUrl,
        writeReviewUrl,
        attribution: 'Powered by Google',
      };
    } catch (err) {
      log.warn(`Google Places API fetch failed: ${err?.name === 'AbortError' ? 'timeout' : err?.message || 'network error'}`);
      return {
        configured: true,
        unavailable: true,
        missing: [],
        businessName: 'Wild Yala Safari',
        rating: null,
        totalReviews: null,
        reviews: [],
        profileUrl: defaultProfileUrl,
        writeReviewUrl: defaultWriteUrl,
        attribution: 'Powered by Google',
      };
    } finally {
      clearTimeout(timer);
      inFlight.delete(placeId);
    }
  })();

  inFlight.set(placeId, work);
  return work;
}
