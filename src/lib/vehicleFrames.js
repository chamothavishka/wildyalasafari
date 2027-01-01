import { isLowPower } from './env.js';

/**
 * Configuration for the real WILD YALA SAFARI 360-degree vehicle turntable sequences.
 * All frames are served from /media/vehicles/ as lightweight browser-cached WebP images
 * generated alongside the user's original vehicle render JPEGs (originals preserved untouched).
 *
 * Orientation convention (verified against both sequences):
 * - Frame index 0 (001.jpg) = Dead front (0 deg).
 * - Increasing index rotates the front of the jeep toward the LEFT
 *   (front -> front-left 3/4 -> left side -> rear -> right side -> front-right 3/4 -> front).
 * - Therefore, dragging RIGHT (dx > 0) decreases the frame index so the jeep turns
 *   naturally with the user's pointer/finger.
 */
export const VEHICLE_SEQUENCES = {
  hilux: {
    id: 'hilux',
    basePath: '/media/vehicles/hilux/',
    count: 120,
    // 015.jpg — signature front-left 3/4 showroom angle
    startIndex: 14,
    // Source folder covers 0 deg (001) to ~320 deg (120); renderer dissolves cleanly across 120 <-> 001.
    seamlessLoop: false,
    backdrop: '#0d0d0d',
    topFade: 'rgba(13, 13, 13, 0.72)',
    bottomFade: 'rgba(11, 10, 9, 0.52)',
  },
  cruiser: {
    id: 'cruiser',
    basePath: '/media/vehicles/cruiser/',
    count: 117,
    // 009.jpg (original ezgif-frame-148.jpg) — matching front-left 3/4 showroom angle
    startIndex: 8,
    // Ordered 140..240 followed by 124..139 — verified 100% seamless 360 deg loop.
    seamlessLoop: true,
    backdrop: '#111313',
    topFade: 'rgba(17, 19, 19, 0.72)',
    bottomFade: 'rgba(12, 13, 13, 0.52)',
  },
};

function frameUrl(cfg, index) {
  const n = String(index + 1).padStart(3, '0');
  return `${cfg.basePath}${n}.webp`;
}

/** Wrap any real number cleanly into [0, count). */
export function wrapPosition(pos, count) {
  const m = pos % count;
  return m < 0 ? m + count : m;
}

/** Shortest signed distance on a circular sequence of length `count`. */
export function shortestCircularDelta(from, to, count) {
  let d = wrapPosition(to - from, count);
  if (d > count / 2) d -= count;
  return d;
}

/**
 * Build a coarse-to-fine loading order starting at `startIndex`:
 * - Ring 0: hero frame (`startIndex`)
 * - Ring 1: 12 evenly spaced angles around 360 deg (ready threshold!)
 * - Ring 2: every 4th frame
 * - Ring 3: every 2nd frame
 * - Ring 4: all remaining frames
 */
function buildPriorityOrder(count, startIndex) {
  const seen = new Set();
  const order = [];
  const push = (idx) => {
    const wrapped = ((idx % count) + count) % count;
    if (!seen.has(wrapped)) {
      seen.add(wrapped);
      order.push(wrapped);
    }
  };

  // Ring 0: signature hero pose first
  push(startIndex);

  // Ring 1: 12 key angles around the full circle
  const keyCount = 12;
  for (let k = 1; k < keyCount; k += 1) {
    push(startIndex + Math.round((k * count) / keyCount));
  }
  const initialRingSize = order.length;

  // Ring 2..4: progressively halve stride until all frames are queued
  for (const stride of [4, 2, 1]) {
    for (let offset = 0; offset < count; offset += stride) {
      push(startIndex + offset);
    }
  }

  return { order, initialRingSize };
}

class VehicleSequenceStore {
  constructor(cfg) {
    this.cfg = cfg;
    this.frames = new Array(cfg.count).fill(null);
    this.loading = new Set();
    this.loadedCount = 0;
    this.failedCount = 0;
    this.ringLoadedCount = 0;

    const { order, initialRingSize } = buildPriorityOrder(cfg.count, cfg.startIndex);
    this.order = order;
    this.initialRingSize = initialRingSize;
    this.initialRingSet = new Set(order.slice(0, initialRingSize));
    // Require hero frame + at least 10 of 12 key angles before exposing the viewer
    this.readyThreshold = Math.min(initialRingSize, 10);

    this.state = 'idle'; // idle | loading | ready | complete | error
    this.startedFull = false;
    this.startedRing = false;
    this.queueCursor = 0;
    this.targetLimit = 0;
    this.activeWorkers = 0;
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) fn(this);
  }

  /** Progress 0..1 for the initial playable key ring. */
  getInitialProgress() {
    if (this.state === 'ready' || this.state === 'complete') return 1;
    return Math.min(1, this.ringLoadedCount / this.readyThreshold);
  }

  isReady() {
    return this.state === 'ready' || this.state === 'complete';
  }

  /**
   * Ensure frames are loading.
   * @param {{ compact?: boolean }} [opts] compact loads only the 12-frame key ring unless full was already requested.
   */
  ensureLoaded({ compact = false } = {}) {
    const desiredLimit = compact ? this.initialRingSize : this.order.length;
    if (desiredLimit > this.targetLimit) {
      this.targetLimit = desiredLimit;
    }
    if (compact) this.startedRing = true;
    else this.startedFull = true;

    if (this.state === 'idle') {
      this.state = 'loading';
      this.emit();
    }
    this.pump();
  }

  pump() {
    const concurrency = isLowPower() ? 4 : 6;
    while (this.activeWorkers < concurrency && this.queueCursor < this.targetLimit) {
      const idx = this.order[this.queueCursor];
      this.queueCursor += 1;
      if (this.frames[idx] || this.loading.has(idx)) continue;
      this.loadSingle(idx);
    }
  }

  loadSingle(idx) {
    this.activeWorkers += 1;
    this.loading.add(idx);

    const img = new Image();
    img.decoding = 'async';

    const finish = (ok) => {
      this.loading.delete(idx);
      this.activeWorkers -= 1;

      if (ok && img.naturalWidth > 0) {
        this.frames[idx] = img;
        this.loadedCount += 1;
        if (this.initialRingSet.has(idx)) {
          this.ringLoadedCount += 1;
        }
      } else {
        this.failedCount += 1;
      }

      const heroReady = Boolean(this.frames[this.cfg.startIndex]);
      if (this.state === 'loading') {
        if (heroReady && this.ringLoadedCount >= this.readyThreshold) {
          this.state = this.loadedCount >= this.cfg.count ? 'complete' : 'ready';
        } else if (this.loadedCount === 0 && this.failedCount >= this.initialRingSize) {
          this.state = 'error';
        }
      } else if (this.state === 'ready' && this.loadedCount >= this.cfg.count) {
        this.state = 'complete';
      }

      this.emit();
      this.pump();
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => finish(true), () => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = frameUrl(this.cfg, idx);
  }

  /**
   * Return the loaded image at `index`, or the nearest loaded circular neighbour
   * so rendering never flashes a blank frame while high-density frames finish streaming.
   */
  getNearestFrame(index) {
    const count = this.cfg.count;
    const i = ((Math.round(index) % count) + count) % count;
    if (this.frames[i]) return this.frames[i];
    const maxDist = Math.ceil(count / 2);
    for (let d = 1; d <= maxDist; d += 1) {
      const fwd = this.frames[(i + d) % count];
      if (fwd) return fwd;
      const bwd = this.frames[(i - d + count) % count];
      if (bwd) return bwd;
    }
    return null;
  }
}

const stores = new Map();

export function getVehicleSequence(jeepId) {
  const cfg = VEHICLE_SEQUENCES[jeepId] || VEHICLE_SEQUENCES.hilux;
  if (!stores.has(cfg.id)) {
    stores.set(cfg.id, new VehicleSequenceStore(cfg));
  }
  return stores.get(cfg.id);
}

/** Quietly warm the alternate vehicle's initial ring so toggling jeeps feels instant. */
export function prewarmAlternateVehicle(activeJeepId) {
  const otherId = activeJeepId === 'hilux' ? 'cruiser' : 'hilux';
  const other = getVehicleSequence(otherId);
  if (other.state === 'idle') {
    other.ensureLoaded({ compact: true });
  }
}

/**
 * Draw a 16:9 vehicle render onto a 2D canvas without distortion, stretching,
 * or bumper clipping on narrow/tall mobile containers.
 */
export function drawVehicleFrame(ctx, img, width, height, cfg, options = {}) {
  const { zoom = 1, alpha = 1, clearBackdrop = true } = options;

  if (clearBackdrop) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = cfg.backdrop;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (!img || !img.naturalWidth || !img.naturalHeight) return;

  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const imgAspect = iw / ih;
  const boxAspect = width / height;

  // On 16:9 (desktop) or wider viewports: exact cover so the studio fills edge-to-edge.
  // On taller viewports (mobile 5:4 or booking summary 16:11.5): fit width so the full
  // bumper-to-bumper safari jeep stays completely visible below the top title overlay.
  let drawW;
  let drawH;
  let dx;
  let dy;

  if (boxAspect >= imgAspect - 0.04) {
    const scale = Math.max(width / iw, height / ih) * zoom;
    drawW = iw * scale;
    drawH = ih * scale;
    dx = (width - drawW) * 0.5;
    dy = (height - drawH) * 0.5;
  } else {
    // Slightly tall stage: fit width with tiny 1.03 breathing overscan, anchored cleanly below header text
    const scale = (width / iw) * 1.03 * zoom;
    drawW = iw * scale;
    drawH = ih * scale;
    dx = (width - drawW) * 0.5;
    const freeY = height - drawH;
    // Shift slightly downward so top overlay ("Your Safari Jeep") sits over clean dark studio headroom
    dy = freeY * 0.64;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, drawW, drawH);

  // When fitted on taller stages, feather top and bottom image seams smoothly into the studio backdrop
  if (boxAspect < imgAspect - 0.04 && clearBackdrop) {
    const feather = Math.max(18, drawH * 0.14);
    const topGrad = ctx.createLinearGradient(0, dy, 0, dy + feather);
    topGrad.addColorStop(0, cfg.backdrop);
    topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, Math.max(0, dy - 2), width, feather + 2);

    const botY = dy + drawH;
    const botGrad = ctx.createLinearGradient(0, botY - feather, 0, botY);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(1, cfg.backdrop);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, botY - feather, width, feather + 2);
  }

  ctx.restore();
}
