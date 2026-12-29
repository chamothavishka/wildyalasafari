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
4. Rebuild / redeploy (`npm run build`). Vite automatically injects `<meta name="google-site-verification" ...>` into `index.html`.
5. Click **Verify** in Google Search Console, then open **Sitemaps** and submit:
   ```text
   https://www.wildyalasafari.com/sitemap.xml
   ```
6. Use **URL Inspection** to test and request indexing for:
   - `https://www.wildyalasafari.com/`
   - `https://www.wildyalasafari.com/booking`

---

## 2. Google Analytics 4 (GA4) Setup

1. Create a Web Data Stream for `https://www.wildyalasafari.com` in [Google Analytics](https://analytics.google.com/) and copy your Measurement ID (`G-XXXXXXXXXX`).
2. Set **both** environment variables in your hosting dashboard / `.env`:
   ```env
   VITE_GA4_MEASUREMENT_ID=G-XXXXXXXXXX
   GA_MEASUREMENT_ID=G-XXXXXXXXXX
   ```
   - `VITE_GA4_MEASUREMENT_ID` activates the frontend GA4 loader (`src/lib/analytics.js`).
   - `GA_MEASUREMENT_ID` automatically allows `https://www.googletagmanager.com` and `https://www.google-analytics.com` in the Express Helmet Content Security Policy (`server/app.js`).
3. Rebuild and redeploy. Until these variables are set, zero analytics scripts are loaded.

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
- In production, the Express server (`server/app.js`) automatically returns **301 Moved Permanently** from:
  - `http://wildyalasafari.com/*` → `https://www.wildyalasafari.com/*`
  - `https://wildyalasafari.com/*` → `https://www.wildyalasafari.com/*`
  - `http://www.wildyalasafari.com/*` → `https://www.wildyalasafari.com/*`
  - `/index.html` → `/`
  - `/booking.html` → `/booking`
