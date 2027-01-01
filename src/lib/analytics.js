/**
 * Google Analytics 4 (GA4) loader & conversion event helpers — zero-dependency and CSP-compatible.
 *
 * Remains completely dormant (zero external requests, zero document listeners) until you
 * configure your real Measurement ID in `.env` / hosting environment variables:
 *   VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX   (recommended — also enables GA4 in Express Helmet CSP)
 *   VITE_GA4_MEASUREMENT_ID=G-XXXXXXXXXX  (legacy alias, still supported)
 *   GA_MEASUREMENT_ID=G-XXXXXXXXXX        (server CSP alias)
 *
 * Privacy rules enforced here:
 * - Never sends PII (names, e-mails, phone numbers, free-text messages, form values).
 * - Never sends query strings (e.g. wa.me ?text=..., mailto: body/subject, booking ?s=).
 * - Never sends fabricated tracking IDs. Respects Do Not Track ("1").
 */

const GA4_ID_RE = /^G-[A-Z0-9]+$/i;
const EVENT_NAME_RE = /^[a-z][a-z0-9_]{0,39}$/;
const UNSAFE_PARAM_KEY_RE =
  /^(email|e_mail|email_address|phone|phone_number|telephone|tel|mobile|name|full_name|first_name|last_name|contact_name|message|message_text|notes|note|address|street_address|query|search_term|search_query|subject|body|text|comment|comments|form_value|input_value|special_requests|pickup|hotel)$/i;
const UNSAFE_STRING_VALUE_RE = /(@|\d{7,})/;

let initialized = false;
const viewedPackages = new Set();

function isDntEnabled() {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return true;
  return navigator.doNotTrack === '1' || window.doNotTrack === '1';
}

function safeLocationPath() {
  if (typeof window === 'undefined' || !window.location) return '/';
  return window.location.pathname || '/';
}

export function getGa4MeasurementId() {
  const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};
  const raw = env.VITE_GA_MEASUREMENT_ID || env.VITE_GA4_MEASUREMENT_ID || '';
  const id = String(raw).trim();
  return GA4_ID_RE.test(id) ? id : '';
}

/** Strip query strings/hashes and reject values that could carry personal data. */
function sanitizeParams(params = {}) {
  const clean = {};
  for (const [key, raw] of Object.entries(params || {})) {
    if (!key || UNSAFE_PARAM_KEY_RE.test(key) || raw === undefined || raw === null) continue;
    if (typeof raw === 'boolean') {
      clean[key] = raw;
      continue;
    }
    if (typeof raw === 'number') {
      if (Number.isFinite(raw)) clean[key] = raw;
      continue;
    }
    if (typeof raw === 'string') {
      let value = raw.split('#')[0];
      // Keep pathname-like values only (never ?text=..., mailto bodies or query strings)
      if (value.includes('?')) value = value.slice(0, value.indexOf('?'));
      value = value.slice(0, 100);
      if (!value || UNSAFE_STRING_VALUE_RE.test(value)) continue;
      clean[key] = value;
    } else if (Array.isArray(raw)) {
      const items = raw
        .slice(0, 5)
        .map((entry) => {
          if (!entry || typeof entry !== 'object') return null;
          return sanitizeParams(entry);
        })
        .filter((entry) => entry && Object.keys(entry).length > 0);
      if (items.length) clean[key] = items;
    }
  }
  clean.page_path = safeLocationPath();
  return clean;
}

/** Low-level safe GA4 event dispatcher. No-ops when GA4 is disabled or DNT is active. */
export function trackEvent(name, params = {}) {
  if (!initialized || typeof window === 'undefined' || typeof window.gtag !== 'function' || isDntEnabled()) return false;
  if (typeof name !== 'string' || !EVENT_NAME_RE.test(name)) return false;
  window.gtag('event', name, sanitizeParams(params));
  return true;
}

/** Standard GA4 view_item for a safari package or Signature Collection experience (deduped per page). */
export function trackPackageView({ id, name, category = 'Safari Packages', price, currency = 'LKR' } = {}, locationOverride = '') {
  if (!id || !name) return false;
  const dedupKey = `${safeLocationPath()}#${locationOverride || ''}#${id}`;
  if (viewedPackages.has(dedupKey)) return false;
  viewedPackages.add(dedupKey);

  const numericPrice = Number(price);
  const item = {
    item_id: String(id),
    item_name: String(name),
    item_category: String(category),
  };
  if (Number.isFinite(numericPrice) && numericPrice > 0) item.price = numericPrice;

  const payload = {
    currency: String(currency || 'LKR').toUpperCase(),
    items: [item],
    package_id: String(id),
    package_category: String(category),
  };
  if (Number.isFinite(numericPrice) && numericPrice > 0) payload.value = numericPrice;
  return trackEvent('view_item', payload);
}

/** GA4 generate_lead — fire ONCE after client-side validation succeeds. Never pass raw form fields. */
export function trackEnquirySubmit({ method = 'form', formLocation = 'contact', packageId } = {}) {
  return trackEvent('generate_lead', {
    lead_method: String(method || 'form'),
    form_location: String(formLocation || 'contact'),
    ...(packageId ? { package_id: String(packageId) } : {}),
  });
}

/** Explicit channel click helper for non-<a> handlers (window.open / location.href mailto). */
export function trackChannelClick(channel, location = 'body') {
  const eventName = channel === 'whatsapp' ? 'whatsapp_click' : channel === 'email' ? 'email_click' : null;
  if (!eventName) return false;
  return trackEvent(eventName, { link_location: String(location || 'body') });
}

/** Coarse non-PII placement label so conversions can be attributed to page sections. */
function deriveLinkLocation(el) {
  try {
    const tagged = el.closest('[data-track-location]');
    if (tagged) {
      const t = String(tagged.getAttribute('data-track-location') || '').trim();
      if (/^[a-z0-9_-]{1,40}$/i.test(t)) return t;
    }
    const section = el.closest('section[id], footer, header, nav, .mbar');
    if (!section) return safeLocationPath() === '/' ? 'home_body' : 'page_body';
    if (section.classList.contains('mbar')) return 'mobile_sticky_bar';
    if (section.tagName === 'FOOTER') return 'footer';
    if (section.tagName === 'HEADER') return 'header';
    if (section.tagName === 'NAV') return 'nav';
    if (section.id && /^[a-z0-9_-]{1,40}$/i.test(section.id)) return section.id;
    return 'body';
  } catch {
    return 'body';
  }
}

function handleDelegatedClick(event) {
  const target = event && event.target;
  if (!target || typeof target.closest !== 'function') return;
  const anchor = target.closest('a[href]');
  if (!anchor) return;

  const rawHref = String(anchor.getAttribute('href') || '').trim();
  if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) return;

  const linkLocation = deriveLinkLocation(anchor);

  // WhatsApp: NEVER send href (it contains phone number and ?text= message content)
  if (/^(https?:\/\/)?(wa\.me|api\.whatsapp\.com)\//i.test(rawHref)) {
    trackEvent('whatsapp_click', { link_location: linkLocation, link_domain: 'wa.me' });
    return;
  }

  // Email: NEVER send mailto href (subject/body can contain typed personal details)
  if (/^mailto:/i.test(rawHref)) {
    trackEvent('email_click', { link_location: linkLocation, link_domain: 'email' });
    return;
  }

  // Booking CTA links (/booking, /booking?..., /booking.html?..., ./booking.html?...)
  const pathOnly = rawHref.split('#')[0].split('?')[0];
  if (pathOnly === '/booking' || pathOnly === './booking' || /\/booking(?:\.html)?$/.test(pathOnly)) {
    trackEvent('booking_button_click', { link_location: linkLocation, link_url: '/booking' });
  }
}

export function initAnalytics() {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return false;
  const measurementId = getGa4MeasurementId();
  if (!measurementId) return false;

  // Respect browsers explicitly sending Do Not Track ("1")
  if (isDntEnabled()) return false;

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

  document.addEventListener('click', handleDelegatedClick, { passive: true });

  const cleanUrl = `${window.location.origin}${window.location.pathname}`;
  gtag('js', new Date());
  gtag('config', measurementId, {
    anonymize_ip: true,
    page_location: cleanUrl,
    page_title: document.title,
  });

  return true;
}
