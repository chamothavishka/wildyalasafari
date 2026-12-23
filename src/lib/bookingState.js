/**
 * Carries the selected safari package from the Safari Packages section to the
 * inquiry-based Booking page. Stored in sessionStorage and mirrored in the URL
 * (so the selection survives refreshes or copied links).
 */
import { calculatePrice, MAX_GROUP } from './pricing.js';
import { getCurrency } from './currency.js';

const KEY = 'wys.booking.v3';

export const DEFAULT_SELECTION = {
  safariId: 'morning',
  jeepId: 'hilux',
  adults: 2,
  children: 0,
  infants: 0,
  currency: 'LKR',
};

function sanitise(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const s = { ...DEFAULT_SELECTION, ...raw };
  const rawAdults = raw.adults !== undefined ? Number(raw.adults) : raw.guests !== undefined ? Number(raw.guests) : DEFAULT_SELECTION.adults;
  const adults = Math.min(MAX_GROUP, Math.max(1, Math.floor(rawAdults) || 1));
  const children = Math.min(MAX_GROUP - adults, Math.max(0, Math.floor(Number(raw.children) || 0)));
  const infants = Math.min(20, Math.max(0, Math.floor(Number(raw.infants) || 0)));

  try {
    const price = calculatePrice({ safariId: s.safariId, jeepId: s.jeepId, adults, children, infants });
    return {
      safariId: price.safariId,
      jeepId: price.jeepId,
      adults: price.adults,
      children: price.children,
      infants: price.infants,
      currency: getCurrency(s.currency).code,
    };
  } catch {
    return null;
  }
}

export function encodeSelection(sel) {
  const s = sanitise(sel) || { ...DEFAULT_SELECTION };
  return [s.safariId, s.jeepId, s.adults, s.children, s.infants, s.currency].join('.');
}

function decodeSelection(str) {
  if (!str) return null;
  const parts = str.split('.');
  if (parts.length === 4) {
    const [safariId, jeepId, guests, currency] = parts;
    return sanitise({ safariId, jeepId, adults: +guests, children: 0, infants: 0, currency });
  }
  const [safariId, jeepId, adults, children, infants, currency] = parts;
  return sanitise({ safariId, jeepId, adults: +adults, children: +children, infants: +infants, currency });
}

export function saveSelection(sel) {
  const s = sanitise(sel);
  if (!s) return null;
  const price = calculatePrice(s);
  const payload = { ...s, jeeps: price.jeeps, totalLKR: price.totalLKR, savedAt: Date.now() };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* storage unavailable — URL parameter still carries the state */
  }
  return payload;
}

/** @returns {{selection: object, fromUser: boolean}} */
export function loadSelection() {
  let fromUrl = null;
  try {
    fromUrl = decodeSelection(new URLSearchParams(window.location.search).get('s'));
  } catch {
    /* ignore */
  }
  if (fromUrl) return { selection: fromUrl, fromUser: true };
  try {
    const stored = sanitise(JSON.parse(sessionStorage.getItem(KEY) || 'null'));
    if (stored) return { selection: stored, fromUser: true };
  } catch {
    /* ignore */
  }
  return { selection: { ...DEFAULT_SELECTION }, fromUser: false };
}

export function bookingUrl(sel) {
  return `./booking.html?s=${encodeURIComponent(encodeSelection(sel))}`;
}
