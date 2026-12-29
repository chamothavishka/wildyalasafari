import { Router } from 'express';
import { fetchGoogleReviews } from '../services/googleReviewsService.js';

export function reviewRoutes(cfg) {
  const r = Router();

  /**
   * GET /api/reviews/google
   * Fetches live Google Business Profile rating, review count, and available reviews
   * securely via Google Places API (New) without exposing server credentials.
   */
  r.get('/google', async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    const payload = await fetchGoogleReviews(cfg);
    res.status(200).json(payload);
  });

  return r;
}
