import { useCallback, useEffect, useRef, useState } from 'react';
import { GALLERY, GALLERY_FEATURE } from '../data/content.js';
import { gsap, scrollToSection } from '../lib/gsap.js';
import { prefersReducedMotion, isCoarsePointer } from '../lib/env.js';
import { SectionTag, Heading, Modal, CloseButton } from './ui.jsx';
import Icon from './Icon.jsx';
import GuestMoments from './GuestMoments.jsx';

const LIGHTBOX_ITEMS = [GALLERY_FEATURE.video, ...GALLERY];

/** Playback controller for the featured cinema safari film (auto-play in view, seek, sound toggle). */
function useGalleryVideo({ pausedExternal, muted, onToggleMute }) {
  const videoRef = useRef(null);
  const userPausedRef = useRef(false);
  const visibleRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return undefined;

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onTime = () => {
      if (v.duration && Number.isFinite(v.duration)) {
        setProgress((v.currentTime / v.duration) * 100);
      }
    };

    v.addEventListener('play', onPlay);
    v.addEventListener('pause', onPause);
    v.addEventListener('timeupdate', onTime);

    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting && !userPausedRef.current && !pausedExternal && !reduced) {
          v.play().catch(() => {});
        } else {
          v.pause();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(v);

    return () => {
      io.disconnect();
      v.removeEventListener('play', onPlay);
      v.removeEventListener('pause', onPause);
      v.removeEventListener('timeupdate', onTime);
    };
  }, [pausedExternal, reduced]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
  }, [muted]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (pausedExternal) {
      v.pause();
    } else if (visibleRef.current && !userPausedRef.current && !reduced) {
      v.play().catch(() => {});
    }
  }, [pausedExternal, reduced]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      userPausedRef.current = false;
      v.play().catch(() => {});
    } else {
      userPausedRef.current = true;
      v.pause();
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    const willUnmute = muted;
    onToggleMute(willUnmute);
    if (willUnmute && v.paused) {
      userPausedRef.current = false;
      v.muted = false;
      v.play().catch(() => {});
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

  return { videoRef, playing, progress, togglePlay, toggleMute, onSeek };
}

/** Split-screen luxury cinema showcase for the featured Yala National Park entrance film. */
function FeaturedCinema({ item, onOpen, pausedExternal, muted, onToggleMute }) {
  const stageRef = useRef(null);
  const { videoRef, playing, progress, togglePlay, toggleMute, onSeek } = useGalleryVideo({
    pausedExternal,
    muted,
    onToggleMute,
  });

  const onStageMove = (e) => {
    if (prefersReducedMotion() || isCoarsePointer() || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    stageRef.current.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    stageRef.current.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <article className="gcinema glass" data-reveal="up">
      <div
        ref={stageRef}
        className={`gcinema__stage ${playing ? 'is-playing' : 'is-paused'}`}
        onPointerMove={onStageMove}
      >
        <video
          ref={videoRef}
          className="gcinema__video"
          src={item.src}
          muted={muted}
          loop
          playsInline
          preload="metadata"
          onClick={togglePlay}
          onDoubleClick={onOpen}
          aria-label={item.title}
        />
        <span className="gcinema__vignette" aria-hidden="true" />
        <span className="tile__sheen" aria-hidden="true" />

        <div className="gcinema__topbar">
          <span className="chip chip--live">
            <Icon name="play" size={11} /> {item.badge}
          </span>
          <div className="gcinema__controls">
            <button
              type="button"
              className="gcinema__ctrl"
              onClick={togglePlay}
              aria-label={playing ? 'Pause safari film' : 'Play safari film'}
              title={playing ? 'Pause' : 'Play'}
            >
              <Icon name={playing ? 'pause' : 'play'} size={15} />
            </button>
            <button
              type="button"
              className="gcinema__ctrl"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute safari film' : 'Mute safari film'}
              title={muted ? 'Sound on' : 'Mute'}
            >
              <Icon name={muted ? 'volumeOff' : 'volumeOn'} size={15} />
            </button>
            <button
              type="button"
              className="gcinema__ctrl"
              onClick={onOpen}
              aria-label="Watch safari film full screen"
              title="Full screen"
            >
              <Icon name="expand" size={15} />
            </button>
          </div>
        </div>

        <button
          type="button"
          className="gcinema__playcenter"
          onClick={togglePlay}
          aria-label="Play safari film"
          tabIndex={playing ? -1 : 0}
        >
          <Icon name="play" size={26} />
        </button>

        <div
          className="gcinema__progress"
          onClick={onSeek}
          role="slider"
          aria-label="Film progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          tabIndex={-1}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="gcinema__story">
        <div className="gcinema__story-top">
          <p className="eyebrow gcinema__kicker">
            <span className="section-tag__dot" aria-hidden="true" />
            {item.kicker}
          </p>
          <h3 className="gcinema__title">
            {item.titlePrefix}
            <em>{item.accent}</em>
          </h3>
          <p className="gcinema__desc">{item.caption}</p>
        </div>

        <div className="gcinema__story-foot">
          <ul className="gcinema__meta">
            {item.details.map((d) => (
              <li key={d.label}>
                <Icon name={d.icon} size={14} />
                <span>{d.label}</span>
              </li>
            ))}
          </ul>

          <div className="gcinema__actions">
            <button type="button" className="btn btn--primary" onClick={onOpen}>
              <Icon name="play" size={14} />
              <span className="btn__label">Watch Full Screen</span>
            </button>
            <button type="button" className="btn btn--ghost" onClick={toggleMute}>
              <Icon name={muted ? 'volumeOff' : 'volumeOn'} size={15} />
              <span className="btn__label">{muted ? 'Sound On' : 'Mute'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Editorial gallery photograph card (zero numbers, subtle tilt, frosted category pill & hover story reveal). */
function GalleryCard({ item, index, onOpen }) {
  const ref = useRef(null);

  const onMove = (e) => {
    if (prefersReducedMotion() || isCoarsePointer() || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty('--rx', `${(-y * 4.5).toFixed(2)}deg`);
    ref.current.style.setProperty('--ry', `${(x * 5.5).toFixed(2)}deg`);
    ref.current.style.setProperty('--mx', `${(x + 0.5) * 100}%`);
    ref.current.style.setProperty('--my', `${(y + 0.5) * 100}%`);
  };

  const onLeave = () => {
    if (!ref.current) return;
    ref.current.style.setProperty('--rx', '0deg');
    ref.current.style.setProperty('--ry', '0deg');
  };

  const lbIndex = LIGHTBOX_ITEMS.findIndex((l) => l.title === item.title);

  return (
    <button
      type="button"
      ref={ref}
      className={`tile gcard gcard--${item.slot}`}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={() => onOpen(lbIndex)}
      aria-label={`Open ${item.title} in full screen`}
      data-reveal="up"
      data-delay={(index % 3) * 0.06}
    >
      <span className="tile__media" data-parallax>
        <img
          src={item.thumb}
          srcSet={item.thumb !== item.src ? `${item.thumb} 640w, ${item.src} 1280w` : undefined}
          sizes="(max-width: 767px) 100vw, 45vw"
          alt={item.caption}
          loading="lazy"
          decoding="async"
          width="1280"
          height="960"
          style={item.pos ? { objectPosition: item.pos } : undefined}
        />
      </span>
      <span className="gcard__shade" aria-hidden="true" />
      <span className="tile__sheen" aria-hidden="true" />

      {item.tag ? <span className="gcard__pill">{item.tag}</span> : null}

      <span className="gcard__caption">
        <span className="gcard__title">{item.title}</span>
        <span className="gcard__sub">{item.caption}</span>
      </span>

      <span className="tile__expand" aria-hidden="true">
        <Icon name="expand" size={16} />
      </span>
    </button>
  );
}

function Lightbox({ index, onClose, onNav }) {
  const item = index >= 0 ? LIGHTBOX_ITEMS[index] : null;
  const mediaRef = useRef(null);
  const touch = useRef(null);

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
    if (!mediaRef.current || prefersReducedMotion()) return;
    gsap.fromTo(mediaRef.current, { opacity: 0, scale: 1.03 }, { opacity: 1, scale: 1, duration: 0.65, ease: 'power3.out' });
  }, [index]);

  return (
    <Modal open={index >= 0} onClose={onClose} labelledBy="lb-title" variant="full" className="lightbox">
      {item ? (
        <div
          className="lightbox__inner"
          onTouchStart={(e) => {
            if (e.target.closest('video')) return;
            touch.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touch.current == null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 50) onNav(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          <div className="lightbox__top">
            <span className="lightbox__badge">
              <span className="section-tag__dot" aria-hidden="true" />
              {item.tag || item.kicker || 'Wild Yala Gallery'}
            </span>
            <CloseButton onClick={onClose} />
          </div>
          <figure className="lightbox__figure">
            {item.type === 'video' ? (
              <video
                ref={mediaRef}
                key={item.src}
                className="lightbox__video"
                src={item.src}
                controls
                autoPlay
                playsInline
                loop
              />
            ) : (
              <img ref={mediaRef} key={item.src} src={item.src} alt={item.caption} width="1280" height="720" style={{ objectFit: 'contain' }} />
            )}
            <figcaption>
              <h3 id="lb-title">{item.title}</h3>
              <p>{item.caption}</p>
            </figcaption>
          </figure>
          <button type="button" className="icon-btn lightbox__nav lightbox__nav--prev" onClick={() => onNav(-1)} aria-label="Previous item">
            <Icon name="chevronLeft" size={22} />
          </button>
          <button type="button" className="icon-btn lightbox__nav lightbox__nav--next" onClick={() => onNav(1)} aria-label="Next item">
            <Icon name="chevronRight" size={22} />
          </button>
          <div className="lightbox__thumbs">
            {LIGHTBOX_ITEMS.map((l, i) => (
              <button
                key={l.title}
                type="button"
                className={`${i === index ? 'is-active' : ''} ${l.type === 'video' ? 'lightbox__thumb--video' : ''}`}
                onClick={() => onNav(i - index)}
                aria-label={`Show ${l.title}`}
              >
                {l.type === 'video' ? (
                  <>
                    <video src={l.thumb} muted playsInline preload="metadata" aria-hidden="true" />
                    <span className="lightbox__thumb-play" aria-hidden="true">
                      <Icon name="play" size={12} />
                    </span>
                  </>
                ) : (
                  <img src={l.thumb} alt="" loading="lazy" width="96" height="54" />
                )}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export default function Gallery() {
  const [lb, setLb] = useState(-1);
  const [filmSoundOn, setFilmSoundOn] = useState(false);
  const sectionRef = useRef(null);
  const nav = useCallback((d) => setLb((i) => (i + d + LIGHTBOX_ITEMS.length) % LIGHTBOX_ITEMS.length), []);

  // Subtle vertical inner-image parallax
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      sectionRef.current.querySelectorAll('[data-parallax]').forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: -5 },
          { yPercent: 5, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }
        );
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const topRow = GALLERY.slice(0, 3);
  const bottomRow = GALLERY.slice(3, 6);

  return (
    <section id="gallery" className="section gallery" ref={sectionRef} aria-labelledby="gallery-title">
      <div className="gallery__ambient" aria-hidden="true" />
      <div className="container">
        <SectionTag>Gallery</SectionTag>
        <div className="gallery__head">
          <div>
            <Heading id="gallery-title">
              Moments from the <em>Wild</em>
            </Heading>
            <p className="lede" data-reveal="up">
              Real safaris inside Yala National Park — rare leopard sightings, our private Land Cruiser 79, and guests who explored with us.
            </p>
          </div>
          <button type="button" className="btn btn--ghost" onClick={() => setLb(0)} data-reveal="fade">
            <span className="btn__label">View Full Screen</span>
            <Icon name="expand" size={18} className="btn__icon" />
          </button>
        </div>

        {/* Split Luxury Cinema Showcase */}
        <FeaturedCinema
          item={GALLERY_FEATURE.video}
          onOpen={() => setLb(0)}
          pausedExternal={lb >= 0}
          muted={!filmSoundOn}
          onToggleMute={(on) => setFilmSoundOn(on)}
        />

        {/* Editorial Hairline Divider (no numbers) */}
        <div className="gal__divider" data-reveal="up">
          <span className="eyebrow">Curated Field Moments</span>
          <span className="gal__divider-line" aria-hidden="true" />
          <span className="gal__divider-note">Captured inside Yala National Park</span>
        </div>

        {/* Asymmetric Luxury Magazine Mosaic */}
        <div className="gmosaic">
          <div className="gmosaic__row gmosaic__row--lead">
            {topRow.map((item, i) => (
              <GalleryCard key={item.title} item={item} index={i} onOpen={setLb} />
            ))}
          </div>
          <div className="gmosaic__row gmosaic__row--tail">
            {bottomRow.map((item, i) => (
              <GalleryCard key={item.title} item={item} index={i + 3} onOpen={setLb} />
            ))}
          </div>
        </div>

        {/* Sleek Full-Width Editorial Callout Banner */}
        <div className="gal-cta glass" data-reveal="up">
          <div className="gal-cta__glow" aria-hidden="true" />
          <div className="gal-cta__copy">
            <p className="eyebrow">Your Turn in the Wild</p>
            <p className="gal-cta__title">
              Create your own moments in the <em>wild heart</em> of Yala.
            </p>
          </div>
          <a
            className="btn btn--primary btn--glow"
            href="#packages"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('packages');
            }}
          >
            <span className="btn__label">Plan My Safari</span>
            <Icon name="arrowUpRight" size={18} className="btn__icon" />
          </a>
        </div>

        <GuestMoments />
      </div>
      <Lightbox index={lb} onClose={() => setLb(-1)} onNav={nav} />
    </section>
  );
}
