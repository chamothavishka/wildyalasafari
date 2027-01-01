import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PACKAGES, PACKAGE_MAP } from '../data/content.js';
import { calculatePrice, startingPrice, JEEPS, MAX_GROUP, MAX_PER_JEEP, PRICING_NOTE } from '../lib/pricing.js';
import { trackPackageView, trackEvent } from '../lib/analytics.js';
import { convertFromLKR, formatNumber, formatLKR, getCurrency } from '../lib/currency.js';
import { saveSelection, bookingUrl, DEFAULT_SELECTION } from '../lib/bookingState.js';
import { gsap, ScrollTrigger } from '../lib/gsap.js';
import { prefersReducedMotion } from '../lib/env.js';
import { SectionTag, Heading, AnimatedNumber } from './ui.jsx';
import Icon from './Icon.jsx';
import CurrencySelector from './CurrencySelector.jsx';
import { PassengerCounter, JeepSelector } from './PricingControls.jsx';
import VehicleViewer from './VehicleViewer.jsx';

const INCLUSION_ICONS = {
  '4x4 Jeep': 'jeep',
  'Water bottles': 'water',
  'Face masks': 'mask',
  Binoculars: 'binoculars',
  Lunch: 'utensils',
};

function PackageTabs({ value, onChange }) {
  const listRef = useRef(null);
  const onKey = (e) => {
    const idx = PACKAGES.findIndex((p) => p.id === value);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = PACKAGES[(idx + (e.key === 'ArrowRight' ? 1 : PACKAGES.length - 1)) % PACKAGES.length];
      onChange(next.id);
      listRef.current.querySelector(`[data-pkg="${next.id}"]`)?.focus();
    }
  };
  return (
    <div className="pkgtabs glass" role="tablist" aria-label="Safari packages" ref={listRef} onKeyDown={onKey} data-reveal="up">
      {PACKAGES.map((p) => (
        <button
          key={p.id}
          type="button"
          role="tab"
          id={`tab-${p.id}`}
          data-pkg={p.id}
          aria-selected={value === p.id}
          aria-controls="package-panel"
          tabIndex={value === p.id ? 0 : -1}
          className={`pkgtab ${value === p.id ? 'is-active' : ''}`}
          onClick={() => onChange(p.id)}
        >
          <span className="pkgtab__icon">
            <Icon name={p.icon} size={22} />
          </span>
          <span className="pkgtab__text">
            <strong>{p.name}</strong>
            <span>{p.time}</span>
            <em>From {formatLKR(startingPrice(p.id))} / jeep</em>
          </span>
          <span className="pkgtab__media" aria-hidden="true" style={{ backgroundImage: `url(${p.media})` }} />
        </button>
      ))}
    </div>
  );
}

/** Full-width cinematic banner for the selected safari: photo, name, headline and time. */
function PackageHero({ pkg }) {
  return (
    <div className="pkghero" key={pkg.id}>
      <img className="pkghero__img" src={pkg.media} alt="" loading="lazy" decoding="async" width="1600" height="900" aria-hidden="true" />
      <div className="pkghero__shade" aria-hidden="true" />
      <div className="pkghero__copy">
        <p className="eyebrow">{pkg.name}</p>
        <h3 className="pkghero__title">{pkg.headline}</h3>
        <p className="time-chip">
          <Icon name="clock" size={18} />
          <span>{pkg.time}</span>
        </p>
      </div>
    </div>
  );
}

function SafariDetails({ pkg }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ref.current.querySelectorAll('.anim-in'),
        { y: 26, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.045, duration: 0.7, ease: 'power3.out' }
      );
      const line = ref.current.querySelector('.timeline__fill');
      if (line) {
        gsap.fromTo(
          line,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: { trigger: ref.current.querySelector('.timeline'), start: 'top 70%', end: 'bottom 60%', scrub: true },
          }
        );
      }
    }, ref);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [pkg.id]);

  return (
    <div className="pkg-details" ref={ref}>
      <p className="pkg-details__desc anim-in">{pkg.description}</p>

      <p className="label anim-in">Itinerary</p>
      <div className="timeline">
        <span className="timeline__track" aria-hidden="true">
          <span className="timeline__fill" />
        </span>
        <ol className="timeline__list">
          {pkg.itinerary.map((s) => (
            <li key={s.time + s.title} className="timeline__item anim-in">
              <span className="timeline__dot" aria-hidden="true" />
              <span className="timeline__time">{s.time}</span>
              <strong className="timeline__title">{s.title}</strong>
              <span className="timeline__text">{s.text}</span>
            </li>
          ))}
        </ol>
      </div>

      <p className="note anim-in">
        <Icon name="info" size={18} />
        <span>{pkg.note}</span>
      </p>

      <p className="label anim-in">Jeep Amenities</p>
      <ul className="inclusions">
        {pkg.inclusions.map((inc) => (
          <li key={inc} className="inclusion anim-in">
            <span className="inclusion__icon">
              <Icon name={INCLUSION_ICONS[inc] || 'check'} size={18} />
            </span>
            {inc}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PricingCalculator({ sel, setSel, price, onBook, viewerRef, booking }) {
  const cur = getCurrency(sel.currency);
  const totalConverted = convertFromLKR(price.totalLKR, sel.currency);
  const remainingSeats = MAX_GROUP - price.seatedGuests;
  const set = (k) => (v) => setSel((s) => ({ ...s, [k]: v }));

  const stepSeated = (k, min) => (d) =>
    setSel((s) => {
      const seated = (s.adults || 1) + (s.children || 0);
      if (d > 0 && seated >= MAX_GROUP) return s;
      return { ...s, [k]: Math.max(min, (s[k] || 0) + d) };
    });

  const stepInfants = (d) =>
    setSel((s) => ({
      ...s,
      infants: Math.min(20, Math.max(0, (s.infants || 0) + d)),
    }));

  return (
    <div className="calc glass" id="calculator">
      <div className="calc__stage">
        <div className="calc__stage-head">
          <div>
            <p className="eyebrow">Your Safari Jeep</p>
            <p className="calc__jeep-name" aria-live="polite" key={sel.jeepId}>
              {JEEPS[sel.jeepId].name}
            </p>
          </div>
          <span className="chip">4x4 · {MAX_PER_JEEP} seats</span>
        </div>
        <VehicleViewer ref={viewerRef} jeepId={sel.jeepId} />
      </div>

      <div className="calc__body">
        <p className="label">Jeep Category</p>
        <JeepSelector safariId={sel.safariId} value={sel.jeepId} onChange={set('jeepId')} />

        <p className="note calc__ticket-note">
          <Icon name="info" size={16} />
          <strong>{PRICING_NOTE}</strong>
        </p>

        <h4 className="calc__title">Build Your Group for Instant Jeep Pricing</h4>
        <PassengerCounter
          id="c-adults"
          label="Adults"
          note={`Counts toward ${MAX_PER_JEEP} seats per jeep`}
          value={sel.adults}
          min={1}
          max={sel.adults + remainingSeats}
          onStep={stepSeated('adults', 1)}
        />
        <PassengerCounter
          id="c-children"
          label="Children"
          sublabel="Age 6–11"
          note={`Counts toward ${MAX_PER_JEEP} seats per jeep`}
          value={sel.children}
          min={0}
          max={sel.children + remainingSeats}
          onStep={stepSeated('children', 0)}
        />
        <PassengerCounter
          id="c-infants"
          label="Children"
          sublabel="Age 1–5"
          note={<span className="free">Free · Not counted for seats</span>}
          value={sel.infants}
          min={0}
          max={20}
          onStep={stepInfants}
        />
        {remainingSeats <= 0 ? (
          <p className="calc__cap">For groups larger than {MAX_GROUP} seated guests, please send an inquiry for a tailored fleet arrangement.</p>
        ) : null}

        <div className="calc__jeeps">
          <span className="calc__jeeps-icon">
            <Icon name="jeep" size={22} />
          </span>
          <div>
            <strong>
              <AnimatedNumber value={price.jeeps} format={(v) => Math.round(v)} duration={0.4} /> {price.jeeps === 1 ? 'Jeep' : 'Jeeps'} Required
            </strong>
            <span>
              {price.seatedGuests} seated {price.seatedGuests === 1 ? 'guest' : 'guests'} · {MAX_PER_JEEP} seats per jeep
              {price.infants > 0 ? ` · ${price.infants} ${price.infants === 1 ? 'child' : 'children'} (1–5) free` : ''}
            </span>
          </div>
        </div>

        <div className="calc__total">
          <div>
            <p className="label">Estimated Jeep Price</p>
            <p className="total" aria-live="polite">
              <span className="total__code">{cur.code}</span>
              <AnimatedNumber value={totalConverted} format={(v) => formatNumber(v, cur.code)} className="total__num" />
            </p>
            {sel.currency !== 'LKR' ? <p className="total__base">≈ {formatLKR(price.totalLKR)}</p> : null}
          </div>
          <CurrencySelector value={sel.currency} onChange={set('currency')} />
        </div>

        <button type="button" className="btn btn--primary btn--glow btn--block btn--xl" onClick={() => onBook('package_calculator')} disabled={booking}>
          <span className="btn__label">Book This Tour</span>
          <Icon name="arrowRight" size={20} className="btn__icon" />
        </button>
      </div>
    </div>
  );
}

export default function SafariPackages({ onBookTransition }) {
  const [sel, setSel] = useState({ ...DEFAULT_SELECTION });
  const [booking, setBooking] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);
  const viewerRef = useRef(null);
  const sectionRef = useRef(null);
  const selectedIdRef = useRef(sel.safariId);
  selectedIdRef.current = sel.safariId;
  const price = calculatePrice(sel);
  const pkg = PACKAGE_MAP[sel.safariId];
  const cur = getCurrency(sel.currency);

  // Mobile sticky price bar: visible while in the section but the calculator total is off-screen.
  useEffect(() => {
    const section = sectionRef.current;
    const totalEl = section.querySelector('.calc__total');
    let inSection = false;
    let totalVisible = false;
    const update = () => setStickyVisible(inSection && !totalVisible);
    const io1 = new IntersectionObserver(
      ([e]) => {
        inSection = e.isIntersecting;
        if (e.isIntersecting) {
          const currentId = selectedIdRef.current;
          trackPackageView(
            { id: currentId, name: PACKAGE_MAP[currentId]?.name || currentId, category: 'Jeep Safari Packages', price: startingPrice(currentId), currency: 'LKR' },
            'safari_packages'
          );
        }
        update();
      },
      { rootMargin: '-30% 0px -30% 0px' }
    );
    const io2 = new IntersectionObserver(([e]) => {
      totalVisible = e.isIntersecting;
      update();
    });
    io1.observe(section);
    io2.observe(totalEl);
    return () => {
      io1.disconnect();
      io2.disconnect();
    };
  }, []);

  const onBook = async (source = 'package_calculator') => {
    if (booking) return;
    trackEvent('booking_button_click', { link_location: source, package_id: sel.safariId });
    setBooking(true);
    const payload = saveSelection(sel);
    const url = bookingUrl(payload);
    try {
      await onBookTransition(
        () => (viewerRef.current ? viewerRef.current.driveForward() : Promise.resolve()),
        sectionRef.current.querySelector('.vstage')
      );
    } finally {
      window.location.href = url;
    }
  };

  const scrollToCalc = () => {
    const el = document.getElementById('calculator');
    gsap.to(window, { scrollTo: { y: el.querySelector('.calc__total'), offsetY: window.innerHeight * 0.35 }, duration: 1, ease: 'power3.inOut' });
  };

  return (
    <section id="packages" className="section packages" ref={sectionRef} aria-labelledby="packages-title">
      <div className="packages__ambient" aria-hidden="true" />
      <div className="container">
        <SectionTag>Safari Packages</SectionTag>
        <Heading id="packages-title">
          Choose Your <em>Safari Experience</em>
        </Heading>
        <p className="lede" data-reveal="up">
          <strong>{PRICING_NOTE}</strong> Both the Toyota Hilux and Toyota Land Cruiser have {MAX_PER_JEEP} seats (for adults and children 6–11) — exceeding {MAX_PER_JEEP} seated guests automatically adds an extra jeep at the same rate. Children aged 1–5 are free and not counted toward seats.
        </p>

        <PackageTabs
          value={sel.safariId}
          onChange={(id) => {
            setSel((s) => ({ ...s, safariId: id }));
            trackPackageView(
              { id, name: PACKAGE_MAP[id]?.name || id, category: 'Jeep Safari Packages', price: startingPrice(id), currency: 'LKR' },
              'safari_packages'
            );
          }}
        />

        <div className="pkg-panel" id="package-panel" role="tabpanel" aria-labelledby={`tab-${sel.safariId}`}>
          <PackageHero pkg={pkg} />
          <div className="pkg-grid">
            <SafariDetails pkg={pkg} />
            <div className="pkg-grid__aside">
              <PricingCalculator sel={sel} setSel={setSel} price={price} onBook={onBook} viewerRef={viewerRef} booking={booking} />
            </div>
          </div>
        </div>
      </div>

      <div className={`mbar glass ${stickyVisible ? 'is-visible' : ''}`} aria-hidden={!stickyVisible}>
        <button type="button" className="mbar__info" onClick={scrollToCalc} tabIndex={stickyVisible ? 0 : -1}>
          <span>
            {pkg.name} · {price.jeeps} {price.jeeps === 1 ? 'jeep' : 'jeeps'}
          </span>
          <strong>
            {cur.code} {formatNumber(convertFromLKR(price.totalLKR, sel.currency), sel.currency)}
          </strong>
        </button>
        <button type="button" className="btn btn--primary" onClick={() => onBook('mobile_sticky_bar')} tabIndex={stickyVisible ? 0 : -1} disabled={booking}>
          <span className="btn__label">Book</span>
          <Icon name="arrowRight" size={16} className="btn__icon" />
        </button>
      </div>
    </section>
  );
}
