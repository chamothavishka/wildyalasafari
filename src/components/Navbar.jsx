import { useCallback, useEffect, useRef, useState } from 'react';
import { BRAND, NAV_LINKS } from '../data/content.js';
import { scrollToSection } from '../lib/gsap.js';
import { trackEvent } from '../lib/analytics.js';
import Icon from './Icon.jsx';
import { fetchMe, signOut } from '../lib/api.js';

/** Who is signed in: undefined while checking, null when nobody is. */
function useAccount() {
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    let alive = true;
    fetchMe().then((u) => alive && setUser(u));
    return () => {
      alive = false;
    };
  }, []);
  const logout = async () => {
    try {
      await signOut();
    } catch {
      /* cookie cleared server-side */
    }
    setUser(null);
  };
  return { user, logout };
}

const firstName = (u) => (u.name || u.email).trim().split(/[\s@]+/)[0];
const initial = (u) => (u.name || u.email).trim().charAt(0).toUpperCase();

/**
 * Slim floating pill navigation with centred overlapping Wild Yala Safari logo,
 * left "Menu" trigger with hover/click dropdown directly beneath it, and right "Inquiry" button.
 */
export default function Navbar({ mode = 'home', onBook }) {
  const [active, setActive] = useState('home');
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuOpenRef = useRef(false);
  const { user, logout } = useAccount();

  const menuWrapRef = useRef(null);
  const closeTimerRef = useRef(null);
  const hoverOpenedAtRef = useRef(0);

  const cancelScheduledClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeMenu = useCallback(() => {
    cancelScheduledClose();
    menuOpenRef.current = false;
    setMenuOpen(false);
  }, [cancelScheduledClose]);

  // Compact shadow elevation once scrolled past the hero
  useEffect(() => {
    const onScroll = () => {
      setScrolled((was) => (was ? window.scrollY > 24 : window.scrollY > 64));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Active section tracking on home page
  useEffect(() => {
    if (mode !== 'home') return undefined;
    const sections = NAV_LINKS.filter((l) => !l.href).map((l) => document.getElementById(l.id)).filter(Boolean);
    const onScroll = () => {
      const mid = window.innerHeight * 0.38;
      let current = 'home';
      sections.forEach((s) => {
        if (s.getBoundingClientRect().top <= mid) current = s.id;
      });
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [mode]);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (e) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target)) {
        closeMenu();
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeMenu();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, closeMenu]);

  // Clean up any pending hover close timer on unmount
  useEffect(() => () => cancelScheduledClose(), [cancelScheduledClose]);

  // Hover open / gentle delayed close for desktop mouse cursors
  const onMenuPointerEnter = (e) => {
    if (e.pointerType !== 'mouse') return;
    cancelScheduledClose();
    if (!menuOpenRef.current) {
      hoverOpenedAtRef.current = performance.now();
      menuOpenRef.current = true;
      setMenuOpen(true);
    }
  };

  const onMenuPointerLeave = (e) => {
    if (e.pointerType !== 'mouse') return;
    cancelScheduledClose();
    closeTimerRef.current = setTimeout(() => {
      menuOpenRef.current = false;
      setMenuOpen(false);
    }, 180);
  };

  // Click/tap toggle (ignores an immediate click right after mouse-hover already opened it)
  const onMenuClick = () => {
    cancelScheduledClose();
    if (menuOpenRef.current && performance.now() - hoverOpenedAtRef.current < 360) {
      return;
    }
    menuOpenRef.current = !menuOpenRef.current;
    setMenuOpen(menuOpenRef.current);
  };

  const href = (id) => (mode === 'home' ? `#${id === 'home' ? '' : id}` : `/${id === 'home' ? '' : `#${id}`}`);
  const itemHref = (l) => l.href || href(l.id);

  const go = (e, target) => {
    const id = typeof target === 'string' ? target : target.id;
    const pageHref = typeof target === 'object' ? target.href : null;
    if (pageHref || mode !== 'home') {
      closeMenu();
      return;
    }
    e.preventDefault();
    closeMenu();
    scrollToSection(id);
  };

  const inquire = (e) => {
    if (mode !== 'home') {
      closeMenu();
      return;
    }
    e.preventDefault();
    closeMenu();
    scrollToSection('contact');
  };

  const book = (e) => {
    trackEvent('booking_button_click', { link_location: 'nav_menu' });
    closeMenu();
    if (onBook) {
      e.preventDefault();
      onBook();
    } else if (mode === 'home') {
      e.preventDefault();
      scrollToSection('packages');
    }
  };

  return (
    <>
      <a className="skip-link" href={mode === 'home' ? '#about' : '#main'}>
        Skip to content
      </a>

      <header className={`nav ${scrolled ? 'nav--scrolled' : ''} ${mode !== 'home' ? 'nav--page' : ''} ${menuOpen ? 'nav--open' : ''}`}>
        <div className="nav__bar">
          <div
            ref={menuWrapRef}
            className={`nav__menu-wrap ${menuOpen ? 'is-open' : ''}`}
            onPointerEnter={onMenuPointerEnter}
            onPointerLeave={onMenuPointerLeave}
          >
            <button
              type="button"
              className={`nav__btn nav__btn--menu ${menuOpen ? 'is-open' : ''}`}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={onMenuClick}
            >
              <span className="nav__bars" aria-hidden="true">
                <span />
                <span />
              </span>
              <span className="nav__btn-label">Menu</span>
              <Icon name="chevronDown" size={13} className="nav__menu-chev" />
            </button>

            <div
              id="site-menu"
              className={`nav__dropdown ${menuOpen ? 'is-open' : ''}`}
              role="menu"
              aria-label="Site navigation"
              aria-hidden={!menuOpen}
            >
              <div className="nav__drop-head" aria-hidden="true">
                <span className="nav__drop-dot" />
                <span>{BRAND.name}</span>
              </div>

              <nav aria-label="Primary">
                <ol className="nav__drop-list">
                  {NAV_LINKS.map((l, idx) => {
                    const isActive = !l.href && active === l.id && mode === 'home';
                    return (
                      <li key={l.id} className="nav__drop-item" style={{ '--i': idx }}>
                        <a
                          role="menuitem"
                          href={itemHref(l)}
                          tabIndex={menuOpen ? 0 : -1}
                          onClick={(e) => go(e, l)}
                          className={isActive ? 'is-active' : ''}
                          aria-current={isActive ? 'page' : undefined}
                        >
                          <span className="nav__drop-num">{String(idx + 1).padStart(2, '0')}</span>
                          <span className="nav__drop-label">{l.label}</span>
                          <Icon name="arrowRight" size={14} className="nav__drop-arrow" />
                        </a>
                      </li>
                    );
                  })}

                  <li className="nav__drop-sep" role="separator" aria-hidden="true" />

                  <li className="nav__drop-item" style={{ '--i': NAV_LINKS.length }}>
                    {user ? (
                      <div className="nav__drop-acct">
                        <span className="acct__avatar nav__drop-avatar" aria-hidden="true">
                          {initial(user)}
                        </span>
                        <span className="nav__drop-who">
                          <strong>{user.name || firstName(user)}</strong>
                          <small>{user.email}</small>
                        </span>
                        <button
                          type="button"
                          className="nav__drop-logout"
                          tabIndex={menuOpen ? 0 : -1}
                          onClick={() => {
                            logout();
                            closeMenu();
                          }}
                        >
                          Logout
                        </button>
                      </div>
                    ) : (
                      <a role="menuitem" href="/login" tabIndex={menuOpen ? 0 : -1} onClick={closeMenu}>
                        <span className="nav__drop-num">{String(NAV_LINKS.length + 1).padStart(2, '0')}</span>
                        <span className="nav__drop-label">Login</span>
                        <Icon name="login" size={14} className="nav__drop-arrow" />
                      </a>
                    )}
                  </li>
                </ol>
              </nav>

              <div className="nav__drop-foot">
                <a className="nav__drop-cta" href={href('packages')} tabIndex={menuOpen ? 0 : -1} onClick={book}>
                  <span>Book a Safari</span>
                  <Icon name="arrowRight" size={14} className="nav__drop-cta-ico" />
                </a>
              </div>
            </div>
          </div>

          <a className="nav__logo" href={href('home')} onClick={(e) => go(e, 'home')} aria-label="Wild Yala Safari — home">
            <span className="nav__logo-disc" aria-hidden="true" />
            <img src="./media/hero/logo.png" alt="Wild Yala Safari" width="600" height="600" decoding="async" />
          </a>

          <a className="nav__btn nav__btn--inquiry" href={href('contact')} onClick={inquire}>
            <span className="nav__btn-label">Inquiry</span>
            <Icon name="arrowUpRight" size={14} className="nav__btn-ico" />
          </a>
        </div>
      </header>
    </>
  );
}
