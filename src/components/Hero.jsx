import { useCallback, useEffect, useRef, useState } from 'react';
import { BRAND, HERO_SLIDES } from '../data/content.js';
import { scrollToSection } from '../lib/gsap.js';
import { prefersReducedMotion, removeBootScreen, setBootProgress } from '../lib/env.js';
import Icon from './Icon.jsx';

const SLIDE_DURATION_MS = 6500;
const CROSSFADE_MS = 1550;
const TOTAL = HERO_SLIDES.length;

/**
 * Full-bleed luxury wildlife photography hero carousel.
 * Slide 01 showcases the iconic "WILD YALA SAFARI" editorial brand entrance;
 * Slides 02–11 highlight Yala's wildlife with seamless stacked crossfades + Ken Burns motion,
 * synchronized cursor hover-pause over the image, manual arrows/indicators, and swipe/keyboard support.
 */
export default function Hero() {
  const sectionRef = useRef(null);
  const firstImgRef = useRef(null);
  const touchStartRef = useRef(null);
  const pruneTimerRef = useRef(null);
  const seqRef = useRef(0);
  const activeRef = useRef(0);
  const pendingTargetRef = useRef(null);
  const decodedCacheRef = useRef(new Map());
  const remainingRef = useRef(SLIDE_DURATION_MS);
  const startedAtRef = useRef(0);
  const lastCycleRef = useRef(-1);

  const [slideState, setSlideState] = useState({
    active: 0,
    cycle: 0,
    stack: [{ idx: 0, key: 0, initial: true }],
  });
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [touchPaused, setTouchPaused] = useState(false);

  const { active, cycle, stack } = slideState;
  const reduced = prefersReducedMotion();
  const autoPaused = reduced || !inView || !tabVisible || hoverPaused || touchPaused;
  const visualPaused = autoPaused || !ready;

  // Resolve boot screen as soon as Slide 01 finishes loading (with a safe fallback timer)
  const markReady = useCallback(() => {
    setBootProgress(1);
    removeBootScreen();
    setReady(true);
  }, []);

  useEffect(() => {
    setBootProgress(0.35);
    const img = firstImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      decodedCacheRef.current.set(0, img);
      markReady();
      return undefined;
    }
    const fallback = setTimeout(markReady, 1800);
    return () => clearTimeout(fallback);
  }, [markReady]);

  // Pre-decode helper: keeps decoded Image references cached at the viewport-appropriate resolution
  const preloadSlide = useCallback((idx) => {
    if (decodedCacheRef.current.has(idx)) return Promise.resolve();
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      const baseSrc = HERO_SLIDES[idx].image.replace(/\.jpg$/i, '.webp');
      const mobileSrc = HERO_SLIDES[idx].image.replace(/\.jpg$/i, '-960.webp');
      img.sizes = '100vw';
      img.srcset = `${mobileSrc} 960w, ${baseSrc} 2048w`;
      img.src = baseSrc;
      const done = () => {
        decodedCacheRef.current.set(idx, img);
        resolve();
      };
      if (img.decode) img.decode().then(done, done);
      else {
        img.onload = done;
        img.onerror = done;
      }
    });
  }, []);

  // Progressive pre-decoding: always pre-decode immediate next, next+1, and previous slides
  useEffect(() => {
    if (!ready) return;
    preloadSlide((active + 1) % TOTAL);
    preloadSlide((active + 2) % TOTAL);
    preloadSlide((active - 1 + TOTAL) % TOTAL);
  }, [active, ready, preloadSlide]);

  // Pause auto-play when hero scrolls off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Pause auto-play when browser tab is hidden
  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Cleanup prune timer on unmount
  useEffect(() => () => clearTimeout(pruneTimerRef.current), []);

  const commitSlide = useCallback((normalized) => {
    if (activeRef.current === normalized) return;
    activeRef.current = normalized;
    const nextKey = ++seqRef.current;

    setSlideState((curr) => ({
      active: normalized,
      cycle: curr.cycle + 1,
      stack: [...curr.stack.slice(-3), { idx: normalized, key: nextKey, initial: false }],
    }));

    clearTimeout(pruneTimerRef.current);
    pruneTimerRef.current = setTimeout(() => {
      setSlideState((curr) => {
        if (curr.stack.length <= 1) return curr;
        return { ...curr, stack: [curr.stack[curr.stack.length - 1]] };
      });
    }, CROSSFADE_MS);
  }, []);

  const goTo = useCallback(
    (nextIndex) => {
      const normalized = ((nextIndex % TOTAL) + TOTAL) % TOTAL;
      if (normalized === activeRef.current) return;
      pendingTargetRef.current = normalized;

      if (decodedCacheRef.current.has(normalized)) {
        commitSlide(normalized);
      } else {
        preloadSlide(normalized).then(() => {
          if (pendingTargetRef.current !== normalized) return;
          requestAnimationFrame(() => commitSlide(normalized));
        });
      }
    },
    [commitSlide, preloadSlide]
  );

  const step = useCallback(
    (delta) => {
      goTo(activeRef.current + delta);
    },
    [goTo]
  );

  // Automatic slideshow progression — synchronized with progress bar & pauses on cursor hover
  useEffect(() => {
    if (!ready) return undefined;

    if (lastCycleRef.current !== cycle) {
      lastCycleRef.current = cycle;
      remainingRef.current = SLIDE_DURATION_MS;
    }

    if (autoPaused) return undefined;

    startedAtRef.current = performance.now();
    const wait = Math.max(450, remainingRef.current);
    const timer = setTimeout(() => {
      remainingRef.current = SLIDE_DURATION_MS;
      step(1);
    }, wait);

    return () => {
      clearTimeout(timer);
      const elapsed = performance.now() - startedAtRef.current;
      if (elapsed > 0 && lastCycleRef.current === cycle) {
        remainingRef.current = Math.max(450, remainingRef.current - elapsed);
      }
    };
  }, [cycle, autoPaused, ready, step]);

  // Keyboard navigation when focused inside the hero
  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  };

  // Cursor hover-pause over the hero image (mouse only so touch taps never stick paused)
  const onPointerEnter = (e) => {
    if (e.pointerType === 'mouse') setHoverPaused(true);
  };

  const onPointerMove = (e) => {
    if (e.pointerType === 'mouse' && !hoverPaused) setHoverPaused(true);
  };

  const onPointerLeave = (e) => {
    if (e.pointerType === 'mouse') setHoverPaused(false);
  };

  // Horizontal touch swipe (never interferes with vertical scrolling)
  const onTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    setTouchPaused(true);
  };

  const onTouchEnd = (e) => {
    setTouchPaused(false);
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      step(dx < 0 ? 1 : -1);
    }
  };

  const handleCta = (e, target) => {
    if (!target) return;
    e.preventDefault();
    scrollToSection(target);
  };

  const currentSlide = HERO_SLIDES[active];

  return (
    <section
      id="home"
      ref={sectionRef}
      className={`hero ${ready ? 'is-ready' : ''} ${visualPaused ? 'is-paused' : ''}`}
      aria-roledescription="carousel"
      aria-label="Wild Yala Safari — Wildlife Photography Showcase"
      onKeyDown={onKeyDown}
    >
      <div
        className="hero__frame"
        onPointerEnter={onPointerEnter}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => setTouchPaused(false)}
      >
        {/* Stacked crossfade photography layers: outgoing slide stays untouched underneath while incoming fades smoothly over it */}
        <div className="hero__slides" aria-live="off">
          {stack.map((layer) => {
            const slide = HERO_SLIDES[layer.idx];
            const isTop = layer.key === stack[stack.length - 1].key;
            return (
              <div
                key={layer.key}
                className={`hero__slide ${layer.initial ? 'is-initial' : 'is-entering'}`}
                style={{ zIndex: layer.key + 1 }}
                aria-hidden={!isTop}
              >
                <img
                  ref={layer.initial && layer.idx === 0 ? firstImgRef : undefined}
                  className="hero__img"
                  src={slide.image}
                  srcSet={`${slide.image.replace(/\.jpg$/i, '-960.webp')} 960w, ${slide.image.replace(/\.jpg$/i, '.webp')} 2048w`}
                  sizes="100vw"
                  alt={
                    layer.idx === 0
                      ? 'Wild Sri Lankan leopards resting on granite rock in Yala National Park — Wild Yala Safari'
                      : `${slide.wildlife} — ${slide.title} in Yala National Park, Sri Lanka`
                  }
                  width="2048"
                  height="1364"
                  loading="eager"
                  decoding={layer.initial ? 'sync' : 'async'}
                  fetchPriority={layer.initial ? 'high' : 'auto'}
                  onLoad={
                    layer.initial && layer.idx === 0
                      ? (e) => {
                          decodedCacheRef.current.set(0, e.currentTarget);
                          markReady();
                        }
                      : undefined
                  }
                  onError={layer.initial && layer.idx === 0 ? markReady : undefined}
                  style={{
                    '--pos-desktop': slide.pos,
                    '--pos-mobile': slide.mobilePos || slide.pos,
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* GPU-composited directional scrim layers (crossfade via opacity — zero gradient snapping) */}
        <div className={`hero__scrim hero__scrim--center ${currentSlide.align === 'center' ? 'is-on' : ''}`} aria-hidden="true" />
        <div className={`hero__scrim hero__scrim--left ${currentSlide.align === 'left' ? 'is-on' : ''}`} aria-hidden="true" />
        <div className={`hero__scrim hero__scrim--right ${currentSlide.align === 'right' ? 'is-on' : ''}`} aria-hidden="true" />
        <div className="hero__top-shade" aria-hidden="true" />

        {/* Editorial copy stage */}
        <div className="hero__stage">
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === active;
            const HeadingTag = idx === 0 ? 'h1' : 'h2';

            if (slide.isBrandIntro) {
              return (
                <div
                  key={slide.id}
                  className={`hero__intro ${isActive ? 'is-active' : ''}`}
                  aria-hidden={!isActive}
                >
                  <div className="hero__intro-top">
                    <p className="hero__intro-eyebrow">{slide.wildlife}</p>
                    <p className="hero__intro-kicker">
                      {slide.kicker.split('Wild Heart').flatMap((part, k) =>
                        k === 0 ? [part] : [<em key={k}>Wild Heart</em>, part]
                      )}
                    </p>
                  </div>

                  <HeadingTag className="hero__brand-title">
                    <span>{slide.title}</span>
                  </HeadingTag>

                  <div className="hero__intro-bottom">
                    <p className="hero__intro-body">{slide.description}</p>
                    <div className="hero__intro-actions">
                      <a
                        className="btn btn--primary"
                        href={`#${slide.ctaTarget}`}
                        tabIndex={isActive ? 0 : -1}
                        onClick={(e) => handleCta(e, slide.ctaTarget)}
                      >
                        <span className="btn__label">{slide.ctaLabel}</span>
                        <Icon name="arrowRight" size={18} className="btn__icon" />
                      </a>
                      {slide.secondaryCtaLabel ? (
                        <a
                          className="btn btn--ghost"
                          href={`#${slide.secondaryCtaTarget}`}
                          tabIndex={isActive ? 0 : -1}
                          onClick={(e) => handleCta(e, slide.secondaryCtaTarget)}
                        >
                          <span className="btn__label">{slide.secondaryCtaLabel}</span>
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={slide.id}
                className={`hero__content hero__content--${slide.align} ${isActive ? 'is-active' : ''}`}
                aria-hidden={!isActive}
              >
                <p className="hero__eyebrow">
                  <span className="hero__eyebrow-dot" aria-hidden="true" />
                  <span>{slide.wildlife}</span>
                </p>

                <HeadingTag className="hero__title">{slide.title}</HeadingTag>

                <p className="hero__desc">{slide.description}</p>

                <div className="hero__cta-wrap">
                  <a
                    className="btn btn--primary hero__cta-btn"
                    href={`#${slide.ctaTarget}`}
                    tabIndex={isActive ? 0 : -1}
                    onClick={(e) => handleCta(e, slide.ctaTarget)}
                  >
                    <span className="btn__label">{slide.ctaLabel}</span>
                    <Icon name="arrowRight" size={16} className="btn__icon" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom chrome: discreet brand signature, 11 slide indicators, and Prev/Next arrows only */}
        <div className="hero__footer">
          <div className="hero__signature" aria-hidden="true">
            <span className="hero__sig-brand">{BRAND.name}</span>
            <span className="hero__sig-tag">{BRAND.tagline}</span>
          </div>

          <div className="hero__dots" role="tablist" aria-label="Select wildlife slide">
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === active;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Slide ${idx + 1}: ${slide.title}`}
                  className={`hero__dot ${isActive ? 'is-active' : ''}`}
                  onClick={() => goTo(idx)}
                >
                  <span
                    key={isActive ? `bar-${active}-${cycle}` : `idle-${idx}`}
                    className="hero__dot-fill"
                    style={isActive ? { '--slide-ms': `${SLIDE_DURATION_MS}ms` } : undefined}
                  />
                </button>
              );
            })}
          </div>

          <div className="hero__controls">
            <button
              type="button"
              className="hero__ctrl"
              onClick={() => step(-1)}
              aria-label="Previous wildlife slide"
              title="Previous slide"
            >
              <Icon name="chevronLeft" size={16} />
            </button>

            <button
              type="button"
              className="hero__ctrl"
              onClick={() => step(1)}
              aria-label="Next wildlife slide"
              title="Next slide"
            >
              <Icon name="chevronRight" size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
