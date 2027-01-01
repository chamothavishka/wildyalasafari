/**
 * Lightweight entry for the pre-rendered static blog pages (/blog and /blog/<slug>).
 *
 * All article/listing content is already in the HTML so the pages render completely
 * without JavaScript. This entry only attaches blog styles and privacy-safe GA4
 * (which stays completely dormant until VITE_GA_MEASUREMENT_ID is configured).
 */
import './styles/blog.css';
import { initAnalytics } from './lib/analytics.js';

initAnalytics();
