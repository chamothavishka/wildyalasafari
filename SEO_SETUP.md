# Wild Yala Safari — Google Search Console, GA4 & Domain SEO Setup Guide

All technical SEO code, canonical tags, `robots.txt`, `sitemap.xml`, Open Graph tags, and JSON-LD structured data are ready for **`https://www.wildyalasafari.com/`**.

No tracking IDs or verification codes have been fabricated. Complete the manual account steps below using your real Google accounts.

---

## 1. Google Search Console Verification & Sitemap Submission

1. Open [Google Search Console](https://search.google.com/search-console) and add a **Domain** property for `wildyalasafari.com` (recommended via DNS TXT record) or a **URL prefix** property for `https://www.wildyalasafari.com/`.
2. If using **HTML tag** verification, copy ONLY the `content` value from Google's meta tag (`<meta name="google-site-verification" content="YOUR_CODE_HERE" />`).
3. Add it to your hosting environment variables (e.g., Render Dashboard → Environment) and `.env`:
   ```env
   VITE_GOOGLE_SITE_VERIFICATION=YOUR_CODE_HERE
   ```
4. Rebuild / redeploy (`npm run build`). Vite automatically injects `<meta name="google-site-verification" ...>` into the root `index.html` only (which is sufficient for URL-prefix verification of the entire `https://www.wildyalasafari.com/` property, and keeps blog/booking `<head>` clean).
5. Click **Verify** in Google Search Console, then open **Sitemaps** and submit:
   ```text
   https://www.wildyalasafari.com/sitemap.xml
   ```
   The sitemap lists **11 clean URLs** (`/`, `/booking`, `/blog` and all 8 blog articles) with 19 verified image entries and **zero `.html` URLs**.
6. Use **URL Inspection** → **Test Live URL** → **Request Indexing** for:
   - `https://www.wildyalasafari.com/`
   - `https://www.wildyalasafari.com/booking`
   - `https://www.wildyalasafari.com/blog`
   - `https://www.wildyalasafari.com/blog/ultimate-guide-yala-national-park-safari`
   - `https://www.wildyalasafari.com/blog/best-time-to-see-leopards-in-yala`
   - `https://www.wildyalasafari.com/blog/animals-you-can-see-in-yala-national-park`
   - `https://www.wildyalasafari.com/blog/yala-safari-guide-for-international-tourists`
   - `https://www.wildyalasafari.com/blog/morning-vs-evening-safari-yala`
   - `https://www.wildyalasafari.com/blog/yala-wildlife-photography-guide`
   - `https://www.wildyalasafari.com/blog/how-to-choose-a-private-safari-jeep`
   - `https://www.wildyalasafari.com/blog/yala-national-park-block-guide`
   > Note: Google Search Console typically limits "Request Indexing" to ~10–12 URLs per day. Prioritise `/`, `/booking` and `/blog` first, then the 8 articles over the next few days.

---

## 2. Google Analytics 4 (GA4) Setup

1. Create a Web Data Stream for `https://www.wildyalasafari.com` in [Google Analytics](https://analytics.google.com/) and copy your Measurement ID (`G-XXXXXXXXXX`).
2. Set **one** environment variable in your hosting dashboard (Render → Environment) / `.env`:
   ```env
   VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
   ```
   - Activates the frontend GA4 loader (`src/lib/analytics.js`) on the home page, booking page and all blog pages.
   - Automatically allows `https://www.googletagmanager.com` and `https://www.google-analytics.com` in the Express Helmet Content Security Policy (`server/app.js`, via `server/config.js`).
   - Legacy aliases `VITE_GA4_MEASUREMENT_ID` (client) and `GA_MEASUREMENT_ID` (CSP only) are still supported, but `VITE_GA_MEASUREMENT_ID` alone is recommended because it enables both.
3. Rebuild and redeploy (GA4 Measurement ID is embedded at Vite **build time**, so a restart without rebuild is not enough). Until `VITE_GA_MEASUREMENT_ID` is set, zero analytics scripts are loaded and zero analytics listeners are attached.

### Tracked GA4 events (PII-safe)
| Event | Trigger |
| --- | --- |
| `page_view` (via GA4 `config`) | Initial page view on `/`, `/booking` and every blog URL (`anonymize_ip: true`, `page_location` stripped of query strings) |
| `view_item` | Viewing/selecting a safari package or Signature Collection experience (deduplicated per page + package ID) |
| `whatsapp_click` | Clicking any `wa.me` / WhatsApp link (sends only coarse `link_location`, never phone number or `?text=` message) |
| `email_click` | Clicking any `mailto:` link (never sends subject or body) |
| `booking_button_click` | Package "Book This Tour", nav booking CTA, mobile sticky bar, or `/booking` links |
| `generate_lead` | Valid enquiry submission on the home contact section or `/booking` inquiry form |

Privacy safeguards:
- Never sends names, emails, phone numbers, messages, form inputs, or URL query strings.
- Respects browser Do Not Track (`navigator.doNotTrack === '1'`).
- After deploying, open GA4 → **Admin → DebugView** (or **Realtime**) and verify `page_view`, `view_item`, `whatsapp_click` and `booking_button_click` appear when testing the site in a normal browser window.

---

## 3. Google Business Profile & Live Google Reviews

1. Verify and keep your **Google Business Profile** updated with the exact same Name, Address, Phone, and Website (**NAP consistency**):
   - **Name:** Wild Yala Safari
   - **Address:** Ellagala, Tissamaharama 82619, Sri Lanka
   - **Phone:** +40 774 131 751
   - **Website:** `https://www.wildyalasafari.com/`
2. To display live Google reviews automatically in the Reviews carousel, set in your hosting environment:
   ```env
   GOOGLE_PLACES_API_KEY=your_server_restricted_api_key
   GOOGLE_PLACE_ID=your_official_place_id
   ```

---

## 4. Hosting & DNS Canonical Domain Checklist

- Ensure both `wildyalasafari.com` (A / ALIAS record) and `www.wildyalasafari.com` (CNAME) point to your hosting service with SSL/HTTPS certificates issued for **both** hostnames.
- Set in your hosting environment variables:
  ```env
  SITE_URL=https://www.wildyalasafari.com
  CANONICAL_HOST=www.wildyalasafari.com
  ```
- In production, the Express server (`server/app.js`) automatically returns **301 Moved Permanently** (in a single hop, preserving query strings) from:
  - `http://wildyalasafari.com/*` → `https://www.wildyalasafari.com/*`
  - `https://wildyalasafari.com/*` → `https://www.wildyalasafari.com/*`
  - `http://www.wildyalasafari.com/*` → `https://www.wildyalasafari.com/*`
  - `/index.html` → `/`
  - `/booking.html` (and `/booking/`) → `/booking`
  - `/blog.html` (and `/blog/`) → `/blog`
  - `/blog/<slug>.html` (and `/blog/<slug>/`) → `/blog/<slug>`

### URL behaviour notes
- `/blog` returns **HTTP 200 directly** (`Cache-Control: no-cache`) without redirecting to `/blog/` (explicit route before `express.static`).
- `/blog/<slug>` is served from pre-rendered static HTML (`extensions: ['html']`) with full article content readable without JavaScript and tiny scripts only (no React/GSAP/Three bundles).
- Unknown non-API page URLs (e.g. `/blog/nonexistent`) return a real **HTTP 404** with `X-Robots-Tag: noindex, nofollow` (no soft-404 200 responses).
