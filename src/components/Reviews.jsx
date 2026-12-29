import { useCallback, useEffect, useRef, useState } from 'react';
import { BRAND, CONTACT } from '../data/content.js';
import { fetchGoogleReviews } from '../lib/api.js';
import { prefersReducedMotion } from '../lib/env.js';
import Icon from './Icon.jsx';

const AUTO_ROTATE_MS = 6500;

/**
 * Authentic Wild Yala Safari scene frames (reused from existing website assets)
 * used ONLY as decorative flanking atmosphere when live Google API credentials are
 * not yet connected — never paired with fabricated customer names or quotes.
 */
const ATMOSPHERE_FRAMES = [
  { id: 'atmo-1', src: './media/hero/slide-01.jpg', label: 'Yala Leopard', pos: '52% 38%' },
  { id: 'atmo-2', src: './media/hero/slide-03.jpg', label: 'Sri Lankan Tusker', pos: '50% 40%' },
  { id: 'atmo-3', src: './media/moment-approach.webp', label: 'Wild Trail Sighting', pos: '50% 54%' },
  { id: 'atmo-4', src: './media/hero/slide-06.jpg', label: 'Elephant Herd', pos: '50% 48%' },
];

/** Official multicolor Google "G" mark for compliant Google Reviews attribution. */
function GoogleLogo({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="grev__glogo">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

/** Precision 5-star Google rating display (exact fractional fills + smooth star appearance). */
function GoogleStars({ value = 0, size = 16, outlineOnly = false }) {
  const safeVal = Number.isFinite(Number(value)) ? Math.max(0, Math.min(5, Number(value))) : 0;
  return (
    <span
      className="grev__stars"
      role="img"
      aria-label={outlineOnly ? 'Five star Google rating scale' : `${safeVal.toFixed(1)} out of 5 stars on Google`}
    >
      {[0, 1, 2, 3, 4].map((idx) => {
        const fillPct = outlineOnly ? 0 : Math.max(0, Math.min(1, safeVal - idx)) * 100;
        return (
          <span key={idx} className="grev__star" style={{ '--i': idx, width: size, height: size }} aria-hidden="true">
            <svg viewBox="0 0 24 24" width={size} height={size}>
              <path
                className="grev__star-bg"
                d="m12 2.4 2.9 5.88 6.49.95-4.7 4.58 1.11 6.47L12 17.22l-5.8 3.06 1.11-6.47-4.7-4.58 6.49-.95L12 2.4Z"
              />
            </svg>
            {fillPct > 0 ? (
              <span className="grev__star-fill" style={{ width: `${fillPct}%` }}>
                <svg viewBox="0 0 24 24" width={size} height={size}>
                  <path d="m12 2.4 2.9 5.88 6.49.95-4.7 4.58 1.11 6.47L12 17.22l-5.8 3.06 1.11-6.47-4.7-4.58 6.49-.95L12 2.4Z" />
                </svg>
              </span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
}

function formatReviewDate(publishTime, relativeTime) {
  if (relativeTime) return relativeTime;
  if (!publishTime) return '';
  try {
    return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(publishTime));
  } catch {
    return '';
  }
}

function getInitials(name = 'G') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || 'G').slice(0, 2).toUpperCase();
}

/** Smaller vertical guest profile image card flanking the featured centre review. */
function SideProfileCard({ review, onSelect, depth = 'inner', side = 'left' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasPhoto = Boolean(review.authorPhoto) && !imgFailed;

  return (
    <button
      type="button"
      className={`grev__side grev__side--${depth} grev__side--${side}`}
      onClick={onSelect}
      aria-label={`Read Google review by ${review.authorName}`}
    >
      {hasPhoto ? (
        <img
          className="grev__side-img"
          src={review.authorPhoto}
          alt={review.authorName}
          width="160"
          height="220"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="grev__side-mono" aria-hidden="true">
          <span>{getInitials(review.authorName)}</span>
        </span>
      )}
      <span className="grev__side-shade" aria-hidden="true" />
      <span className="grev__side-badge" aria-hidden="true">
        <GoogleLogo size={12} />
        <span>{Number(review.rating).toFixed(1)}</span>
      </span>
      <span className="grev__side-cap">
        <strong>{review.authorName}</strong>
        {review.relativeTime ? <small>{review.relativeTime}</small> : null}
      </span>
    </button>
  );
}

/** Large featured centre Google review card with profile portrait, verbatim quote & attribution. */
function FeaturedReviewCard({ review, direction, expanded, onToggleExpand }) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasPhoto = Boolean(review.authorPhoto) && !imgFailed;
  const maxChars = 320;
  const fullText = review.text || '';
  const isLong = fullText.length > maxChars;
  const shownText = isLong && !expanded ? `${fullText.slice(0, maxChars).trimEnd()}…` : fullText;
  const dateLabel = formatReviewDate(review.publishTime, review.relativeTime);

  return (
    <article
      key={review.id}
      className={`grev__featured grev__featured--${direction}`}
      aria-live="polite"
    >
      <div className="grev__feat-portrait">
        {hasPhoto ? (
          <img
            src={review.authorPhoto}
            alt={review.authorName}
            width="240"
            height="300"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="grev__feat-mono" aria-hidden="true">
            <span>{getInitials(review.authorName)}</span>
          </div>
        )}
        <a
          className="grev__feat-source"
          href={review.reviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Verified review on Google"
        >
          <GoogleLogo size={14} />
          <span>Google</span>
        </a>
      </div>

      <div className="grev__feat-body">
        <div className="grev__feat-top">
          <GoogleStars value={review.rating} size={17} />
          {dateLabel ? <span className="grev__feat-date">{dateLabel}</span> : null}
        </div>

        <span className="grev__qmark" aria-hidden="true">
          “
        </span>

        {shownText ? (
          <blockquote className="grev__feat-quote">
            <p>{shownText}</p>
            {isLong ? (
              <button
                type="button"
                className="grev__more"
                onClick={onToggleExpand}
                aria-expanded={expanded}
              >
                {expanded ? 'Show less' : 'Read full review'}
              </button>
            ) : null}
          </blockquote>
        ) : (
          <p className="grev__feat-quote grev__feat-quote--muted">
            Rated {review.rating} out of 5 stars on Google.
          </p>
        )}

        <footer className="grev__feat-foot">
          <div>
            {review.authorUrl ? (
              <a
                href={review.authorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="grev__feat-author"
              >
                {review.authorName}
              </a>
            ) : (
              <strong className="grev__feat-author">{review.authorName}</strong>
            )}
            <span className="grev__feat-verified">Verified Google Traveller</span>
          </div>
          <a
            className="grev__feat-link"
            href={review.reviewUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            View on Google <Icon name="arrowUpRight" size={14} />
          </a>
        </footer>
      </div>
    </article>
  );
}

/**
 * WILD YALA SAFARI — Centered Horizontal Google Testimonial Carousel
 *
 * Full-width forest-green outer backdrop + centered natural ivory panel + centered heading
 * + horizontal testimonial carousel featuring one large centre review flanked by smaller
 * guest profile image cards and circular navigation arrows.
 *
 * Strictly authentic: powered by `/api/reviews/google` (Google Places API New v1, latest first).
 * Never displays fabricated ratings, counts, or customer testimonials when credentials are absent.
 */
export default function Reviews() {
  const [state, setState] = useState({
    loading: true,
    configured: false,
    unavailable: false,
    rating: null,
    totalReviews: null,
    reviews: [],
    profileUrl: CONTACT.mapUrl,
    writeReviewUrl: CONTACT.mapUrl,
    attribution: 'Powered by Google',
  });

  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState('next');
  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const touchRef = useRef(null);

  useEffect(() => {
    let alive = true;
    fetchGoogleReviews().then((data) => {
      if (!alive) return;
      const profileUrl = data?.profileUrl || CONTACT.mapUrl;
      const writeReviewUrl = data?.writeReviewUrl || profileUrl;
      setState({
        loading: false,
        configured: Boolean(data?.configured),
        unavailable: Boolean(data?.unavailable),
        rating: typeof data?.rating === 'number' ? data.rating : null,
        totalReviews: typeof data?.totalReviews === 'number' ? data.totalReviews : null,
        reviews: Array.isArray(data?.reviews) ? data.reviews : [],
        profileUrl,
        writeReviewUrl,
        attribution: data?.attribution || 'Powered by Google',
      });
    });
    return () => {
      alive = false;
    };
  }, []);

  const reviews = state.reviews;
  const total = reviews.length;
  const hasLiveReviews = total > 0;
  const hasLiveScore = state.rating !== null && state.totalReviews !== null;
  const safeIdx = hasLiveReviews ? activeIdx % total : 0;

  const goTo = useCallback(
    (nextIdx, dir = 'next') => {
      if (total <= 1) return;
      setExpanded(false);
      setDirection(dir);
      setActiveIdx(((nextIdx % total) + total) % total);
    },
    [total]
  );

  const step = useCallback(
    (delta) => {
      goTo(safeIdx + delta, delta >= 0 ? 'next' : 'prev');
    },
    [goTo, safeIdx]
  );

  // Gentle automatic rotation; pauses immediately when hovered, focused, or expanded
  useEffect(() => {
    if (total <= 1 || paused || expanded || prefersReducedMotion()) return undefined;
    const timer = window.setInterval(() => {
      setDirection('next');
      setActiveIdx((i) => (i + 1) % total);
    }, AUTO_ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [total, paused, expanded]);

  // Compute unique non-duplicate flanking cards on left & right of centre review
  const getIdx = (offset) => ((safeIdx + offset) % total + total) % total;
  const leftCards =
    total >= 5
      ? [
          { idx: getIdx(-2), depth: 'outer' },
          { idx: getIdx(-1), depth: 'inner' },
        ]
      : total >= 3
        ? [{ idx: getIdx(-1), depth: 'inner' }]
        : [];

  const rightCards =
    total >= 5
      ? [
          { idx: getIdx(1), depth: 'inner' },
          { idx: getIdx(2), depth: 'outer' },
        ]
      : total >= 2
        ? [{ idx: getIdx(1), depth: 'inner' }]
        : [];

  const onKeyDown = (e) => {
    if (!hasLiveReviews || total <= 1) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  };

  return (
    <section
      id="reviews"
      className="section grev"
      aria-labelledby="reviews-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <div className="grev__bg-glow" aria-hidden="true" />

      <div className="container">
        {/* Large Centered Natural Ivory Editorial Panel */}
        <div className="grev__panel" data-reveal="up">
          {/* Centered Top Heading & Live Google Rating Summary Pill */}
          <header className="grev__head">
            <a
              className="grev__pill"
              href={state.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Wild Yala Safari on Google Reviews"
            >
              <GoogleLogo size={17} />
              <span className="grev__pill-brand">Google Reviews</span>
              {hasLiveScore ? (
                <>
                  <span className="grev__pill-sep" aria-hidden="true">·</span>
                  <GoogleStars value={state.rating} size={13} />
                  <strong className="grev__pill-score">{state.rating.toFixed(1)}</strong>
                  <span className="grev__pill-count">({state.totalReviews.toLocaleString('en-US')})</span>
                </>
              ) : null}
            </a>

            <h2 id="reviews-title" className="grev__title">
              WHAT OUR TRAVELLERS ARE SAYING
            </h2>
            <p className="grev__subtitle">
              Real experiences. Unforgettable wildlife encounters.
            </p>
          </header>

          {/* Horizontal Testimonial Carousel Stage */}
          {hasLiveReviews ? (
            <div
              className="grev__stage-wrap"
              role="region"
              aria-roledescription="carousel"
              aria-label="Google guest reviews carousel"
              tabIndex={0}
              onKeyDown={onKeyDown}
              onTouchStart={(e) => {
                setPaused(true);
                touchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
              }}
              onTouchEnd={(e) => {
                if (touchRef.current) {
                  const dx = e.changedTouches[0].clientX - touchRef.current.x;
                  const dy = e.changedTouches[0].clientY - touchRef.current.y;
                  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                    step(dx < 0 ? 1 : -1);
                  }
                }
                touchRef.current = null;
                setPaused(false);
              }}
            >
              {/* Left Circular Arrow */}
              {total > 1 ? (
                <button
                  type="button"
                  className="grev__arrow grev__arrow--prev"
                  onClick={() => step(-1)}
                  aria-label="Previous Google review"
                >
                  <Icon name="chevronLeft" size={20} />
                </button>
              ) : null}

              {/* Coverflow Track: Left Guest Profile Cards · Large Center Review · Right Guest Profile Cards */}
              <div className="grev__track">
                {leftCards.length > 0 ? (
                  <div className="grev__flank grev__flank--left">
                    {leftCards.map(({ idx, depth }) => (
                      <SideProfileCard
                        key={`L-${reviews[idx].id}`}
                        review={reviews[idx]}
                        depth={depth}
                        side="left"
                        onSelect={() => goTo(idx, 'prev')}
                      />
                    ))}
                  </div>
                ) : null}

                <div className="grev__center">
                  <FeaturedReviewCard
                    review={reviews[safeIdx]}
                    direction={direction}
                    expanded={expanded}
                    onToggleExpand={() => setExpanded((v) => !v)}
                  />
                </div>

                {rightCards.length > 0 ? (
                  <div className="grev__flank grev__flank--right">
                    {rightCards.map(({ idx, depth }) => (
                      <SideProfileCard
                        key={`R-${reviews[idx].id}`}
                        review={reviews[idx]}
                        depth={depth}
                        side="right"
                        onSelect={() => goTo(idx, 'next')}
                      />
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Right Circular Arrow */}
              {total > 1 ? (
                <button
                  type="button"
                  className="grev__arrow grev__arrow--next"
                  onClick={() => step(1)}
                  aria-label="Next Google review"
                >
                  <Icon name="chevronRight" size={20} />
                </button>
              ) : null}

              {/* Mobile Compact Adjacent Previews + Arrows Row */}
              {total > 1 ? (
                <div className="grev__mobile-nav">
                  <button
                    type="button"
                    className="grev__arrow grev__arrow--sm"
                    onClick={() => step(-1)}
                    aria-label="Previous Google review"
                  >
                    <Icon name="chevronLeft" size={18} />
                  </button>

                  <div className="grev__dots" role="tablist" aria-label="Choose Google review">
                    {reviews.map((r, i) => (
                      <button
                        key={r.id}
                        type="button"
                        role="tab"
                        aria-selected={i === safeIdx}
                        aria-label={`Review by ${r.authorName}`}
                        className={`grev__dot ${i === safeIdx ? 'is-active' : ''}`}
                        onClick={() => goTo(i, i > safeIdx ? 'next' : 'prev')}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    className="grev__arrow grev__arrow--sm"
                    onClick={() => step(1)}
                    aria-label="Next Google review"
                  >
                    <Icon name="chevronRight" size={18} />
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            /* Authentic Unfabricated Stage Keeping Exact Centered Carousel Composition While API Credentials Are Pending */
            <div className="grev__stage-wrap grev__stage-wrap--setup">
              <div className="grev__track">
                <div className="grev__flank grev__flank--left" aria-hidden="true">
                  <div className="grev__atmo grev__atmo--outer">
                    <img src={ATMOSPHERE_FRAMES[0].src} alt="" width="240" height="320" loading="lazy" decoding="async" style={{ objectPosition: ATMOSPHERE_FRAMES[0].pos }} />
                  </div>
                  <div className="grev__atmo grev__atmo--inner">
                    <img src={ATMOSPHERE_FRAMES[1].src} alt="" width="240" height="320" loading="lazy" decoding="async" style={{ objectPosition: ATMOSPHERE_FRAMES[1].pos }} />
                  </div>
                </div>

                <div className="grev__center">
                  <article className="grev__setup-card" aria-live="polite">
                    <div className="grev__setup-badge">
                      <GoogleLogo size={20} />
                      <span>{BRAND.name} · Official Google Profile</span>
                    </div>

                    <GoogleStars outlineOnly size={20} />

                    <h3 className="grev__setup-title">
                      {state.loading
                        ? 'Connecting to Google Reviews…'
                        : state.unavailable && state.configured
                          ? 'Live Google Reviews Temporarily Unavailable'
                          : 'Verified Google Traveller Reviews'}
                    </h3>

                    <p className="grev__setup-desc">
                      {state.loading
                        ? 'Retrieving the latest guest experiences from our official Google Business Profile.'
                        : state.unavailable && state.configured
                          ? 'We could not reach Google Places right now. You can read every authentic guest review directly on our official Google Business Profile.'
                          : 'Our review carousel is connected for real, unedited Google Business Profile reviews — latest stories first, with zero fabricated testimonials. Live guest reviews appear here automatically once your Google Places API credentials are configured.'}
                    </p>

                    <div className="grev__setup-actions">
                      <a
                        className="grev__btn grev__btn--forest"
                        href={state.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <GoogleLogo size={16} />
                        <span>Read Reviews on Google</span>
                        <Icon name="arrowUpRight" size={15} />
                      </a>
                      <a
                        className="grev__btn grev__btn--outline"
                        href={state.writeReviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>Share Your Google Review</span>
                        <Icon name="arrowUpRight" size={15} />
                      </a>
                    </div>
                  </article>
                </div>

                <div className="grev__flank grev__flank--right" aria-hidden="true">
                  <div className="grev__atmo grev__atmo--inner">
                    <img src={ATMOSPHERE_FRAMES[2].src} alt="" width="240" height="320" loading="lazy" decoding="async" style={{ objectPosition: ATMOSPHERE_FRAMES[2].pos }} />
                  </div>
                  <div className="grev__atmo grev__atmo--outer">
                    <img src={ATMOSPHERE_FRAMES[3].src} alt="" width="240" height="320" loading="lazy" decoding="async" style={{ objectPosition: ATMOSPHERE_FRAMES[3].pos }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Subtle Bottom Google Attribution & Profile Actions */}
          <footer className="grev__footer">
            <span className="grev__attrib">
              <GoogleLogo size={15} />
              <span>
                {state.attribution}
                {hasLiveScore
                  ? ` · ${state.rating.toFixed(1)} / 5 from ${state.totalReviews.toLocaleString('en-US')} reviews`
                  : ' · Authentic Business Profile Integration'}
              </span>
            </span>

            {hasLiveReviews ? (
              <div className="grev__footer-links">
                <a
                  className="grev__btn grev__btn--forest"
                  href={state.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Read All Reviews on Google</span>
                  <Icon name="arrowUpRight" size={15} />
                </a>
                <a
                  className="grev__btn grev__btn--outline"
                  href={state.writeReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Write a Review</span>
                  <Icon name="arrowUpRight" size={15} />
                </a>
              </div>
            ) : null}
          </footer>
        </div>
      </div>
    </section>
  );
}
