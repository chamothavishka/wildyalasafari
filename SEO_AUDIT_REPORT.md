# Wild Yala Safari — SEO, Content & Conversion Audit Report

Date: 2026-12-30
Canonical domain: `https://www.wildyalasafari.com/`
Baseline commit: `dd4587b` (all work below is local/uncommitted — nothing pushed or deployed by this batch)

---

## 1. Initial Audit Findings
- Brand, visual design, React SPA experience, 360° vehicle viewers, Signature Collection, gallery, animations, inquiry/booking flow and backend worked well, but organic search visibility was limited by a thin indexable surface (only `/` and `/booking`).
- `index.html` title/description targeted "Wild Yala Safari" rather than high-intent non-brand queries ("Yala Safari Sri Lanka", "Yala Safari Packages", "Private Safari in Yala").
- Internal links used `.html` URLs (`./booking.html`, `./login.html`) and `Navbar` built cross-page links via `./index.html#...`.
- No blog / informational content existed to capture mid-funnel searches (best time for leopards, morning vs evening safari, Yala blocks, private jeep choice, international visitor planning, wildlife photography).
- Analytics helper was unconfigured/incomplete for full-funnel attribution (`view_item`, WhatsApp/email click attribution, booking CTA clicks, validated lead submissions, CSP coordination).
- Media payloads relied heavily on large JPG originals; some gallery/video metadata and image dimensions were missing, and small muted text contrast could be improved.
- Three pre-existing server test files (`booking.test.js`, `payment.test.js`, `security.test.js`) still asserted an older tariff (`52,500` LKR / `175.00` USD, extra guest fees, max 30 guests) and zero production config warnings, while `HEAD` already enforced per-jeep pricing (`17,000`/`25,000`/`37,000`/`55,000`), `MAX_GROUP = 60` and Google Reviews credential warnings.
- Domain redirect loop on `www` was fixed in production during this work (Render custom domain `www.wildyalasafari.com` re-added with active SSL; `CANONICAL_HOST=www.wildyalasafari.com` and `SITE_URL=https://www.wildyalasafari.com` configured via Render API — env var changes apply on next deploy).

---

## 2. Changes Implemented (no redesign, no rebuild of brand)

### On-page SEO, Schema & Clean URLs
- `index.html`: updated `<title>` to `Yala Safari Sri Lanka | Private Jeep Safari – Wild Yala Safari`, refined meta description, matched WebP hero `preload` (`imagesrcset`/`imagesizes`) to `Hero.jsx`, expanded `areaServed` (Palatupana, Kirinda, Kataragama, Katagamuwa alongside existing Yala, Tissamaharama, Lunugamvehera, Kumana, Bundala), added `<noscript>` links to `/blog` and WhatsApp.
- Preserved JSON-LD on home: `Organization`, `LocalBusiness`/`TravelAgency` (real NAP, geo `6.333527, 81.241203`), `WebSite`, `BreadcrumbList`, `TouristTrip`. **No `aggregateRating` or `Review` schema added anywhere** (live Google reviews only). `STATS` owner counters unchanged.
- Clean URLs across components (`/` , `/booking`, `/login`), `bookingUrl` → `/booking?s=...`. Express 301 redirects (single hop in production including http+apex):
  - `/index.html` → `/`
  - `/booking.html`, `/booking/` → `/booking`
  - `/blog.html`, `/blog/` → `/blog`
  - `/blog/<slug>.html`, `/blog/<slug>/` → `/blog/<slug>`
- `/blog` serves `dist/blog.html` directly with HTTP 200 (`Cache-Control: no-cache`), avoiding serve-static 301 to `/blog/`.
- Nonexistent non-extension GET routes return real HTTP **404** with `X-Robots-Tag: noindex, nofollow` (eliminates soft-404s).
- `/api`, `/login`, `/reset-password` remain `noindex, nofollow` (`X-Robots-Tag`).

### Blog Content System (pre-rendered static HTML — readable without JS)
- 8 original, fact-checked long-form articles (~1,078–1,384 words each) + listing page `/blog`:
  1. `/blog/ultimate-guide-yala-national-park-safari`
  2. `/blog/best-time-to-see-leopards-in-yala`
  3. `/blog/animals-you-can-see-in-yala-national-park`
  4. `/blog/yala-safari-guide-for-international-tourists`
  5. `/blog/morning-vs-evening-safari-yala`
  6. `/blog/yala-wildlife-photography-guide`
  7. `/blog/how-to-choose-a-private-safari-jeep`
  8. `/blog/yala-national-park-block-guide`
- Single data source `src/data/blogPosts.js`; `scripts/generate-blog.mjs` imports real `PACKAGES`, `SIGNATURE_COLLECTION`, `CONTACT`, `SAFARI_PRICING`, `JEEPS`, `MAX_PER_JEEP`, `PRICING_NOTE` so prices, timings, signature IDs (`leopard-quest`, `wings-of-yala`, `wild-luxury`, `giants-of-yala`, `into-the-wild`, `river-encounters`) and NAP never drift.
- Every page has unique `<title>` (56–62 chars), meta description (146–155 chars), canonical, Open Graph + Twitter cards, one `<h1>`, `Article` + `BreadcrumbList` JSON-LD on posts, `CollectionPage` + `BreadcrumbList` + `ItemList` on `/blog`, related articles, package links, and WhatsApp/contact CTAs.
- International visitor clarity: exact per-jeep rates, max 6 seated guests (children 1–5 free & not counted; 6–11 counted), entrance tickets excluded, water/masks/binoculars + full-day lunch, accurate drive times from Ella/Colombo, honest explanation of nearby parks (Udawalawe separate inland park; Minneriya in Cultural Triangle, not near Yala; Bundala Ramsar wetland; Lunugamvehera corridor), pickup/cancellation advice to confirm in writing on WhatsApp.
- Lightweight delivery: blog pages load only tiny module scripts (`modulepreload-polyfill`, `analytics`, `blogPage` + ~15.7 kB CSS) — **no React, GSAP or Three chunks**. Root-relative `/assets` and `/media` URLs guaranteed by `blogPagesPlugin` regardless of `outDir`.
- Navbar includes `Yala Safari Blog` (`/blog`); dropdown has `max-height: calc(100dvh - 96px); overflow-y: auto`. Fixed a pre-existing `HEAD` bug where desktop mouse click immediately re-closed a hover-opened menu (using `menuOpenRef`).

### Sitemap & Robots
- `public/sitemap.xml`: 11 `<url>` entries (`/`, `/booking`, `/blog` priority `0.8`, 8 posts priority `0.7`), 19 `<image:image>` entries (all verified on disk), zero `.html` URLs.
- `public/robots.txt`: unchanged — allows `/blog`, disallows `/api/`, points to `https://www.wildyalasafari.com/sitemap.xml`.

### Media Performance (originals 100% preserved)
- Created `.webp` companions for 237 vehicle 360° frames and 64 single images alongside originals; created `-960.webp` responsive companions for hero/signature/vehicle images; `icon-512.png` (512×512) for web manifest.
- Hero, Signature, Wildlife, vehicle 360° canvas and blog images use WebP `srcSet`/`src` with JPG fallback, explicit `width`/`height`, lazy loading off-screen, and video `preload="metadata"`.
- Fixed 4 `galleryMedia.js` dimension entries. Original `.jpg`/`.png` files were never deleted or overwritten. `sharp` was run only from a temp directory outside the project (no project dependency added).

### GA4 Conversion Analytics (`VITE_GA_MEASUREMENT_ID`)
- `src/lib/analytics.js`: dormant until a valid `G-...` ID is provided; respects Do Not Track; `anonymize_ip: true`; strips query strings and PII keys/values; delegated click listener tracks `whatsapp_click`, `email_click` and `booking_button_click` with coarse `link_location` only.
- `view_item` on safari package and Signature experience views (`trackPackageView`, deduplicated); `generate_lead` once on validated inquiry submission (`Contact.jsx` and `booking.jsx`).
- Single env var `VITE_GA_MEASUREMENT_ID` enables both client GA4 and Express Helmet CSP allowances via `server/config.js`.

### Untouched / Protected Areas
- **Zero changes** to `server/routes`, `server/lib`, `server/models`, `server/services`, `src/lib/pricing.js` (verified via `git diff HEAD` — empty). PayHere payment logic, database schemas, booking server logic and credentials are untouched.
- Updated **test assertions only** in `server/test/booking.test.js`, `payment.test.js`, `security.test.js` to match the pre-existing `HEAD` tariff (`LKR 17,000` / USD `56.67`, LKR `55,000` full-day, `2 × 25,000` for 7 guests, `MAX_GROUP = 60` rejecting 61 / `more than 60`) and Google Reviews warning config.

---

## 3. Verification Results
- `npm run build` (Vite MPA) and `npm run build:esbuild` both succeed.
- `npm test`: **77/77 tests pass** (including new `server/test/blog.test.js`).
- Real Chromium (Playwright) across **375px, 768px, 1440px** on `/`, `/booking`, `/blog` and all 8 posts (33 combinations):
  - All HTTP 200, `scrollWidth <= innerWidth` (zero horizontal page overflow; tables scroll internally inside `.b-table-wrap`), one `<h1>` per page, zero broken images after lazy-load scroll. Blog pages had zero console errors (`/` and `/booking` only logged expected 401 from unauthenticated `/api/auth/me`).
- Interactive checks: desktop menu mouse-click + Blog link → `/blog`; mobile touch menu → Blog link → `/blog`; "Book This Tour" → `/booking?s=morning.hilux.2.0.0.LKR`; 360° viewer loaded all **237 WebP frames (120 Hilux + 117 Cruiser) with 0 non-200 responses**; Signature tabs switch WebP images; `.html` and trailing-slash URLs follow redirects to clean 200 URLs; unknown URL returns 404 + `noindex, nofollow`.
- GA4: unit-tested PII/query stripping, dedupe and DNT; Vite production build with `VITE_GA_MEASUREMENT_ID` verified to embed the ID; real browser `dataLayer` received `config` (clean `page_location`), `view_item`, `whatsapp_click`, `email_click` without PII. GSC meta tag injection verified on root `index.html` only.
- Live production (`https://www.wildyalasafari.com/`) returns **200** in a real browser and serves the current (pre-deploy) site. Non-browser `curl` requests currently receive Cloudflare's `429` JS challenge (`Cf-Mitigated: challenge`), which is bot protection, not an application outage.

---

## 4. Deployment & Owner Next Steps
1. Set Render environment variables **before** deploying (both are build-time `VITE_*` values):
   - `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX`
   - `VITE_GOOGLE_SITE_VERIFICATION=your_real_code` (only if using HTML tag verification)
2. Commit all modified files **plus untracked files** (`blog.html`, `blog/`, `scripts/generate-blog.mjs`, `src/data/blogPosts.js`, `src/blogPage.js`, `src/styles/blog.css`, `server/test/blog.test.js`, `public/brand/icon-512.png`, and all new `.webp` files in `public/media/`). Push and trigger Render deploy (if autoDeploy doesn't trigger, POST a deploy on Render API).
3. Verify GSC ownership, submit `https://www.wildyalasafari.com/sitemap.xml`, and request indexing (start with `/`, `/booking`, `/blog` + top posts; respect daily request limits).
4. Check GA4 Realtime/DebugView after deploy; mark `generate_lead` and `whatsapp_click` as **Key events** (conversions) in GA4.
5. Provide real `GOOGLE_PLACES_API_KEY` + `GOOGLE_PLACE_ID` (server-restricted) if live Google reviews should be enabled; `GOOGLE_PLACE_ID` should match the official Wild Yala Safari listing.
