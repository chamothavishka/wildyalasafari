/**
 * Centralised safari jeep pricing configuration and calculation.
 *
 * All prices are in LKR (Jeep Price Only — Entrance Tickets Not Included).
 * Every package card, calculator, concierge quote, and inquiry summary reads
 * from this single source of truth.
 *
 * Rules:
 * - Each safari jeep has 6 seats (maximum 6 seated guests: Adults + Children aged 6–11).
 * - Children aged 1–5 are FREE and do NOT count toward the 6 jeep seats.
 * - Up to 6 seated guests: 1 jeep. 7–12 seated guests: 2 jeeps. 13–18 seated guests: 3 jeeps, etc.
 * - Total price = required number of jeeps × selected jeep's safari rate.
 * - Entrance tickets are NOT included.
 */

export const MAX_PER_JEEP = 6;
export const MAX_GROUP = 60;
export const PRICING_NOTE = 'Jeep Price Only – Entrance Tickets Not Included.';

export const JEEPS = {
  hilux: {
    id: 'hilux',
    name: 'Toyota Hilux',
    tagline: 'Open-top 4x4 safari pickup · 6 seats',
  },
  cruiser: {
    id: 'cruiser',
    name: 'Toyota Land Cruiser',
    tagline: 'Classic 4x4 safari cruiser · 6 seats',
  },
};

export const SAFARI_PRICING = {
  morning: {
    hilux: { base: 17000, jeepPrice: 17000 },
    cruiser: { base: 25000, jeepPrice: 25000 },
  },
  evening: {
    hilux: { base: 17000, jeepPrice: 17000 },
    cruiser: { base: 25000, jeepPrice: 25000 },
  },
  fullday: {
    hilux: { base: 37000, jeepPrice: 37000 },
    cruiser: { base: 55000, jeepPrice: 55000 },
  },
};

const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];

export function ordinalJeep(index) {
  return ORDINALS[index] || `Jeep #${index + 1}`;
}

export function getRates(safariId, jeepId) {
  const safari = SAFARI_PRICING[safariId];
  if (!safari) throw new Error(`Unknown safari type: ${safariId}`);
  const rates = safari[jeepId];
  if (!rates) throw new Error(`Unknown jeep category: ${jeepId}`);
  return rates;
}

export function jeepsRequired(seatedGuests) {
  const count = Math.max(1, Math.floor(Number(seatedGuests)) || 1);
  return Math.max(1, Math.ceil(count / MAX_PER_JEEP));
}

/** Normalise passenger counts (minimum 1 adult; children 1–5 do not occupy a counted seat). */
export function normalisePassengers({ adults, children = 0, infants = 0, guests } = {}) {
  const rawAdults = adults !== undefined ? adults : guests !== undefined ? guests : 1;
  const a = Math.max(1, Math.floor(Number(rawAdults)) || 1);
  const c = Math.max(0, Math.floor(Number(children)) || 0);
  const i = Math.max(0, Math.floor(Number(infants)) || 0);
  return { adults: a, children: c, infants: i };
}

/**
 * Build per-jeep allocation rows based on seated guests (Adults + Children 6–11).
 * Children 1–5 travel free and are not counted toward jeep seats.
 */
export function buildJeepBreakdown(seatedGuests, jeepId, jeepPrice) {
  const jeeps = jeepsRequired(seatedGuests);
  const jeepName = JEEPS[jeepId].name;
  const rows = [];
  let remaining = Math.max(1, seatedGuests);
  for (let i = 0; i < jeeps; i += 1) {
    const count = Math.min(MAX_PER_JEEP, remaining);
    remaining -= count;
    const guestLabel =
      i === 0
        ? `${count} ${count === 1 ? 'guest' : 'guests'}`
        : `${count} additional ${count === 1 ? 'guest' : 'guests'}`;
    rows.push({
      index: i + 1,
      ordinal: ordinalJeep(i),
      label: `${ordinalJeep(i)} ${jeepName} (${guestLabel})`,
      guests: count,
      priceLKR: jeepPrice,
    });
  }
  return rows;
}

/**
 * Calculate the estimated jeep-only safari price in LKR.
 * Only Adults + Children (6–11) count toward jeep seats; Children (1–5) are free and not counted for seats.
 */
export function calculatePrice({ safariId, jeepId, adults, children = 0, infants = 0, guests }) {
  const p = normalisePassengers({ adults, children, infants, guests });
  const rates = getRates(safariId, jeepId);
  const seatedGuests = p.adults + p.children;
  const totalPeople = seatedGuests + p.infants;
  const jeeps = jeepsRequired(seatedGuests);
  const jeepPrice = rates.jeepPrice;
  const totalLKR = jeeps * jeepPrice;
  const jeepBreakdown = buildJeepBreakdown(seatedGuests, jeepId, jeepPrice);

  return {
    safariId,
    jeepId,
    ...p,
    seatedGuests,
    guests: seatedGuests,
    totalPeople,
    jeeps,
    jeepPrice,
    rates: { ...rates, extraAdult: 0, extraChild: 0 },
    jeepBreakdown,
    baseCost: totalLKR,
    extraAdults: 0,
    extraAdultCost: 0,
    childCost: 0,
    totalLKR,
  };
}

/** Lowest possible jeep price for a package (used for "From LKR …" labels). */
export function startingPrice(safariId) {
  return Math.min(...Object.values(SAFARI_PRICING[safariId]).map((r) => r.jeepPrice));
}
