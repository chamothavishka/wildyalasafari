import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { flagLowPower } from './lib/env.js';
import { initAnalytics, trackEnquirySubmit, trackPackageView } from './lib/analytics.js';

flagLowPower();
initAnalytics();
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import { Field, AnimatedNumber } from './components/ui.jsx';
import Icon from './components/Icon.jsx';
import CurrencySelector from './components/CurrencySelector.jsx';
import { JeepSelector, PassengerCounter } from './components/PricingControls.jsx';
import DatePicker, { toISO, formatLong } from './components/booking/DatePicker.jsx';
import BookingSummary from './components/booking/BookingSummary.jsx';
import { playArrival } from './components/BookingTransition.jsx';
import { loadSelection, saveSelection } from './lib/bookingState.js';
import { calculatePrice, startingPrice, JEEPS, MAX_GROUP, MAX_PER_JEEP, PRICING_NOTE } from './lib/pricing.js';
import { convertFromLKR, formatLKR, formatNumber, getCurrency } from './lib/currency.js';
import { PACKAGES, PACKAGE_MAP, whatsappLink, mailtoLink } from './data/content.js';
import { sendInquiry } from './lib/api.js';
import { COUNTRIES } from './data/countries.js';
import { gsap, initReveals } from './lib/gsap.js';
import { pointerParallax } from './lib/parallax.js';
import { removeBootScreen, prefersReducedMotion } from './lib/env.js';

const EMPTY = { name: '', email: '', phone: '', country: '', date: '', arrival: '', pickup: '', requests: '' };

const REQUIRED = {
  name: 'Please enter your full name.',
  email: 'Please enter your email address.',
  phone: 'Please enter your WhatsApp / phone number.',
  country: 'Please enter your country.',
  date: 'Please choose your safari date.',
  pickup: 'Please enter your pickup location.',
};

function validate(form) {
  const errs = {};
  Object.entries(REQUIRED).forEach(([k, msg]) => {
    if (!String(form[k]).trim()) errs[k] = msg;
  });
  if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Please enter a valid email address.';
  if (form.phone.trim() && !/^[+()\d\s-]{7,20}$/.test(form.phone.trim())) errs.phone = 'Please enter a valid phone number.';
  if (form.country.trim() && form.country.trim().length < 2) errs.country = 'Please enter your country.';
  if (form.arrival && form.date && form.arrival > form.date) errs.arrival = 'Your arrival date should be on or before your safari date.';
  return errs;
}

function buildInquiryText(sel, price, form) {
  const pkg = PACKAGE_MAP[sel.safariId];
  const breakdownLines = price.jeepBreakdown.map((b) => `  - ${b.label}: ${formatLKR(b.priceLKR)}`);
  return [
    'Hello Wild Yala Safari, I would like to submit a safari inquiry.',
    '',
    `Safari Type: ${pkg.name} (${pkg.time})`,
    `Jeep Category: ${JEEPS[sel.jeepId].name}`,
    `Adults: ${price.adults} · Children (6–11): ${price.children} · Children (1–5): ${price.infants} (free, not counted for seats)`,
    `Jeeps Required: ${price.jeeps} (${price.seatedGuests} seated guests · max ${MAX_PER_JEEP} seats per jeep)`,
    ...breakdownLines,
    `Estimated Jeep Price: ${formatLKR(price.totalLKR)}`,
    `Note: ${PRICING_NOTE}`,
    form.date ? `Safari Date: ${formatLong(form.date)}` : null,
    form.pickup ? `Pickup Location: ${form.pickup}` : null,
    form.arrival ? `Arrival in Sri Lanka: ${formatLong(form.arrival)}` : null,
    form.name ? `Name: ${form.name}` : null,
    form.email ? `Email: ${form.email}` : null,
    form.country ? `Country: ${form.country}` : null,
    form.phone ? `WhatsApp / Phone: ${form.phone}` : null,
    form.requests ? `Special Requests: ${form.requests}` : null,
  ]
    .filter((l) => l !== null)
    .join('\n');
}

/** Record the inquiry on the backend when reachable (WhatsApp / email always work regardless). */
function recordInquiry(sel, form, via) {
  const email = form.email.trim();
  if (!form.name.trim() || !/^\S+@\S+\.\S+$/.test(email)) return Promise.resolve(false);
  const phone = form.phone.trim();
  return sendInquiry({
    source: 'booking',
    via,
    name: form.name.trim(),
    email,
    phone: /^[+()\d\s-]{7,20}$/.test(phone) ? phone : '',
    country: form.country.trim(),
    message: form.requests.trim(),
    safari: {
      id: sel.safariId,
      jeepId: sel.jeepId,
      adults: sel.adults,
      children: sel.children,
      infants: sel.infants,
      safariDate: form.date || '',
      arrivalDate: form.arrival && (!form.date || form.arrival <= form.date) ? form.arrival : '',
      pickupLocation: form.pickup.trim(),
    },
  })
    .then(() => true)
    .catch(() => false);
}

function BookingApp() {
  const initial = useMemo(() => loadSelection(), []);
  const [sel, setSel] = useState(initial.selection);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [savedToServer, setSavedToServer] = useState(false);

  const formRef = useRef(null);
  const confirmRef = useRef(null);
  const price = calculatePrice(sel);
  const cur = getCurrency(sel.currency);
  const totalConverted = convertFromLKR(price.totalLKR, sel.currency);
  const today = toISO(new Date());
  const inquiryMessage = buildInquiryText(sel, price, form);
  const pkg = PACKAGE_MAP[sel.safariId];

  useEffect(() => {
    removeBootScreen();
    playArrival();
    document.querySelectorAll('.bform, .pay, .summary, .confirm-note').forEach((el) => el.setAttribute('data-reveal', 'scale'));
    document.querySelectorAll('.bform__head, .bform .form-row, .bform > .field').forEach((el) => el.setAttribute('data-reveal', 'up'));
    const clean = initReveals(document);
    let stopParallax = () => {};
    if (!prefersReducedMotion()) {
      gsap.fromTo('.booking-hero > :not(.booking-hero__visual):not(.booking-hero__bg)', { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.09, duration: 1.05, ease: 'expo.out', delay: 0.3 });
      stopParallax = pointerParallax(document.querySelector('.booking-hero'));
    }
    return () => {
      clean();
      stopParallax();
    };
  }, []);

  useEffect(() => {
    saveSelection(sel);
  }, [sel]);

  const setField = (k) => (e) => {
    const v = typeof e === 'string' ? e : e.target.value;
    setForm((f) => {
      const next = { ...f, [k]: v };
      if (touched) setErrors(validate(next));
      return next;
    });
    if (submitted) setSubmitted(false);
  };

  const setSelKey = (k) => (v) => {
    if (k === 'safariId') {
      trackPackageView(
        { id: v, name: PACKAGE_MAP[v]?.name || v, category: 'Booking Inquiry Packages', price: startingPrice(v), currency: 'LKR' },
        'booking_page'
      );
    }
    setSel((s) => ({ ...s, [k]: v }));
    if (submitted) setSubmitted(false);
  };

  const remainingSeats = MAX_GROUP - price.seatedGuests;

  const stepSeated = (k, min) => (d) => {
    setSel((s) => {
      const seated = (s.adults || 1) + (s.children || 0);
      if (d > 0 && seated >= MAX_GROUP) return s;
      return { ...s, [k]: Math.max(min, (s[k] || 0) + d) };
    });
    if (submitted) setSubmitted(false);
  };

  const stepInfants = (d) => {
    setSel((s) => ({ ...s, infants: Math.min(20, Math.max(0, (s.infants || 0) + d)) }));
    if (submitted) setSubmitted(false);
  };

  const checkForm = () => {
    setTouched(true);
    const errs = validate(form);
    setErrors(errs);
    const firstKey = ['name', 'email', 'phone', 'country', 'date', 'arrival', 'pickup'].find((k) => errs[k]);
    if (firstKey) {
      const el = document.getElementById(`bk-${firstKey}`);
      if (el) {
        el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
        setTimeout(() => el.focus({ preventScroll: true }), 450);
      }
      if (!prefersReducedMotion()) gsap.fromTo(formRef.current, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.35)' });
      return false;
    }
    return true;
  };

  const onSubmitInquiry = async (e) => {
    if (e) e.preventDefault();
    if (submitting || !checkForm()) return;
    trackEnquirySubmit({ method: 'form', formLocation: 'booking_page', packageId: sel.safariId });
    setSubmitting(true);
    const ok = await recordInquiry(sel, form, 'form');
    setSavedToServer(ok);
    setSubmitting(false);
    setSubmitted(true);
    setTimeout(() => {
      confirmRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    }, 80);
  };

  const errorCount = Object.keys(errors).length;

  return (
    <>
      <Navbar mode="page" />
      <div className="arrive" aria-hidden="true">
        <div className="arrive__veil" />
        <div className="arrive__streaks" />
      </div>
      <main id="main" className="booking-main">
        <div className="container">
          <header className="booking-hero">
            <div className="booking-hero__bg" aria-hidden="true">
              <div data-depth="5">
                <img
                  src="./media/booking-p2-1600.webp"
                  srcSet="./media/booking-p2-900.webp 900w, ./media/booking-p2-1600.webp 1600w"
                  sizes="(max-width: 900px) 100vw, 70vw"
                  alt=""
                  width="1600"
                  height="982"
                />
              </div>
            </div>
            <div className="booking-hero__visual" aria-hidden="true">
              <div className="bh-frame">
                <span className="bh-sun" data-depth="5" />
                <span className="bh-ring" data-depth="2" />
                <figure className="bh-arch" data-depth="8">
                  <img
                    src="./media/booking-p3-1100.webp"
                    srcSet="./media/booking-p3-640.webp 640w, ./media/booking-p3-1100.webp 1100w"
                    sizes="(max-width: 900px) 52vw, 24vw"
                    alt=""
                    width="1100"
                    height="1375"
                    fetchPriority="high"
                  />
                </figure>
              </div>
            </div>
            <a className="back-link" href="/#packages">
              <Icon name="arrowLeft" size={16} /> Back to Safari Packages
            </a>
            <p className="eyebrow">Wild Yala Safari · Safari Inquiry</p>
            <h1 className="heading">
              Inquire About Your <em>Safari</em>
            </h1>
            <p className="lede">
              Submit your safari inquiry with your preferred package, jeep, date, and guest count. No online payment required — our Yala team will confirm availability personally.
            </p>
            <ol className="steps" aria-label="Inquiry steps">
              <li className="is-done">
                <span>1</span> Safari selected
              </li>
              <li className={submitted ? 'is-done' : 'is-current'}>
                <span>2</span> Inquiry details
              </li>
              <li className={submitted ? 'is-current' : ''}>
                <span>3</span> Team confirmation
              </li>
            </ol>
          </header>

          <div className="booking-grid">
            <div className="booking-col">
              <form ref={formRef} className="bform glass" noValidate onSubmit={onSubmitInquiry} aria-labelledby="bform-title">
                <div className="bform__head">
                  <h2 id="bform-title">Safari &amp; Guest Details</h2>
                  <p>
                    Fields marked <span className="field__req">*</span> are required.
                  </p>
                </div>

                {/* Interactive Safari Selection Controls (Safari Type, Jeep Category & Number of Guests) */}
                <div className="bf-selection">
                  <p className="label">Safari Type</p>
                  <div className="bf-safari-tabs" role="radiogroup" aria-label="Safari type">
                    {PACKAGES.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={sel.safariId === p.id}
                        className={`bf-safari-tab ${sel.safariId === p.id ? 'is-active' : ''}`}
                        onClick={() => setSelKey('safariId')(p.id)}
                      >
                        <strong>{p.name}</strong>
                        <span>{p.time}</span>
                      </button>
                    ))}
                  </div>

                  <p className="label">Jeep Category</p>
                  <JeepSelector safariId={sel.safariId} value={sel.jeepId} onChange={setSelKey('jeepId')} />

                  <div className="bf-guests">
                    <PassengerCounter
                      id="bk-adults"
                      label="Adults"
                      note={`Counts toward ${MAX_PER_JEEP} seats per jeep`}
                      value={sel.adults}
                      min={1}
                      max={sel.adults + remainingSeats}
                      onStep={stepSeated('adults', 1)}
                    />
                    <PassengerCounter
                      id="bk-children"
                      label="Children"
                      sublabel="Age 6–11"
                      note={`Counts toward ${MAX_PER_JEEP} seats per jeep`}
                      value={sel.children}
                      min={0}
                      max={sel.children + remainingSeats}
                      onStep={stepSeated('children', 0)}
                    />
                    <PassengerCounter
                      id="bk-infants"
                      label="Children"
                      sublabel="Age 1–5"
                      note={<span className="free">Free · Not counted for seats</span>}
                      value={sel.infants}
                      min={0}
                      max={20}
                      onStep={stepInfants}
                    />
                  </div>
                </div>

                {touched && errorCount ? (
                  <p className="bform__alert" role="alert">
                    <Icon name="info" size={16} /> Please complete the {errorCount === 1 ? 'highlighted field' : `${errorCount} highlighted fields`} to submit your inquiry.
                  </p>
                ) : null}

                <div className="form-row">
                  <Field id="bk-name" label="Full Name" required icon="user" value={form.name} onChange={setField('name')} error={errors.name} autoComplete="name" />
                  <Field id="bk-email" label="Email Address" required type="email" icon="mail" value={form.email} onChange={setField('email')} error={errors.email} autoComplete="email" />
                </div>
                <div className="form-row">
                  <Field id="bk-phone" label="WhatsApp / Phone Number" required type="tel" icon="whatsapp" value={form.phone} onChange={setField('phone')} error={errors.phone} autoComplete="tel" />
                  <Field id="bk-country" label="Country" required icon="globe" list="bk-country-list" value={form.country} onChange={setField('country')} error={errors.country} autoComplete="country-name" maxLength={60} />
                  <datalist id="bk-country-list">
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <div className="form-row">
                  <DatePicker id="bk-date" label="Safari Date" required value={form.date} onChange={setField('date')} error={errors.date} min={today} />
                  <DatePicker id="bk-arrival" label="Arrival Date to Sri Lanka (optional)" value={form.arrival} onChange={setField('arrival')} error={errors.arrival} min={today} />
                </div>
                <Field id="bk-pickup" label="Pickup Location (hotel or address)" required icon="pin" value={form.pickup} onChange={setField('pickup')} error={errors.pickup} autoComplete="street-address" />
                <Field id="bk-requests" label="Special Requests / Additional Information (optional)" textarea rows={4} value={form.requests} onChange={setField('requests')} />
              </form>

              {/* Inquiry Submission Panel (Replaces Online Payment Completely) */}
              <section className="pay glass" aria-labelledby="inq-panel-title" ref={confirmRef}>
                <div className="pay__head">
                  <span className="pay__lock">
                    <Icon name="send" size={20} />
                  </span>
                  <div>
                    <h2 id="inq-panel-title">Submit Your Safari Inquiry</h2>
                    <p>No online payment required. Review your estimated jeep price and send your inquiry directly to our team.</p>
                  </div>
                  <span className="pay__ssl">
                    <Icon name="check" size={15} /> Inquiry Only
                  </span>
                </div>

                <ul className="pay__methods" aria-label="Jeep pricing highlights">
                  <li>
                    <Icon name="info" size={17} /> {PRICING_NOTE}
                  </li>
                  <li>
                    <Icon name="jeep" size={17} /> {price.jeeps} × {JEEPS[sel.jeepId].name} ({price.seatedGuests} seated{price.infants > 0 ? ` + ${price.infants} free 1–5` : ''})
                  </li>
                </ul>

                <div className="pay__amount">
                  <div>
                    <p className="label">Estimated Jeep Price</p>
                    <p className="total">
                      <span className="total__code">{cur.code}</span>
                      <AnimatedNumber value={totalConverted} format={(v) => formatNumber(v, cur.code)} className="total__num" />
                    </p>
                    <p className="total__base">
                      {cur.code !== 'LKR' ? `≈ ${formatLKR(price.totalLKR)} · ` : ''}
                      {price.jeeps} {price.jeeps === 1 ? 'jeep' : 'jeeps'} × {formatLKR(price.jeepPrice)}
                    </p>
                  </div>
                  <CurrencySelector value={sel.currency} onChange={setSelKey('currency')} />
                </div>

                <dl className="inq-breakdown" aria-label="Estimated jeep calculation">
                  {price.jeepBreakdown.map((row) => (
                    <div key={row.index}>
                      <dt>{row.label}</dt>
                      <dd>{formatLKR(row.priceLKR)}</dd>
                    </div>
                  ))}
                  {price.infants > 0 ? (
                    <div>
                      <dt>{price.infants} × Child (Age 1–5)</dt>
                      <dd>Free (not counted for seats)</dd>
                    </div>
                  ) : null}
                  <div className="inq-breakdown__note">
                    <dt>Park Entrance Tickets</dt>
                    <dd>Not Included</dd>
                  </div>
                </dl>

                {submitted ? (
                  <div className="inq-done" role="status" aria-live="polite">
                    <div className="inq-done__head">
                      <span className="inq-done__badge" aria-hidden="true">
                        <Icon name="check" size={18} />
                      </span>
                      <div>
                        <h3>{savedToServer ? 'Safari Inquiry Submitted' : 'Your Safari Inquiry Is Ready'}</h3>
                        <p>
                          {savedToServer
                            ? 'Thank you! We received your inquiry and will reply via WhatsApp or email shortly. You can also send it instantly below.'
                            : 'Your inquiry details are ready below — tap WhatsApp or Email to send them straight to our Yala team for fast confirmation.'}
                        </p>
                      </div>
                    </div>
                    <pre className="enq__preview">{inquiryMessage}</pre>
                    <div className="enq__actions">
                      <a
                        className="btn btn--primary"
                        href={whatsappLink(inquiryMessage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordInquiry(sel, form, 'whatsapp')}
                      >
                        <Icon name="whatsapp" size={18} />
                        <span className="btn__label">Send via WhatsApp</span>
                      </a>
                      <a
                        className="btn btn--ghost"
                        href={mailtoLink(`Safari Inquiry — ${pkg.name} (${JEEPS[sel.jeepId].name})`, inquiryMessage)}
                        onClick={() => recordInquiry(sel, form, 'email')}
                      >
                        <Icon name="mail" size={18} />
                        <span className="btn__label">Send via Email</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="pay__actions">
                    <div className="pay__primary">
                      <button type="button" className="btn btn--primary btn--glow btn--xl btn--block" onClick={onSubmitInquiry} disabled={submitting}>
                        <Icon name="send" size={18} />
                        <span className="btn__label">{submitting ? 'Submitting Inquiry…' : 'Submit Safari Inquiry'}</span>
                      </button>
                      <p className="pay__secure">
                        <Icon name="shield" size={14} /> Inquiry only · No online payment or card required
                      </p>
                    </div>
                    <div className="pay__secondary">
                      <a
                        className="btn btn--ghost btn--xl btn--block"
                        href={whatsappLink(inquiryMessage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordInquiry(sel, form, 'whatsapp')}
                      >
                        <Icon name="whatsapp" size={18} />
                        <span className="btn__label">Inquire via WhatsApp</span>
                      </a>
                      <p className="pay__help">
                        Or{' '}
                        <a
                          className="inq-inline-mail"
                          href={mailtoLink(`Safari Inquiry — ${pkg.name} (${JEEPS[sel.jeepId].name})`, inquiryMessage)}
                          onClick={() => recordInquiry(sel, form, 'email')}
                        >
                          send your inquiry via Email
                        </a>
                        .
                      </p>
                    </div>
                  </div>
                )}
              </section>

              <p className="confirm-note">
                <Icon name="info" size={18} />
                <span>
                  <strong>Inquiry-Based Booking:</strong> {PRICING_NOTE} No online payment is collected on this website — our team will contact you via WhatsApp or email to confirm availability and final safari arrangements.
                </span>
              </p>
            </div>

            <div className="booking-aside">
              <BookingSummary sel={sel} price={price} fromUser={initial.fromUser} date={form.date ? formatLong(form.date) : ''} />
            </div>
          </div>
        </div>
      </main>
      <Footer mode="page" />
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BookingApp />
  </StrictMode>
);
