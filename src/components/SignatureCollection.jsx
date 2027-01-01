import { useCallback, useEffect, useRef, useState } from 'react';
import { SIGNATURE_COLLECTION, mailtoLink, whatsappLink } from '../data/content.js';
import { trackPackageView } from '../lib/analytics.js';
import { SectionTag, Heading } from './ui.jsx';
import Icon from './Icon.jsx';

const TOURS = SIGNATURE_COLLECTION.tours;
const TOTAL = TOURS.length;
const CROSSFADE_MS = 1100;

function buildWhatsappHref(tour) {
  const msg = [
    `Hello Wild Yala Safari,`,
    ``,
    `I would like to inquire for more details and availability about:`,
    `• Tour: ${tour.title} (${tour.shortTitle})`,
    `• Listed Rate: ${tour.price} ${tour.priceUnit}`,
    ``,
    `Could you please share full inclusions, duration and available dates?`,
  ].join('\n');
  return whatsappLink(msg);
}

function buildEmailHref(tour) {
  const subject = `Signature Collection Inquiry — ${tour.title} (${tour.shortTitle})`;
  const body = [
    `Hello Wild Yala Safari Team,`,
    ``,
    `I am interested in "${tour.title}" (${tour.shortTitle}) — ${tour.price} ${tour.priceUnit}.`,
    ``,
    `Please share full details, inclusions, and availability for my preferred dates.`,
    ``,
    `Preferred Date:`,
    `Number of Guests:`,
    ``,
    `Thank you!`,
  ].join('\n');
  return mailtoLink(subject, body);
}

/**
 * Signature Collection — all 6 compact circular tour cards displayed together in one row
 * floating over a seamless stacked-crossfade wildlife photograph, with minimal description
 * and WhatsApp/Email inquiry actions directly beneath.
 */
export default function SignatureCollection() {
  const [state, setState] = useState({
    active: 0,
    stack: [{ idx: 0, key: 0, initial: true }],
  });

  const activeRef = useRef(0);
  const seqRef = useRef(0);
  const pendingTargetRef = useRef(null);
  const pruneTimerRef = useRef(null);
  const decodedCacheRef = useRef(new Map());
  const cardRefs = useRef([]);
  const inquiryRef = useRef(null);
  const sectionRef = useRef(null);

  const { active, stack } = state;
  const tour = TOURS[active];

  const trackTourView = useCallback((idx) => {
    const t = TOURS[idx];
    if (!t) return;
    const usdPrice = Number(String(t.price || '').replace(/[^0-9.]/g, ''));
    trackPackageView(
      {
        id: t.id,
        name: `${t.shortTitle} — ${t.title}`,
        category: 'Signature Collection',
        price: usdPrice,
        currency: 'USD',
      },
      'signature'
    );
  }, []);

  // Pre-decode helper keeping viewport-appropriate Image bitmaps hot for zero-stutter crossfades
  const preloadTour = useCallback((idx) => {
    if (decodedCacheRef.current.has(idx)) return Promise.resolve();
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      const baseSrc = TOURS[idx].image.replace(/\.jpg$/i, '.webp');
      const mobileSrc = TOURS[idx].image.replace(/\.jpg$/i, '-960.webp');
      img.sizes = '100vw';
      img.srcset = `${mobileSrc} 960w, ${baseSrc} 1800w`;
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

  // Warm-decode all 6 optimized photos only when the section approaches the viewport (protects initial LCP)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      const timer = setTimeout(() => TOURS.forEach((_, idx) => preloadTour(idx)), 1200);
      return () => clearTimeout(timer);
    }
    let cancelled = false;
    let timer = null;
    let io = null;
    const warm = () => {
      if (cancelled) return;
      timer = setTimeout(() => {
        if (cancelled) return;
        TOURS.forEach((_, idx) => {
          if (!cancelled) preloadTour(idx);
        });
      }, 400);
      if (io) io.disconnect();
    };
    io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          warm();
          trackTourView(activeRef.current);
        }
      },
      { rootMargin: '400px 0px' }
    );
    io.observe(el);
    return () => {
      cancelled = true;
      if (io) io.disconnect();
      if (timer) clearTimeout(timer);
      clearTimeout(pruneTimerRef.current);
    };
  }, [preloadTour, trackTourView]);

  const commitTour = useCallback((normalized) => {
    if (activeRef.current === normalized) return;
    activeRef.current = normalized;
    const nextKey = ++seqRef.current;

    setState((curr) => ({
      active: normalized,
      stack: [...curr.stack.slice(-3), { idx: normalized, key: nextKey, initial: false }],
    }));

    clearTimeout(pruneTimerRef.current);
    pruneTimerRef.current = setTimeout(() => {
      setState((curr) => {
        if (curr.stack.length <= 1) return curr;
        return { ...curr, stack: [curr.stack[curr.stack.length - 1]] };
      });
    }, CROSSFADE_MS);
  }, []);

  const selectTour = useCallback(
    (idx) => {
      const normalized = ((idx % TOTAL) + TOTAL) % TOTAL;
      trackTourView(normalized);
      if (normalized === activeRef.current) return;
      pendingTargetRef.current = normalized;

      const cardEl = cardRefs.current[normalized];
      if (cardEl && window.matchMedia('(max-width: 767px)').matches) {
        cardEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }

      if (decodedCacheRef.current.has(normalized)) {
        commitTour(normalized);
      } else {
        preloadTour(normalized).then(() => {
          if (pendingTargetRef.current !== normalized) return;
          requestAnimationFrame(() => commitTour(normalized));
        });
      }
    },
    [commitTour, preloadTour, trackTourView]
  );

  const onSelectorKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectTour(activeRef.current + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectTour(activeRef.current - 1);
    }
  };

  const scrollToInquiry = (e) => {
    e.preventDefault();
    if (inquiryRef.current) {
      inquiryRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <section id="signature" className="section sig" ref={sectionRef} aria-labelledby="signature-title">
      <div className="sig__ambient" aria-hidden="true" />

      {/* Top Editorial Intro + All 6 Compact Circular Tour Cards */}
      <div className="container sig__top">
        <header className="sig__head">
          <SectionTag>{SIGNATURE_COLLECTION.label}</SectionTag>
          <Heading id="signature-title" className="sig__title">
            {SIGNATURE_COLLECTION.headingLead} <em>{SIGNATURE_COLLECTION.headingAccent}</em> {SIGNATURE_COLLECTION.headingEnd}
          </Heading>
          <p className="sig__subtitle" data-reveal="up">
            {SIGNATURE_COLLECTION.subtitle}
          </p>
        </header>

        <div className="sig__selector" data-reveal="up" onKeyDown={onSelectorKeyDown}>
          <div className="sig__track" role="tablist" aria-label="Signature Collection experiences">
            {TOURS.map((item, idx) => {
              const isActive = idx === active;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`sig-tab-${item.id}`}
                  aria-selected={isActive}
                  aria-controls="sig-panel-active"
                  className={`sig__card ${isActive ? 'is-active' : ''}`}
                  onClick={() => selectTour(idx)}
                  onMouseEnter={() => preloadTour(idx)}
                >
                  <span className="sig__ring">
                    <span className="sig__circle">
                      <img
                        src={item.thumb}
                        srcSet={item.thumb.replace(/\.jpg$/i, '.webp')}
                        alt={`${item.shortTitle} — ${item.title} in Yala National Park, Sri Lanka`}
                        width="520"
                        height="346"
                        loading="lazy"
                        decoding="async"
                        style={{ objectPosition: item.thumbPos }}
                      />
                    </span>
                  </span>
                  <span className="sig__card-name">{item.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Seamless Full-Width Featured Photograph (Stacked GPU Crossfade — Zero Blink/Flash) + Clean Description & Inquiry */}
      <div className="sig__stage-wrap" data-reveal="up">
        <article
          id="sig-panel-active"
          role="tabpanel"
          aria-labelledby={`sig-tab-${tour.id}`}
          className="sig__feature"
        >
          <div className="sig__visual">
            <div className="sig__photos" aria-live="off">
              {stack.map((layer) => {
                const item = TOURS[layer.idx];
                const isTop = layer.key === stack[stack.length - 1].key;
                return (
                  <div
                    key={layer.key}
                    className={`sig__photo-layer ${layer.initial ? 'is-initial' : 'is-entering'}`}
                    style={{ zIndex: layer.key + 1 }}
                    aria-hidden={!isTop}
                  >
                    <img
                      className="sig__photo"
                      src={item.image}
                      srcSet={`${item.image.replace(/\.jpg$/i, '-960.webp')} 960w, ${item.image.replace(/\.jpg$/i, '.webp')} 1800w`}
                      sizes="100vw"
                      alt={`${item.title} — ${item.subtitle} | Wild Yala Safari`}
                      width="1800"
                      height="1199"
                      loading="lazy"
                      decoding="async"
                      onLoad={
                        layer.initial
                          ? (e) => {
                              decodedCacheRef.current.set(layer.idx, e.currentTarget);
                            }
                          : undefined
                      }
                      style={{ objectPosition: item.heroPos }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="sig__top-melt" aria-hidden="true" />
            <div className="sig__scrim" aria-hidden="true" />

            <div className="container sig__visual-inner">
              <div key={`copy-${tour.id}`} className="sig__visual-copy sig__text-fade">
                <p className="sig__cat">
                  <span>Experience {tour.num}</span>
                  <span className="sig__cat-sep" aria-hidden="true">·</span>
                  <span>{tour.shortTitle}</span>
                </p>
                <h3 className="sig__tour-title">{tour.title}</h3>
                <p className="sig__tour-sub">{tour.subtitle}</p>
                <a href={`#sig-inquiry-${tour.id}`} className="sig__explore-cue" onClick={scrollToInquiry}>
                  <span>{tour.ctaLabel || `Explore ${tour.shortTitle}`}</span>
                  <span className="sig__explore-chev" aria-hidden="true">
                    <Icon name="chevronRight" size={14} />
                    <Icon name="chevronRight" size={14} />
                  </span>
                </a>
              </div>

              <div key={`rate-${tour.id}`} className="sig__price-badge sig__text-fade" aria-label={`Package rate ${tour.price} ${tour.priceUnit}`}>
                <span className="sig__price-lbl">Package Rate</span>
                <span className="sig__price-val tabular">{tour.price}</span>
                <span className="sig__price-unit">{tour.priceUnit}</span>
              </div>
            </div>
          </div>

          {/* Clean, Minimal Description + Inquiry Prompt Directly Underneath */}
          <div className="container sig__about-wrap" id={`sig-inquiry-${tour.id}`} ref={inquiryRef}>
            <div className="sig__about-bar">
              <div key={`desc-${tour.id}`} className="sig__about-copy sig__text-fade">
                <p className="eyebrow sig__label">About This Experience</p>
                <p className="sig__desc">{tour.description}</p>
              </div>

              <div className="sig__inquiry-box">
                <p className="sig__inquiry-prompt">
                  For more details, full inclusions &amp; availability, inquire with us via WhatsApp or Email.
                </p>
                <div className="sig__actions">
                  <a
                    className="btn btn--primary sig__btn"
                    href={buildWhatsappHref(tour)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon name="whatsapp" size={17} />
                    <span className="btn__label">Inquire via WhatsApp</span>
                    <Icon name="arrowRight" size={15} className="btn__icon" />
                  </a>

                  <a className="btn btn--ghost sig__btn" href={buildEmailHref(tour)}>
                    <Icon name="mail" size={17} />
                    <span className="btn__label">Send Email Inquiry</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Subtle 6-experience dots indicator */}
            <div className="sig__dots" aria-hidden="true">
              {TOURS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  tabIndex={-1}
                  className={`sig__dot ${idx === active ? 'is-active' : ''}`}
                  onClick={() => selectTour(idx)}
                  aria-label={`Select ${item.shortTitle}`}
                />
              ))}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
