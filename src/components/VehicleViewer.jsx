import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { JEEPS } from '../lib/pricing.js';
import { isLowPower, prefersReducedMotion } from '../lib/env.js';
import {
  drawVehicleFrame,
  getVehicleSequence,
  prewarmAlternateVehicle,
  shortestCircularDelta,
  wrapPosition,
} from '../lib/vehicleFrames.js';
import Icon from './Icon.jsx';

// Gentle showroom turntable speed (frames per second — ~22s per full 360° revolution)
const AUTO_SPIN_FPS = 5.4;
const COMPACT_SPIN_FPS = 2.6;
// Inactivity pause before auto-rotation gently resumes after user interaction
const RESUME_DELAY_MS = 2600;
// Horizontal drag pixels required for one complete 360° turn
const DRAG_FULL_TURN_PX = 420;
// Duration for subtle dissolve across non-seamless seam (Hilux 120 <-> 001) or vehicle switch
const SEAM_BLEND_MS = 220;
const SWITCH_BLEND_MS = 260;

/**
 * Interactive 360° real vehicle showcase backed by the user's prepared
 * Toyota Hilux and Toyota Land Cruiser frame sequences.
 *
 * Preserves the exact public interface of the previous 3D viewer
 * (`ref.driveForward()`, `jeepId`, `compact`, `className`).
 */
const VehicleViewer = forwardRef(function VehicleViewer({ jeepId, compact = false, className = '' }, ref) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const jeepRef = useRef(jeepId);

  const [inView, setInView] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | fallback
  const [hasFrame, setHasFrame] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const [hintHidden, setHintHidden] = useState(false);

  jeepRef.current = jeepId;

  // Mutable animation & interaction state (zero React re-renders during drag/spin)
  const animRef = useRef({
    store: null,
    pos: 0, // Current rendered continuous frame position [0, count)
    targetPos: 0, // Target continuous position (damped toward by render loop)
    velocity: 0, // Residual drag momentum (frames/sec)
    lastRenderedIndex: -1,
    lastRenderedImg: null,
    // Soft crossfade state (used on vehicle change or Hilux's 120 <-> 001 seam)
    fadeFromImg: null,
    fadeFromCfg: null,
    fadeStartMs: 0,
    fadeDurationMs: 0,
    pendingSwitchFade: false,
    // Interaction & auto-rotation state
    dragging: false,
    hovering: false,
    pausedUntil: 0,
    visible: false,
    // Cinematic driveForward() animation state
    driving: false,
    driveStartMs: 0,
    driveStartPos: 0,
    driveZoom: 1,
    driveResolve: null,
  });

  useImperativeHandle(ref, () => ({
    driveForward: () =>
      new Promise((resolve) => {
        const a = animRef.current;
        if (!a.store || !a.store.isReady() || prefersReducedMotion()) {
          resolve();
          return;
        }
        a.driving = true;
        a.driveStartMs = performance.now();
        a.driveStartPos = a.pos;
        a.driveZoom = 1;
        a.driveResolve = resolve;
      }),
  }));

  // 1. Lazy activation when near viewport + pause RAF when scrolled far away
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;

    const ioLoad = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          ioLoad.disconnect();
        }
      },
      { rootMargin: '420px 0px' }
    );
    ioLoad.observe(el);

    const ioVisible = new IntersectionObserver(
      ([entry]) => {
        animRef.current.visible = entry.isIntersecting;
      },
      { rootMargin: '120px 0px' }
    );
    ioVisible.observe(el);

    return () => {
      ioLoad.disconnect();
      ioVisible.disconnect();
    };
  }, []);

  // 2. Load & bind the active vehicle's frame sequence
  useEffect(() => {
    if (!inView) return undefined;

    const store = getVehicleSequence(jeepId);
    const a = animRef.current;

    // Capture current frame so vehicle switching blends smoothly once the new vehicle is ready
    if (a.store && a.store.cfg.id !== store.cfg.id && a.lastRenderedImg) {
      a.fadeFromImg = a.lastRenderedImg;
      a.fadeFromCfg = a.store.cfg;
      a.fadeDurationMs = SWITCH_BLEND_MS;
      a.pendingSwitchFade = true;
    }

    a.store = store;
    a.pos = store.cfg.startIndex;
    a.targetPos = store.cfg.startIndex;
    a.velocity = 0;
    a.lastRenderedIndex = -1;
    a.pausedUntil = performance.now() + 900;

    const syncStatus = () => {
      setLoadPct(Math.round(store.getInitialProgress() * 100));
      if (store.state === 'error') {
        setStatus('fallback');
      } else if (store.isReady()) {
        setStatus('ready');
        setHasFrame(true);
        // Once the active vehicle finishes full streaming, quietly warm the other jeep
        if (!compact && store.state === 'complete') {
          prewarmAlternateVehicle(store.cfg.id);
        }
      } else {
        setStatus('loading');
      }
    };

    const unsub = store.subscribe(syncStatus);
    store.ensureLoaded({ compact });
    syncStatus();

    return () => {
      unsub();
    };
  }, [inView, jeepId, compact]);

  // 3. ResizeObserver + smooth requestAnimationFrame canvas turntable loop
  useEffect(() => {
    if (!inView) return undefined;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let cssW = 1;
    let cssH = 1;
    let needsRedraw = true;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, isLowPower() ? 1.5 : 2);
      cssW = Math.max(1, Math.round(rect.width));
      cssH = Math.max(1, Math.round(rect.height));
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      needsRedraw = true;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const reducedMotion = prefersReducedMotion();
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const a = animRef.current;
      const store = a.store;
      if (!store || !store.isReady()) return;

      const count = store.cfg.count;
      let dirty = needsRedraw;

      // Cinematic drive-forward transition (when clicking "Book This Tour")
      if (a.driving) {
        const elapsed = now - a.driveStartMs;
        // Phase 1 (0..580ms): swiftly turn jeep to face dead-front (index 0)
        // Phase 2 (260..1350ms): surge forward smoothly into the camera
        const turnT = Math.min(1, elapsed / 580);
        const turnEase = 1 - Math.pow(1 - turnT, 3);
        const deltaToFront = shortestCircularDelta(a.driveStartPos, 0, count);
        a.pos = wrapPosition(a.driveStartPos + deltaToFront * turnEase, count);
        a.targetPos = a.pos;

        const zoomT = Math.min(1, Math.max(0, (elapsed - 220) / 1100));
        const zoomEase = zoomT * zoomT * (3 - 2 * zoomT);
        a.driveZoom = 1 + zoomEase * 0.36;
        dirty = true;

        if (elapsed >= 1350) {
          a.driving = false;
          const done = a.driveResolve;
          a.driveResolve = null;
          if (done) done();
        }
      } else if (a.visible) {
        // Gentle automatic rotation when idle (respecting prefers-reduced-motion)
        const canAutoSpin = !reducedMotion && !a.dragging && !a.hovering && now >= a.pausedUntil;
        if (canAutoSpin) {
          const speed = compact ? COMPACT_SPIN_FPS : AUTO_SPIN_FPS;
          a.targetPos = wrapPosition(a.targetPos + speed * dt, count);
        } else if (!a.dragging && Math.abs(a.velocity) > 0.04) {
          // Silky post-drag inertia coasting
          a.targetPos = wrapPosition(a.targetPos + a.velocity * dt, count);
          a.velocity *= Math.pow(0.06, dt);
        } else if (!a.dragging) {
          a.velocity = 0;
        }

        // Smooth damping from current rendered position toward target position
        const delta = shortestCircularDelta(a.pos, a.targetPos, count);
        if (Math.abs(delta) > 0.002) {
          const lerpFactor = a.dragging ? Math.min(1, dt * 24) : Math.min(1, dt * 11);
          a.pos = wrapPosition(a.pos + delta * lerpFactor, count);
          dirty = true;
        }
      }

      const nextIndex = Math.round(a.pos) % count;
      const nextImg = store.getNearestFrame(nextIndex);
      if (!nextImg) return;

      // Start deferred vehicle-switch crossfade on the exact frame the new vehicle becomes ready
      if (a.pendingSwitchFade && a.fadeFromImg) {
        a.pendingSwitchFade = false;
        a.fadeStartMs = now;
        dirty = true;
      }

      // Detect wrap across non-seamless seam (Hilux 120 <-> 001) and trigger brief smooth crossfade
      if (
        !store.cfg.seamlessLoop &&
        a.lastRenderedIndex !== -1 &&
        a.lastRenderedImg &&
        a.lastRenderedImg !== nextImg &&
        Math.abs(nextIndex - a.lastRenderedIndex) > count * 0.5
      ) {
        a.fadeFromImg = a.lastRenderedImg;
        a.fadeFromCfg = store.cfg;
        a.fadeStartMs = now;
        a.fadeDurationMs = SEAM_BLEND_MS;
      }

      const isFading = Boolean(a.fadeFromImg && now - a.fadeStartMs < a.fadeDurationMs);
      if (nextImg !== a.lastRenderedImg || isFading || dirty) {
        const zoom = a.driving ? a.driveZoom : 1;

        if (isFading) {
          const t = Math.min(1, (now - a.fadeStartMs) / a.fadeDurationMs);
          const ease = t * t * (3 - 2 * t);
          drawVehicleFrame(ctx, a.fadeFromImg, cssW, cssH, a.fadeFromCfg || store.cfg, {
            zoom,
            alpha: 1,
            clearBackdrop: true,
          });
          drawVehicleFrame(ctx, nextImg, cssW, cssH, store.cfg, {
            zoom,
            alpha: ease,
            clearBackdrop: false,
          });
        } else {
          a.fadeFromImg = null;
          drawVehicleFrame(ctx, nextImg, cssW, cssH, store.cfg, {
            zoom,
            alpha: 1,
            clearBackdrop: true,
          });
        }

        a.lastRenderedIndex = nextIndex;
        a.lastRenderedImg = nextImg;
        needsRedraw = false;
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [inView, compact]);

  // 4. Mouse + touchscreen pointer drag interaction (full 360° with touch scroll-lock)
  useEffect(() => {
    if (compact) return undefined;
    const el = wrapRef.current;
    if (!el) return undefined;

    let pointerDown = false;
    let activePointerId = null;
    let decided = false;
    let horizontal = false;
    let lastX = 0;
    let startY = 0;
    let lastMoveTime = 0;

    const pauseAuto = () => {
      animRef.current.pausedUntil = performance.now() + RESUME_DELAY_MS;
    };

    const onPointerEnter = (e) => {
      if (e.pointerType === 'mouse') {
        animRef.current.hovering = true;
      }
    };

    const onPointerLeave = (e) => {
      if (e.pointerType === 'mouse') {
        animRef.current.hovering = false;
        if (!animRef.current.dragging) {
          animRef.current.pausedUntil = performance.now() + 900;
        }
      }
    };

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      const a = animRef.current;
      if (!a.store || !a.store.isReady() || a.driving) return;

      pointerDown = true;
      activePointerId = e.pointerId;
      decided = e.pointerType === 'mouse';
      horizontal = e.pointerType === 'mouse';
      lastX = e.clientX;
      startY = e.clientY;
      lastMoveTime = performance.now();
      a.velocity = 0;

      if (horizontal) {
        a.dragging = true;
        pauseAuto();
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* optional */
        }
      }
    };

    const onPointerMove = (e) => {
      if (!pointerDown || e.pointerId !== activePointerId) return;
      const a = animRef.current;
      if (!a.store || !a.store.isReady()) return;

      if (!decided) {
        const dx = Math.abs(e.clientX - lastX);
        const dy = Math.abs(e.clientY - startY);
        if (dx + dy < 6) return;
        decided = true;
        horizontal = dx > dy;
        if (!horizontal) {
          // Vertical swipe — hand control back to native page scroll
          pointerDown = false;
          activePointerId = null;
          return;
        }
        a.dragging = true;
        pauseAuto();
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* optional */
        }
      }

      const now = performance.now();
      const dx = e.clientX - lastX;
      const dt = Math.max(0.004, (now - lastMoveTime) / 1000);
      lastX = e.clientX;
      lastMoveTime = now;

      const count = a.store.cfg.count;
      const pxPerTurn = Math.max(260, Math.min(DRAG_FULL_TURN_PX, el.clientWidth * 0.88));
      // Negative dx: dragging RIGHT turns the front of the vehicle RIGHT (decreasing index)
      const deltaFrames = (-dx / pxPerTurn) * count;

      a.targetPos = wrapPosition(a.targetPos + deltaFrames, count);
      a.velocity = Math.max(-90, Math.min(90, deltaFrames / dt));
      pauseAuto();
      setHintHidden(true);
    };

    const endDrag = (e) => {
      if (!pointerDown || (e && e.pointerId !== activePointerId)) return;
      pointerDown = false;
      activePointerId = null;
      const a = animRef.current;
      if (a.dragging) {
        a.dragging = false;
        pauseAuto();
      }
    };

    el.addEventListener('pointerenter', onPointerEnter);
    el.addEventListener('pointerleave', onPointerLeave);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);

    return () => {
      el.removeEventListener('pointerenter', onPointerEnter);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', endDrag);
      el.removeEventListener('pointercancel', endDrag);
    };
  }, [compact]);

  const onKeyDown = (e) => {
    const a = animRef.current;
    if (compact || !a.store || !a.store.isReady()) return;
    const count = a.store.cfg.count;
    const step = Math.max(4, Math.round(count / 24));
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      a.targetPos = wrapPosition(a.targetPos + step, count);
      a.pausedUntil = performance.now() + RESUME_DELAY_MS;
      setHintHidden(true);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      a.targetPos = wrapPosition(a.targetPos - step, count);
      a.pausedUntil = performance.now() + RESUME_DELAY_MS;
      setHintHidden(true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      a.targetPos = a.store.cfg.startIndex;
      a.pausedUntil = performance.now() + RESUME_DELAY_MS;
    }
  };

  const jeep = JEEPS[jeepId] || JEEPS.hilux;

  return (
    <div
      ref={wrapRef}
      className={`vstage ${compact ? 'vstage--compact' : ''} ${hasFrame ? 'vstage--has-frame' : ''} vstage--${status} ${className}`}
      tabIndex={compact ? -1 : 0}
      role={compact ? 'img' : 'application'}
      aria-roledescription={compact ? undefined : 'Interactive 360 degree vehicle viewer'}
      aria-label={
        compact
          ? `360 degree showcase of our ${jeep.name} safari jeep`
          : `Interactive 360 degree showcase of our ${jeep.name} safari jeep. Drag, swipe or use the left and right arrow keys to rotate.`
      }
      onKeyDown={onKeyDown}
    >
      <div className="vstage__gl">
        <canvas ref={canvasRef} className="vstage__canvas" aria-hidden="true" />
      </div>

      {status !== 'ready' && status !== 'fallback' ? (
        <div className="vstage__loader" aria-hidden="true">
          <span className="vstage__spinner" />
          <span>{loadPct > 0 ? `Preparing your jeep… ${loadPct}%` : 'Preparing your jeep…'}</span>
        </div>
      ) : null}

      {status === 'fallback' ? (
        <div className="vstage__fallback">
          <Icon name="jeep" size={72} strokeWidth={1} />
          <span>{jeep.name}</span>
        </div>
      ) : null}

      {!compact && status === 'ready' ? (
        <div className={`vstage__hint ${hintHidden ? 'is-hidden' : ''}`} aria-hidden="true">
          <Icon name="rotate" size={15} /> Drag to rotate · 360°
        </div>
      ) : null}
    </div>
  );
});

export default VehicleViewer;
