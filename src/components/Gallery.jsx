import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GALLERY_INTRO, GALLERY_PHOTOS, GALLERY_VIDEOS, MOTION_INTRO } from '../data/galleryMedia.js';
import { gsap } from '../lib/gsap.js';
import { prefersReducedMotion } from '../lib/env.js';
import { SectionTag, Heading, Modal, CloseButton } from './ui.jsx';
import Icon from './Icon.jsx';
import GuestMoments from './GuestMoments.jsx';

const pad2 = (n) => String(n).padStart(2, '0');

/**
 * Full-Viewport-Style Cinematic Wildlife Photography Slider
 * Inspired by BBC Earth / Animal Planet dark documentary photography experiences.
 * Features zero-glitch stacked crossfades, editorial left typography, slide counter,
 * 3 vertical bottom-right previews, keyboard + swipe navigation, and EXPLORE ALL access.
 */
function PhotoShowcase({ photos, activeIdx, onSelect, onStep, onOpenExplore, onOpenLightbox, modalOpen }) {
  const [layers, setLayers] = useState([{ idx: activeIdx, uid: 0 }]);
  const uidRef = useRef(0);
  const stageRef = useRef(null);
  const touchRef = useRef(null);
  const active = photos[activeIdx];
  const total = photos.length;

  // Stack incoming slide smoothly on top of outgoing slide to prevent any flash or jump
  useEffect(() => {
    setLayers((curr) => {
      const top = curr[curr.length - 1];
      if (top && top.idx === activeIdx) return curr;
      uidRef.current += 1;
      return [...curr.slice(-1), { idx: activeIdx, uid: uidRef.current }];
    });
  }, [activeIdx]);

  // Prune buried layer cleanly once transition settles
  useEffect(() => {
    if (layers.length <= 1) return undefined;
    const t = window.setTimeout(() => {
      setLayers((curr) => (curr.length > 1 ? curr.slice(-1) : curr));
    }, 1150);
    return () => window.clearTimeout(t);
  }, [layers]);

  // Lightly preload only the immediate next & previous photographs (never the whole set at once)
  useEffect(() => {
    const nextPhoto = photos[(activeIdx + 1) % total];
    const prevPhoto = photos[(activeIdx - 1 + total) % total];
    [nextPhoto, prevPhoto].forEach((p) => {
      if (!p) return;
      const img = new Image();
      img.decoding = 'async';
      img.src = p.src;
    });
  }, [activeIdx, photos, total]);

  // Keyboard arrow navigation when showcase is visible/focused and no modal is open
  useEffect(() => {
    if (modalOpen) return undefined;
    const onKey = (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const inView = rect.top < window.innerHeight * 0.72 && rect.bottom > window.innerHeight * 0.28;
      if (!inView && !el.contains(document.activeElement)) return;
      e.preventDefault();
      onStep(e.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, onStep]);

  // Next 3 upcoming photographs for the Animal Planet-style vertical preview strip
  const previews = useMemo(
    () =>
      [1, 2, 3].map((offset) => {
        const idx = (activeIdx + offset) % total;
        return { idx, photo: photos[idx] };
      }),
    [activeIdx, photos, total]
  );

  const progressPct = ((activeIdx + 1) / total) * 100;

  return (
    <div
      ref={stageRef}
      className="wgal-stage"
      role="region"
      aria-roledescription="carousel"
      aria-label="Moments from the Wild wildlife photography showcase"
      tabIndex={0}
      onTouchStart={(e) => {
        touchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        if (!touchRef.current) return;
        const dx = e.changedTouches[0].clientX - touchRef.current.x;
        const dy = e.changedTouches[0].clientY - touchRef.current.y;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          onStep(dx < 0 ? 1 : -1);
        }
        touchRef.current = null;
      }}
    >
      {/* Stacked Full-Bleed Photography Background */}
      <div className="wgal-stage__slides">
        {layers.map((layer, layerPos) => {
          const item = photos[layer.idx];
          const isTop = layerPos === layers.length - 1;
          const isEntering = layer.uid > 0 && isTop;
          return (
            <div
              key={layer.uid}
              className={`wgal-stage__layer ${isEntering ? 'is-entering' : 'is-base'}`}
              aria-hidden={!isTop}
            >
              <img
                className="wgal-stage__img"
                src={item.src}
                alt={isTop ? (item.alt || `${item.title} — ${item.category} in ${item.location}`) : ''}
                width={item.width || 1600}
                height={item.height || 1067}
                loading="lazy"
                decoding="async"
                style={{
                  '--wpos-d': item.pos || '50% 45%',
                  '--wpos-m': item.mobilePos || item.pos || '50% 45%',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Subtle Dark Forest-Charcoal Scrims for Crisp Readability Without Dulling the Subject */}
      <div className="wgal-stage__scrim" aria-hidden="true" />
      <div className="wgal-stage__frame-glow" aria-hidden="true" />

      {/* Top Documentary Bar: Category / Location Left · Counter & Full-Screen Right */}
      <div className="wgal-stage__top">
        <div className="wgal-stage__meta" key={`meta-${active.id}`}>
          <span className="wgal-stage__dot" aria-hidden="true" />
          <span className="wgal-stage__cat">{active.category}</span>
          {active.location ? (
            <>
              <span className="wgal-stage__sep" aria-hidden="true">·</span>
              <span className="wgal-stage__loc">{active.location}</span>
            </>
          ) : null}
        </div>

        <div className="wgal-stage__top-right">
          <div className="wgal-stage__counter" aria-live="polite">
            <span className="wgal-stage__counter-cur">{pad2(activeIdx + 1)}</span>
            <span className="wgal-stage__counter-slash">/</span>
            <span className="wgal-stage__counter-tot">{pad2(total)}</span>
          </div>
          <button
            type="button"
            className="wgal-stage__iconbtn"
            onClick={() => onOpenLightbox(activeIdx)}
            aria-label={`View ${active.title} full screen`}
            title="View full screen"
          >
            <Icon name="expand" size={16} />
          </button>
        </div>
      </div>

      {/* Bottom Interactive Editorial Grid: Left Story & Controls · Right Vertical Previews & Explore All */}
      <div className="wgal-stage__bottom">
        {/* Left Editorial Typography & Minimal Navigation */}
        <div className="wgal-stage__copy">
          <div key={active.id} className="wgal-stage__copy-anim">
            <h3 className="wgal-stage__title">{active.title}</h3>
            <p className="wgal-stage__desc">{active.description}</p>
          </div>

          <div className="wgal-stage__controls">
            <div className="wgal-stage__arrows">
              <button
                type="button"
                className="wgal-stage__arrow"
                onClick={() => onStep(-1)}
                aria-label="Previous wildlife photograph"
              >
                <Icon name="chevronLeft" size={18} />
              </button>
              <button
                type="button"
                className="wgal-stage__arrow"
                onClick={() => onStep(1)}
                aria-label="Next wildlife photograph"
              >
                <Icon name="chevronRight" size={18} />
              </button>
            </div>

            {/* Minimal Progress Track + Direct Slide Dots */}
            <div className="wgal-stage__progress-wrap" aria-label="Slide progress">
              <div className="wgal-stage__track">
                <span className="wgal-stage__fill" style={{ width: `${progressPct}%` }} />
              </div>
              <div className="wgal-stage__dots" role="tablist" aria-label="Choose photograph">
                {photos.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={i === activeIdx}
                    aria-label={`Slide ${pad2(i + 1)}: ${p.title}`}
                    className={`wgal-stage__dotbtn ${i === activeIdx ? 'is-active' : ''}`}
                    onClick={() => onSelect(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Vertical Thumbnail Previews + EXPLORE ALL (Animal Planet inspired) */}
        <div className="wgal-stage__rail">
          <div className="wgal-previews" aria-label="Upcoming photographs">
            {previews.map(({ idx, photo }) => (
              <button
                key={photo.id}
                type="button"
                className="wgal-preview"
                onClick={() => onSelect(idx)}
                aria-label={`Jump to ${photo.title}`}
              >
                <img
                  src={photo.thumb}
                  alt={photo.alt || `${photo.title} — Yala National Park wildlife photography`}
                  width="420"
                  height="560"
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: photo.pos || '50% 45%' }}
                />
                <span className="wgal-preview__shade" aria-hidden="true" />
                <span className="wgal-preview__num">{pad2(idx + 1)}</span>
                <span className="wgal-preview__title">{photo.title}</span>
              </button>
            ))}
          </div>

          <button type="button" className="wgal-explore-btn" onClick={onOpenExplore}>
            <span className="wgal-explore-btn__label">Explore All</span>
            <span className="wgal-explore-btn__count">{pad2(total)}</span>
            <Icon name="arrowUpRight" size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Full-Screen Editorial Photography Collection (opened via EXPLORE ALL).
 * Immersive magazine-proportion spreads (not conventional uniform cards).
 */
function ExploreAllModal({ open, photos, onClose, onSelectPhoto }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="explore-collection-title" variant="full" className="wgal-collection-modal">
      {open ? (
        <div className="wgal-col">
          <header className="wgal-col__head">
            <div>
              <p className="wgal-col__eyebrow">Wild Yala Safari · Photography Archive</p>
              <h3 id="explore-collection-title" className="wgal-col__title">
                Moments from the <em>Wild</em>
              </h3>
            </div>
            <div className="wgal-col__head-right">
              <span className="wgal-col__count">{pad2(photos.length)} Photographs</span>
              <CloseButton onClick={onClose} />
            </div>
          </header>

          <div className="wgal-col__scroll">
            <div className="wgal-editorial">
              {photos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  className={`wgal-plate wgal-plate--${photo.spread || 'standard'}`}
                  onClick={() => onSelectPhoto(idx)}
                  aria-label={`Inspect ${photo.title} full screen`}
                >
                  <span className="wgal-plate__media">
                    <img
                      src={photo.src}
                      alt={photo.alt || photo.description}
                      width={photo.width || 1600}
                      height={photo.height || 1067}
                      loading="lazy"
                      decoding="async"
                      style={{ objectPosition: photo.pos || '50% 45%' }}
                    />
                  </span>
                  <span className="wgal-plate__shade" aria-hidden="true" />
                  <span className="wgal-plate__meta">
                    <span className="wgal-plate__num">{pad2(idx + 1)}</span>
                    <span className="wgal-plate__cat">{photo.category}</span>
                  </span>
                  <span className="wgal-plate__cap">
                    <strong className="wgal-plate__title">{photo.title}</strong>
                    <span className="wgal-plate__desc">{photo.description}</span>
                  </span>
                  <span className="wgal-plate__expand" aria-hidden="true">
                    <Icon name="expand" size={16} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

/** Immersive Full-Screen Photo Lightbox (Previous, Next, Close, Keyboard & Swipe). */
function PhotoLightbox({ photos, index, onClose, onNav }) {
  const item = index >= 0 ? photos[index] : null;
  const imgRef = useRef(null);
  const touchRef = useRef(null);

  useEffect(() => {
    if (index < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') onNav(1);
      if (e.key === 'ArrowLeft') onNav(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, onNav]);

  useEffect(() => {
    if (!imgRef.current || prefersReducedMotion()) return;
    gsap.fromTo(imgRef.current, { opacity: 0, scale: 1.025 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' });
  }, [index]);

  return (
    <Modal open={index >= 0} onClose={onClose} labelledBy="wlb-title" variant="full" className="lightbox wgal-lightbox">
      {item ? (
        <div
          className="lightbox__inner"
          onTouchStart={(e) => {
            touchRef.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchRef.current == null) return;
            const dx = e.changedTouches[0].clientX - touchRef.current;
            if (Math.abs(dx) > 48) onNav(dx < 0 ? 1 : -1);
            touchRef.current = null;
          }}
        >
          <div className="lightbox__top">
            <span className="wgal-lb__counter">
              <strong>{pad2(index + 1)}</strong> / {pad2(photos.length)}
              <span className="wgal-lb__cat"> · {item.category}</span>
            </span>
            <CloseButton onClick={onClose} />
          </div>

          <figure className="lightbox__figure">
            <img
              ref={imgRef}
              key={item.id}
              src={item.src}
              srcSet={/\.jpe?g$/i.test(item.src) ? item.src.replace(/\.jpe?g$/i, '.webp') : undefined}
              alt={item.description}
              width={item.width || 1200}
              height={item.height || 800}
              decoding="async"
              style={{ objectFit: 'contain' }}
            />
            <figcaption>
              <h3 id="wlb-title">{item.title}</h3>
              <p>{item.description}</p>
            </figcaption>
          </figure>

          <button type="button" className="icon-btn lightbox__nav lightbox__nav--prev" onClick={() => onNav(-1)} aria-label="Previous photograph">
            <Icon name="chevronLeft" size={22} />
          </button>
          <button type="button" className="icon-btn lightbox__nav lightbox__nav--next" onClick={() => onNav(1)} aria-label="Next photograph">
            <Icon name="chevronRight" size={22} />
          </button>

          <div className="lightbox__thumbs">
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className={i === index ? 'is-active' : ''}
                onClick={() => onNav(i - index)}
                aria-label={`Show ${p.title}`}
              >
                <img src={p.thumb} alt="" loading="lazy" width="96" height="54" />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

/**
 * Separate Documentary Video Experience — "WILD IN MOTION"
 * Strictly separated from photography. Loads zero video bytes upfront: displays high-resolution
 * poster thumbnails and mounts a single video stream only when the visitor plays or opens full screen.
 */
function WildInMotion({ videos, modalVideoIdx, onOpenCinema }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef(null);
  const active = videos[activeIdx];

  // Reset inline playback cleanly when switching reels or opening fullscreen cinema
  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
  }, [activeIdx]);

  useEffect(() => {
    if (modalVideoIdx >= 0 && videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, [modalVideoIdx]);

  // Attach listeners only while inline video is mounted
  useEffect(() => {
    const v = videoRef.current;
    if (!isPlaying || !v) return undefined;
    v.muted = muted;
    v.play().catch(() => {});

    const onTime = () => {
      if (v.duration && Number.isFinite(v.duration)) {
        setProgress((v.currentTime / v.duration) * 100);
      }
    };
    const onEnded = () => {
      setIsPlaying(false);
      setProgress(0);
    };
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('ended', onEnded);
    return () => {
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('ended', onEnded);
    };
  }, [isPlaying, active.src]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  const togglePlay = () => {
    if (!isPlaying) {
      setIsPlaying(true);
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const onSeek = (e) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    v.currentTime = ratio * v.duration;
    setProgress(ratio * 100);
  };

  const stepVideo = (delta) => {
    setActiveIdx((i) => (i + delta + videos.length) % videos.length);
  };

  const isPortrait = active.orientation === 'portrait';

  return (
    <div className="wmotion" id="wild-in-motion">
      <div className="wmotion__header" data-reveal="up">
        <div className="wmotion__header-copy">
          <p className="wmotion__eyebrow">
            <span className="wgal-stage__dot" aria-hidden="true" />
            {MOTION_INTRO.eyebrow}
          </p>
          <h3 className="wmotion__heading">
            {MOTION_INTRO.headingLead} <em>{MOTION_INTRO.headingAccent}</em>
          </h3>
          <p className="wmotion__sub">{MOTION_INTRO.subtitle}</p>
        </div>

        <div className="wmotion__header-nav">
          <span className="wmotion__counter">
            <strong>{pad2(activeIdx + 1)}</strong> / {pad2(videos.length)}
          </span>
          <button type="button" className="wgal-stage__arrow" onClick={() => stepVideo(-1)} aria-label="Previous documentary reel">
            <Icon name="chevronLeft" size={17} />
          </button>
          <button type="button" className="wgal-stage__arrow" onClick={() => stepVideo(1)} aria-label="Next documentary reel">
            <Icon name="chevronRight" size={17} />
          </button>
        </div>
      </div>

      {/* Documentary Screening Theater (Left: Featured Player · Right: Documentary Playlist) */}
      <div className="wmotion__theater" data-reveal="up">
        {/* Main Screening Stage */}
        <article className="wmotion__screen">
          <div className={`wmotion__viewport ${isPortrait ? 'is-portrait' : 'is-landscape'} ${isPlaying ? 'is-playing' : ''}`}>
            {/* Subtle blurred ambient cinema fill for portrait wildlife reels */}
            {isPortrait ? (
              <img className="wmotion__backdrop" src={active.poster} alt="" aria-hidden="true" loading="lazy" decoding="async" />
            ) : null}

            {isPlaying ? (
              <video
                ref={videoRef}
                key={active.id}
                className="wmotion__video"
                src={active.src}
                poster={active.poster}
                preload="metadata"
                muted={muted}
                playsInline
                controls={false}
                onClick={togglePlay}
                onDoubleClick={() => onOpenCinema(activeIdx)}
                aria-label={active.title}
              />
            ) : (
              <img
                key={active.id}
                className="wmotion__poster"
                src={active.poster}
                alt={`${active.title} — ${active.description}`}
                width={isPortrait ? 576 : 832}
                height={isPortrait ? 1024 : 464}
                loading="lazy"
                decoding="async"
                onClick={togglePlay}
              />
            )}

            <span className="wmotion__vignette" aria-hidden="true" />

            {/* Top Controls */}
            <div className="wmotion__topbar">
              <span className="wmotion__chip">
                <Icon name="film" size={12} />
                {active.category}
                {active.duration ? <span className="wmotion__dur"> · {active.duration}</span> : null}
              </span>

              <div className="wmotion__ctrls">
                {isPlaying ? (
                  <button
                    type="button"
                    className="wgal-stage__iconbtn"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? 'Unmute video' : 'Mute video'}
                    title={muted ? 'Sound on' : 'Mute'}
                  >
                    <Icon name={muted ? 'volumeOff' : 'volumeOn'} size={15} />
                  </button>
                ) : null}
                <button
                  type="button"
                  className="wgal-stage__iconbtn"
                  onClick={() => onOpenCinema(activeIdx)}
                  aria-label={`Watch ${active.title} full screen`}
                  title="Full screen cinema"
                >
                  <Icon name="expand" size={15} />
                </button>
              </div>
            </div>

            {/* Center Documentary Play Button (visible when paused) */}
            {!isPlaying ? (
              <button
                type="button"
                className="wmotion__play"
                onClick={togglePlay}
                aria-label={`Play ${active.title}`}
              >
                <Icon name="play" size={26} />
              </button>
            ) : null}

            {/* Interactive Bottom Progress Scrub Bar while Playing */}
            {isPlaying ? (
              <div
                className="wmotion__seek"
                onClick={onSeek}
                role="slider"
                aria-label="Video playback progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                tabIndex={-1}
              >
                <span style={{ width: `${progress}%` }} />
              </div>
            ) : null}
          </div>

          {/* Documentary Caption & Action Bar */}
          <div className="wmotion__caption">
            <div className="wmotion__cap-text" key={active.id}>
              <p className="wmotion__loc">
                <Icon name="pin" size={13} /> {active.location}
              </p>
              <h4 className="wmotion__title">{active.title}</h4>
              <p className="wmotion__desc">{active.description}</p>
            </div>

            <div className="wmotion__cap-actions">
              <button type="button" className="btn btn--primary" onClick={togglePlay}>
                <Icon name={isPlaying ? 'pause' : 'play'} size={14} />
                <span className="btn__label">{isPlaying ? 'Pause' : 'Play Reel'}</span>
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => onOpenCinema(activeIdx)}>
                <Icon name="expand" size={15} />
                <span className="btn__label">Full Screen</span>
              </button>
            </div>
          </div>
        </article>

        {/* Documentary Chapter List (Poster Thumbnails Only — Zero Preloaded Video Streams) */}
        <aside className="wmotion__playlist" aria-label="Wildlife documentary reels">
          <div className="wmotion__playlist-head">
            <span>All Wildlife Reels</span>
            <span>{pad2(videos.length)} Films</span>
          </div>

          <div className="wmotion__list" role="tablist" aria-label="Select wildlife video">
            {videos.map((vid, idx) => {
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={vid.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`wmotion__item ${isSelected ? 'is-active' : ''}`}
                  onClick={() => setActiveIdx(idx)}
                >
                  <span className="wmotion__thumb">
                    <img src={vid.poster} alt="" width="112" height="64" loading="lazy" decoding="async" />
                    <span className="wmotion__thumb-play" aria-hidden="true">
                      <Icon name="play" size={11} />
                    </span>
                    <span className="wmotion__thumb-dur">{vid.duration}</span>
                  </span>

                  <span className="wmotion__item-copy">
                    <span className="wmotion__item-cat">
                      {pad2(idx + 1)} · {vid.category}
                    </span>
                    <strong className="wmotion__item-title">{vid.title}</strong>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Full-Screen Documentary Video Cinema Modal (starts muted by default; native controls available). */
function VideoCinemaModal({ videos, index, onClose, onNav }) {
  const item = index >= 0 ? videos[index] : null;
  const videoRef = useRef(null);

  useEffect(() => {
    if (index < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') onNav(1);
      if (e.key === 'ArrowLeft') onNav(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, onNav]);

  return (
    <Modal open={index >= 0} onClose={onClose} labelledBy="wvc-title" variant="full" className="lightbox wgal-cinema-modal">
      {item ? (
        <div className="lightbox__inner">
          <div className="lightbox__top">
            <span className="wgal-lb__counter">
              <strong>{pad2(index + 1)}</strong> / {pad2(videos.length)}
              <span className="wgal-lb__cat"> · {item.category}</span>
            </span>
            <CloseButton onClick={onClose} />
          </div>

          <figure className="lightbox__figure">
            <video
              ref={videoRef}
              key={item.id}
              className={`lightbox__video ${item.orientation === 'portrait' ? 'lightbox__video--portrait' : ''}`}
              src={item.src}
              poster={item.poster}
              preload="metadata"
              controls
              autoPlay
              muted
              playsInline
            />
            <figcaption>
              <h3 id="wvc-title">{item.title}</h3>
              <p>{item.description}</p>
            </figcaption>
          </figure>

          <button type="button" className="icon-btn lightbox__nav lightbox__nav--prev" onClick={() => onNav(-1)} aria-label="Previous documentary video">
            <Icon name="chevronLeft" size={22} />
          </button>
          <button type="button" className="icon-btn lightbox__nav lightbox__nav--next" onClick={() => onNav(1)} aria-label="Next documentary video">
            <Icon name="chevronRight" size={22} />
          </button>

          <div className="lightbox__thumbs">
            {videos.map((v, i) => (
              <button
                key={v.id}
                type="button"
                className={i === index ? 'is-active' : ''}
                onClick={() => onNav(i - index)}
                aria-label={`Play ${v.title}`}
              >
                <img src={v.poster} alt="" loading="lazy" width="96" height="54" />
                <span className="lightbox__thumb-play" aria-hidden="true">
                  <Icon name="play" size={11} />
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export default function Gallery() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [photoLb, setPhotoLb] = useState(-1);
  const [videoCinema, setVideoCinema] = useState(-1);

  const stepSlide = useCallback((delta) => {
    setActiveSlide((i) => (i + delta + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length);
  }, []);

  const navPhotoLb = useCallback((delta) => {
    setPhotoLb((i) => (i + delta + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length);
  }, []);

  const navVideoCinema = useCallback((delta) => {
    setVideoCinema((i) => (i + delta + GALLERY_VIDEOS.length) % GALLERY_VIDEOS.length);
  }, []);

  const openPhotoFromCollection = (idx) => {
    setExploreOpen(false);
    setActiveSlide(idx);
    setPhotoLb(idx);
  };

  return (
    <section id="gallery" className="section wgal" aria-labelledby="gallery-title">
      <div className="wgal__ambient" aria-hidden="true" />

      {/* 1. Editorial Section Introduction */}
      <div className="container">
        <header className="wgal__intro">
          <SectionTag>{GALLERY_INTRO.eyebrow}</SectionTag>
          <Heading id="gallery-title" className="wgal__heading">
            {GALLERY_INTRO.headingLead} <em>{GALLERY_INTRO.headingAccent}</em>
          </Heading>
          <p className="wgal__quote" data-reveal="up">
            {GALLERY_INTRO.quote}
          </p>
        </header>
      </div>

      {/* 2. Immersive 90%-Width Cinematic Wildlife Photography Slider */}
      <div className="wgal__bleed" data-reveal="up">
        <PhotoShowcase
          photos={GALLERY_PHOTOS}
          activeIdx={activeSlide}
          onSelect={setActiveSlide}
          onStep={stepSlide}
          onOpenExplore={() => setExploreOpen(true)}
          onOpenLightbox={(idx) => setPhotoLb(idx)}
          modalOpen={exploreOpen || photoLb >= 0 || videoCinema >= 0}
        />
      </div>

      {/* 3. Separate Documentary Video Showcase ("WILD IN MOTION") + Preserved Guest Photo Bar */}
      <div className="container">
        <WildInMotion
          videos={GALLERY_VIDEOS}
          modalVideoIdx={videoCinema}
          onOpenCinema={(idx) => setVideoCinema(idx)}
        />

        <GuestMoments />
      </div>

      {/* 4. Full-Screen Editorial Photography Collection (EXPLORE ALL) */}
      <ExploreAllModal
        open={exploreOpen}
        photos={GALLERY_PHOTOS}
        onClose={() => setExploreOpen(false)}
        onSelectPhoto={openPhotoFromCollection}
      />

      {/* 5. Full-Screen Photo Lightbox */}
      <PhotoLightbox
        photos={GALLERY_PHOTOS}
        index={photoLb}
        onClose={() => setPhotoLb(-1)}
        onNav={navPhotoLb}
      />

      {/* 6. Full-Screen Documentary Video Cinema Modal */}
      <VideoCinemaModal
        videos={GALLERY_VIDEOS}
        index={videoCinema}
        onClose={() => setVideoCinema(-1)}
        onNav={navVideoCinema}
      />
    </section>
  );
}
