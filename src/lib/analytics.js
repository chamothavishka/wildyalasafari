/**
 * Google Analytics 4 (GA4) loader — zero-dependency and CSP-compatible.
 *
 * Remains completely dormant (zero external requests) until you configure your
 * real Measurement ID in `.env` / hosting environment variables:
 *   VITE_GA4_MEASUREMENT_ID=G-XXXXXXXXXX
 *   GA_MEASUREMENT_ID=G-XXXXXXXXXX   (enables GA4 in Express Helmet CSP)
 *
 * Never uses inline <script> injection and never ships a fabricated tracking ID.
 */

const GA4_ID_RE = /^G-[A-Z0-9]+$/i;
let initialized = false;

export function getGa4MeasurementId() {
  const raw = (import.meta.env && import.meta.env.VITE_GA4_MEASUREMENT_ID) || '';
  const id = String(raw).trim();
  return GA4_ID_RE.test(id) ? id : '';
}

export function initAnalytics() {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return false;
  const measurementId = getGa4MeasurementId();
  if (!measurementId) return false;

  // Respect browsers explicitly sending Do Not Track ("1")
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return false;

  initialized = true;
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);

  gtag('js', new Date());
  gtag('config', measurementId, {
    anonymize_ip: true,
    page_location: window.location.href,
    page_title: document.title,
  });

  return true;
}
