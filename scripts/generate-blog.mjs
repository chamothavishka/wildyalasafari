/**
 * Pre-renders the Wild Yala Safari blog into complete static HTML files.
 *
 * Outputs (written to project root for Vite MPA input, then copied/bundled to dist/):
 * - blog.html                 → served at https://www.wildyalasafari.com/blog
 * - blog/<slug>.html          → served at https://www.wildyalasafari.com/blog/<slug>
 *
 * Every page contains its full semantic article/listing content inside <main> so it is
 * readable by users and search-engine crawlers even with JavaScript disabled.
 * Only a tiny JS entry (/src/blogPage.js) is attached — for blog.css and PII-safe GA4 init.
 *
 * Prices, NAP and contact links are imported directly from src/data/content.js and
 * src/lib/pricing.js so they never drift from the main website.
 *
 * Usage:
 *   node scripts/generate-blog.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BLOG_POSTS, BLOG_POST_MAP } from '../src/data/blogPosts.js';
import { CONTACT, whatsappLink, mailtoLink, PACKAGES, PACKAGE_MAP, SIGNATURE_COLLECTION } from '../src/data/content.js';
import { SAFARI_PRICING, JEEPS, MAX_PER_JEEP, PRICING_NOTE } from '../src/lib/pricing.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = 'https://www.wildyalasafari.com';
const BRAND_NAME = 'Wild Yala Safari';
const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,400;1,500;1,600&family=Manrope:wght@300;400;500;600;700&family=Montserrat:wght@500;600;700;800&display=swap';
const DATE_ISO_SUFFIX = 'T08:00:00+05:30';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeHref(url) {
  if (typeof url !== 'string' || !url || /[\s<>"'`]/.test(url)) return false;
  if (url.startsWith('//')) return false;
  return (
    url.startsWith('/') ||
    url.startsWith('https://') ||
    url.startsWith('mailto:info@wildyalasafari.com') ||
    url.startsWith('tel:+')
  );
}

/** Renders escaped text plus safe [label](url), **bold** and *italic* markup. */
function renderInline(text) {
  const raw = String(text ?? '');
  const tokenRe = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let out = '';
  let last = 0;
  let match;
  while ((match = tokenRe.exec(raw)) !== null) {
    out += escapeHtml(raw.slice(last, match.index));
    if (match[1] !== undefined && match[2] !== undefined) {
      const label = match[1];
      const url = match[2];
      if (isSafeHref(url)) {
        const external = url.startsWith('https://');
        out += `<a href="${escapeHtml(url)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(label)}</a>`;
      } else {
        out += escapeHtml(label);
      }
    } else if (match[3] !== undefined) {
      out += `<strong>${escapeHtml(match[3])}</strong>`;
    } else if (match[4] !== undefined) {
      out += `<em>${escapeHtml(match[4])}</em>`;
    }
    last = tokenRe.lastIndex;
  }
  out += escapeHtml(raw.slice(last));
  return out;
}

function formatNumber(n) {
  return String(Number(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatDisplayDate(isoDate) {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${months[(m || 1) - 1]} ${d}, ${y}`;
}

function toRootMedia(p) {
  return String(p || '').replace(/^\.\//, '/');
}

function postUrl(slug) {
  return `${SITE_URL}/blog/${slug}`;
}

function renderHeader(active = '') {
  const wa = whatsappLink('Hello Wild Yala Safari! I am reading your blog and have a question about a Yala safari.');
  const link = (href, label, key) =>
    `<a href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`;
  return `    <a class="b-skip" href="#main">Skip to main content</a>
    <header class="b-header" data-track-location="blog_header">
      <div class="b-container b-header__inner">
        <a class="b-brand" href="/" aria-label="Wild Yala Safari — Home">
          <img src="/brand/logo-480.webp" alt="" width="480" height="415" />
          <span class="b-brand__text">Wild Yala Safari<small>Yala Safari Sri Lanka</small></span>
        </a>
        <nav class="b-nav" aria-label="Primary navigation">
          ${link('/', 'Home', 'home')}
          ${link('/#packages', 'Safari Packages', 'packages')}
          ${link('/booking', 'Booking', 'booking')}
          ${link('/blog', 'Blog', 'blog')}
        </nav>
        <a class="b-btn b-btn--primary b-btn--sm b-header__wa" href="${escapeHtml(wa)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </div>
    </header>`;
}

function renderBreadcrumb(items) {
  const lis = items
    .map((item, i) => {
      const isLast = i === items.length - 1;
      return `<li>${isLast ? `<span aria-current="page">${escapeHtml(item.name)}</span>` : `<a href="${escapeHtml(item.href)}">${escapeHtml(item.name)}</a>`}</li>`;
    })
    .join('');
  return `      <nav class="b-breadcrumb" aria-label="Breadcrumb">
        <ol>${lis}</ol>
      </nav>`;
}

function renderFigure(fig, { hero = false } = {}) {
  const srcSet = fig.imageWebp
    ? `${fig.imageSmall} 960w, ${fig.imageWebp} ${fig.imageWidth}w`
    : undefined;
  return `<figure class="b-figure${hero ? ' b-figure--hero' : ''}">
            <img
              src="${escapeHtml(fig.src)}"
              ${srcSet ? `srcset="${escapeHtml(srcSet)}" sizes="(max-width: 960px) 100vw, 920px"` : ''}
              width="${fig.imageWidth}"
              height="${fig.imageHeight}"
              alt="${escapeHtml(fig.imageAlt)}"
              ${hero ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"
            />
            <figcaption>${renderInline(fig.imageCaption)}</figcaption>
          </figure>`;
}

function renderPostCard(post, { eager = false } = {}) {
  return `<article class="b-card">
              <a class="b-card__media" href="/blog/${post.slug}" aria-hidden="true" tabindex="-1">
                <img
                  src="${escapeHtml(post.image)}"
                  srcset="${escapeHtml(`${post.imageSmall} 960w, ${post.imageWebp} ${post.imageWidth}w`)}"
                  sizes="(max-width: 680px) 100vw, (max-width: 1080px) 50vw, 380px"
                  width="${post.imageWidth}"
                  height="${post.imageHeight}"
                  alt="${escapeHtml(post.imageAlt)}"
                  ${eager ? '' : 'loading="lazy"'} decoding="async"
                />
              </a>
              <div class="b-card__body">
                <p class="b-card__meta"><span>${escapeHtml(post.category)}</span> · <span>${post.readingMinutes} min read</span></p>
                <h3><a href="/blog/${post.slug}">${escapeHtml(post.h1)}</a></h3>
                <p class="b-card__excerpt">${escapeHtml(post.excerpt)}</p>
                <a class="b-card__more" href="/blog/${post.slug}" aria-label="Read ${escapeHtml(post.h1)}">Read the guide <span aria-hidden="true">→</span></a>
              </div>
            </article>`;
}

function renderJeepPackagesSection(packageIds, headingId = 'related-packages-title', heading = 'Related Yala Safari Packages') {
  const cards = packageIds
    .map((id) => PACKAGE_MAP[id])
    .filter(Boolean)
    .map((pkg) => {
      const h = formatNumber(SAFARI_PRICING[pkg.id].hilux.jeepPrice);
      const c = formatNumber(SAFARI_PRICING[pkg.id].cruiser.jeepPrice);
      const media = toRootMedia(pkg.media);
      const inclusions = pkg.inclusions.map((i) => `<li>${escapeHtml(i)}</li>`).join('');
      return `<article class="b-pkg-card">
              <img class="b-pkg-card__img" src="${escapeHtml(media)}" width="1600" height="900" loading="lazy" decoding="async" alt="${escapeHtml(`${pkg.name} in a private 4x4 jeep at Yala National Park — Wild Yala Safari`)}" />
              <div class="b-pkg-card__body">
                <p class="b-card__meta">${escapeHtml(pkg.time)}</p>
                <h3>${escapeHtml(pkg.name)}</h3>
                <p class="b-pkg-card__price">Hilux <strong>LKR ${h}</strong> · Cruiser <strong>LKR ${c}</strong></p>
                <p class="b-pkg-card__unit">Per jeep · Up to ${MAX_PER_JEEP} seated guests (kids 1–5 free, not counted in seats)</p>
                <p class="b-pkg-card__note">${escapeHtml(PRICING_NOTE)}</p>
                <ul class="b-tags" aria-label="Included in ${escapeHtml(pkg.name)}">${inclusions}</ul>
                <div class="b-btn-row">
                  <a class="b-btn b-btn--primary b-btn--sm" href="/#packages">View Package</a>
                  <a class="b-btn b-btn--ghost b-btn--sm" href="/booking">Inquire Now</a>
                </div>
              </div>
            </article>`;
    })
    .join('\n');

  return `<section class="b-wrap-section" aria-labelledby="${headingId}">
          <div class="b-section-head">
            <p class="b-eyebrow">Jeep Safari Packages</p>
            <h2 id="${headingId}">${escapeHtml(heading)}</h2>
            <p>Private 4x4 ${escapeHtml(JEEPS.hilux.name)} or ${escapeHtml(JEEPS.cruiser.name)} with water, face masks and binoculars. Children aged 1–5 travel free without using a seat.</p>
          </div>
          <div class="b-pkg-grid">
            ${cards}
          </div>
        </section>`;
}

function renderSignatureCards(signatureIds, heading = 'Signature Collection Experiences') {
  const tours = (signatureIds || [])
    .map((id) => SIGNATURE_COLLECTION.tours.find((t) => t.id === id))
    .filter(Boolean);
  if (!tours.length) return '';

  const cards = tours
    .map((t) => {
      const thumb = toRootMedia(t.thumb);
      const thumbWebp = thumb.replace(/\.jpg$/i, '.webp');
      return `<article class="b-sig-card">
              <a class="b-sig-card__thumb" href="/#signature">
                <img src="${escapeHtml(thumb)}" srcset="${escapeHtml(thumbWebp)}" width="520" height="520" loading="lazy" decoding="async" alt="${escapeHtml(`${t.shortTitle} — ${t.title} in Yala, Sri Lanka`)}" />
              </a>
              <div class="b-sig-card__body">
                <p class="b-card__meta">${escapeHtml(t.duration)}</p>
                <h3>${escapeHtml(t.shortTitle)} — ${escapeHtml(t.title)}</h3>
                <p class="b-sig-card__price">${escapeHtml(t.price)} <span>${escapeHtml(t.priceUnit)}</span></p>
                <p class="b-sig-card__desc">${escapeHtml(t.subtitle)}</p>
                <a class="b-card__more" href="/#signature">Explore in Signature Collection <span aria-hidden="true">→</span></a>
              </div>
            </article>`;
    })
    .join('\n');

  return `<section class="b-wrap-section" aria-labelledby="related-sig-title">
          <div class="b-section-head">
            <p class="b-eyebrow">Signature Collection</p>
            <h2 id="related-sig-title">${escapeHtml(heading)}</h2>
            <p>Per-person curated experiences priced in USD (entrance tickets excluded). Into the Wild requires booking at least 2 months in advance.</p>
          </div>
          <div class="b-sig-grid">
            ${cards}
          </div>
        </section>`;
}

function renderCtaBox(title, text) {
  const wa = whatsappLink('Hello Wild Yala Safari! I would like to book a private Yala safari.');
  return `<aside class="b-cta" data-track-location="blog_cta_box">
          <div class="b-cta__copy">
            <p class="b-eyebrow">Private 4x4 Safaris · Tissamaharama, Sri Lanka</p>
            <h2>${escapeHtml(title)}</h2>
            <p>${escapeHtml(text)}</p>
          </div>
          <div class="b-cta__actions">
            <a class="b-btn b-btn--primary" href="/booking">Plan My Safari</a>
            <a class="b-btn b-btn--light" href="/#packages">Compare Packages</a>
            <a class="b-btn b-btn--whatsapp" href="${escapeHtml(wa)}" target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
          </div>
          <p class="b-cta__note">${escapeHtml(PRICING_NOTE)} Morning &amp; Evening Hilux LKR 17,000 / Cruiser LKR 25,000 per jeep.</p>
        </aside>`;
}

function renderTrustBlock() {
  const telHref = `tel:${String(CONTACT.phone).replace(/[^\d+]/g, '')}`;
  const waPlain = whatsappLink('Hello Wild Yala Safari!');
  return `<section class="b-trust" aria-labelledby="trust-title">
          <div>
            <h2 id="trust-title">Talk Directly with Our Local Yala Team</h2>
            <p>Based in Ellagala, Tissamaharama, we help guests plan private safaris in Yala National Park with honest prices and local knowledge. Never any invented guarantees — just clear answers.</p>
            <p class="b-trust__meta">Email: <a href="${escapeHtml(mailtoLink())}">${escapeHtml(CONTACT.email)}</a> · Tel: <a href="${escapeHtml(telHref)}">${escapeHtml(CONTACT.phone)}</a></p>
          </div>
          <div class="b-trust__actions" data-track-location="blog_trust_box">
            <a class="b-btn b-btn--whatsapp" href="${escapeHtml(waPlain)}" target="_blank" rel="noopener noreferrer">WhatsApp ${escapeHtml(CONTACT.phone)}</a>
            <a class="b-btn b-btn--ghost" href="/booking">Online Safari Inquiry</a>
          </div>
        </section>`;
}

function renderFooter() {
  const telHref = `tel:${String(CONTACT.phone).replace(/[^\d+]/g, '')}`;
  const blogLinks = BLOG_POSTS.map((p) => `<li><a href="/blog/${p.slug}">${escapeHtml(p.title.replace(/\s*\|\s*Wild Yala.*$/, ''))}</a></li>`).join('');
  return `    <footer class="b-footer">
      <div class="b-container">
        <div class="b-footer__grid">
          <div class="b-footer__brand">
            <a class="b-brand" href="/">
              <img src="/brand/logo-480.webp" alt="" width="480" height="415" loading="lazy" decoding="async" />
              <span class="b-brand__text">Wild Yala Safari<small>Your Wildlife Companion.</small></span>
            </a>
            <p>Private 4x4 Toyota Hilux &amp; Land Cruiser jeep safaris in Yala National Park, Sri Lanka. Morning, Evening &amp; Full-Day Yala Safari Packages plus curated Signature Collection experiences.</p>
            <div class="b-footer__social">
              <a href="${escapeHtml(CONTACT.social.facebook)}" target="_blank" rel="noopener noreferrer">Facebook</a>
              <a href="${escapeHtml(CONTACT.social.instagram)}" target="_blank" rel="noopener noreferrer">Instagram</a>
              <a href="${escapeHtml(CONTACT.mapUrl)}" target="_blank" rel="noopener noreferrer">Google Maps</a>
            </div>
          </div>
          <div>
            <h2 class="b-footer__h">Explore</h2>
            <ul class="b-footer__links">
              <li><a href="/">Home</a></li>
              <li><a href="/#signature">Signature Collection</a></li>
              <li><a href="/#packages">Yala Safari Packages</a></li>
              <li><a href="/#gallery">Wildlife Gallery</a></li>
              <li><a href="/#reviews">Guest Reviews</a></li>
              <li><a href="/booking">Booking Inquiry</a></li>
              <li><a href="/blog">Yala Safari Blog</a></li>
            </ul>
          </div>
          <div>
            <h2 class="b-footer__h">Safari Guides</h2>
            <ul class="b-footer__links b-footer__links--compact">${blogLinks}</ul>
          </div>
          <div>
            <h2 class="b-footer__h">Contact &amp; Location</h2>
            <address class="b-footer__address">
              ${escapeHtml(CONTACT.location)}<br />
              Phone: <a href="${escapeHtml(telHref)}">${escapeHtml(CONTACT.phone)}</a><br />
              Email: <a href="${escapeHtml(mailtoLink())}">${escapeHtml(CONTACT.email)}</a><br />
              WhatsApp: <a href="${escapeHtml(whatsappLink())}" target="_blank" rel="noopener noreferrer">${escapeHtml(CONTACT.phone)}</a>
            </address>
            <p class="b-footer__areas">Serving guests around Tissamaharama, Palatupana, Kirinda, Kataragama &amp; Katagamuwa.</p>
          </div>
        </div>
        <div class="b-footer__bottom">
          <p>© 2026 Wild Yala Safari. All rights reserved.</p>
          <p><a href="/sitemap.xml">Sitemap</a> · <a href="/robots.txt">Robots.txt</a></p>
        </div>
      </div>
    </footer>`;
}

function buildHead({ title, description, canonical, ogType, imageAbs, imageType, imageWidth, imageHeight, imageAlt, jsonLd, preloadImage, articleDates }) {
  const articleMeta = articleDates
    ? `\n    <meta property="article:published_time" content="${escapeHtml(articleDates.published)}" />
    <meta property="article:modified_time" content="${escapeHtml(articleDates.modified)}" />
    <meta property="article:section" content="${escapeHtml(articleDates.section)}" />`
    : '';
  const preload = preloadImage
    ? `\n    <link rel="preload" as="image" href="${escapeHtml(preloadImage.href)}" imagesrcset="${escapeHtml(preloadImage.srcset)}" imagesizes="${escapeHtml(preloadImage.sizes)}" fetchpriority="high" />`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#0c0906" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <link rel="manifest" href="/site.webmanifest" />

    <!-- Regional & Location Signals -->
    <meta name="geo.region" content="LK-33" />
    <meta name="geo.placename" content="Tissamaharama, Yala National Park, Sri Lanka" />
    <meta name="geo.position" content="6.333527;81.241203" />
    <meta name="ICBM" content="6.333527, 81.241203" />

    <!-- Open Graph / Social Sharing -->
    <meta property="og:type" content="${escapeHtml(ogType)}" />
    <meta property="og:site_name" content="${BRAND_NAME}" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(imageAbs)}" />
    <meta property="og:image:secure_url" content="${escapeHtml(imageAbs)}" />
    <meta property="og:image:type" content="${escapeHtml(imageType)}" />
    <meta property="og:image:width" content="${imageWidth}" />
    <meta property="og:image:height" content="${imageHeight}" />
    <meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />${articleMeta}

    <!-- Twitter / X Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(imageAbs)}" />
    <meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}" />

    <link rel="icon" type="image/png" href="/brand/favicon.png" />
    <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="${FONTS_URL}" rel="stylesheet" />${preload}

    <!-- Verified Structured Data (JSON-LD) -->
    <script type="application/ld+json">${JSON.stringify(jsonLd, null, 2).replace(/</g, '\\u003c')}</script>
  </head>`;
}

function renderListingPage() {
  const canonical = `${SITE_URL}/blog`;
  const title = 'Yala Safari Blog: Tips & Wildlife Guides | Wild Yala Safari';
  const description =
    'Read the Wild Yala Safari blog for expert Yala Safari Sri Lanka tips: leopard viewing times, jeep choices, package prices and travel from Ella or Colombo.';
  const imageAbs = `${SITE_URL}/media/og-yala-safari.jpg`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        isPartOf: { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: BRAND_NAME, url: `${SITE_URL}/` },
        about: [
          { '@type': 'Thing', name: 'Yala National Park Safari' },
          { '@type': 'Place', name: 'Yala National Park, Sri Lanka' },
          { '@type': 'AdministrativeArea', name: 'Tissamaharama, Southern Province, Sri Lanka' }
        ],
        inLanguage: 'en',
        mainEntity: { '@id': `${canonical}#itemlist` }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Yala Safari Blog', item: canonical }
        ]
      },
      {
        '@type': 'ItemList',
        '@id': `${canonical}#itemlist`,
        name: 'Yala Safari Blog Articles',
        numberOfItems: BLOG_POSTS.length,
        itemListElement: BLOG_POSTS.map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: postUrl(p.slug),
          name: p.h1,
          image: `${SITE_URL}${p.image}`
        }))
      }
    ]
  };

  const cards = BLOG_POSTS.map((p, i) => renderPostCard(p, { eager: i < 2 })).join('\n            ');

  const html = `${buildHead({
    title,
    description,
    canonical,
    ogType: 'website',
    imageAbs,
    imageType: 'image/jpeg',
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: 'Two wild Sri Lankan leopards in Yala National Park — Wild Yala Safari Blog',
    jsonLd
  })}
  <body class="b-page b-page--listing">
${renderHeader('blog')}
    <main id="main">
      <section class="b-hero">
        <div class="b-container b-hero__inner">
          ${renderBreadcrumb([
            { name: 'Home', href: '/' },
            { name: 'Yala Safari Blog', href: '/blog' }
          ])}
          <p class="b-eyebrow">The Wild Yala Journal</p>
          <h1>Yala Safari Blog: Expert Guides to Yala National Park</h1>
          <p class="b-lede">
            Planning a <strong>Yala Safari</strong> in Sri Lanka? Our local guides in Tissamaharama share practical, honest advice on
            <strong>Yala National Park Safari</strong> timings, leopards, wildlife, private jeeps, <strong>Yala Safari Packages</strong> and travelling from Ella or Colombo.
          </p>
        </div>
      </section>

      <div class="b-container">
        <section class="b-wrap-section b-wrap-section--tight-top" aria-labelledby="all-guides-title">
          <div class="b-section-head b-section-head--row">
            <div>
              <p class="b-eyebrow">All Guides</p>
              <h2 id="all-guides-title">Plan Your Private Safari in Yala</h2>
            </div>
            <p class="b-section-count">${BLOG_POSTS.length} original guides by Wild Yala Safari</p>
          </div>
          <div class="b-grid">
            ${cards}
          </div>
        </section>

        ${renderJeepPackagesSection(['morning', 'evening', 'fullday'], 'blog-packages-title', 'Compare Our Private Yala Safari Packages')}
        ${renderTrustBlock()}
      </div>
    </main>
${renderFooter()}
    <script type="module" src="/src/blogPage.js"></script>
  </body>
</html>
`;

  return { relativePath: 'blog.html', html };
}

function renderPostPage(post) {
  const canonical = postUrl(post.slug);
  const imageAbs = `${SITE_URL}${post.image}`;
  const publishedIso = `${post.datePublished}${DATE_ISO_SUFFIX}`;
  const modifiedIso = `${post.dateModified}${DATE_ISO_SUFFIX}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${canonical}#article`,
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
        headline: post.h1,
        description: post.description,
        image: [
          {
            '@type': 'ImageObject',
            url: imageAbs,
            width: post.imageWidth,
            height: post.imageHeight
          }
        ],
        author: {
          '@type': 'Organization',
          name: BRAND_NAME,
          url: `${SITE_URL}/`
        },
        publisher: {
          '@type': 'Organization',
          name: BRAND_NAME,
          url: `${SITE_URL}/`,
          logo: {
            '@type': 'ImageObject',
            url: `${SITE_URL}/brand/logo.png`,
            width: 1024,
            height: 885
          }
        },
        datePublished: publishedIso,
        dateModified: modifiedIso,
        articleSection: post.category,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/blog#webpage` },
        about: [
          { '@type': 'Thing', name: 'Yala Safari Sri Lanka' },
          { '@type': 'Place', name: 'Yala National Park, Sri Lanka' }
        ]
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Yala Safari Blog', item: `${SITE_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: post.h1, item: canonical }
        ]
      }
    ]
  };

  const sectionsHtml = post.sections
    .map((s, i) => {
      const parts = [];
      parts.push(`<section class="b-prose__section" aria-labelledby="section-${i + 1}">`);
      parts.push(`<h2 id="section-${i + 1}">${escapeHtml(s.heading)}</h2>`);
      for (const p of s.paragraphs || []) parts.push(`<p>${renderInline(p)}</p>`);
      if (s.figure) parts.push(renderFigure(s.figure));
      if (s.list) {
        parts.push(`<ul>${s.list.map((li) => `<li>${renderInline(li)}</li>`).join('')}</ul>`);
      }
      if (s.orderedList) {
        parts.push(`<ol>${s.orderedList.map((li) => `<li>${renderInline(li)}</li>`).join('')}</ol>`);
      }
      if (s.table) {
        const cols = s.table.columns.map((c) => `<th scope="col">${escapeHtml(c)}</th>`).join('');
        const rows = s.table.rows
          .map((row) => {
            const cells = row
              .map((cell, ci) => (ci === 0 ? `<th scope="row">${renderInline(cell)}</th>` : `<td>${renderInline(cell)}</td>`))
              .join('');
            return `<tr>${cells}</tr>`;
          })
          .join('');
        parts.push(
          `<div class="b-table-wrap" role="region" aria-label="${escapeHtml(s.table.caption)}" tabindex="0"><table><caption>${escapeHtml(s.table.caption)}</caption><thead><tr>${cols}</tr></thead><tbody>${rows}</tbody></table></div>`
        );
      }
      for (const p of s.paragraphsAfterTable || []) parts.push(`<p>${renderInline(p)}</p>`);
      if (s.callout) parts.push(`<aside class="b-callout">${renderInline(s.callout)}</aside>`);
      parts.push(`</section>`);

      // Place a helpful non-intrusive conversion box after the third section.
      if (i === 2) {
        parts.push(
          renderCtaBox(
            'Experience Yala in Your Own Private 4x4 Jeep',
            'Choose Morning, Evening or Full-Day with a Toyota Hilux or Land Cruiser, local driver-guide and hotel pick-up in the Tissamaharama area.'
          )
        );
      }
      return parts.join('\n            ');
    })
    .join('\n            ');

  const relatedPosts = (post.relatedSlugs || [])
    .map((slug) => BLOG_POST_MAP[slug])
    .filter(Boolean)
    .slice(0, 3);

  const updatedMarkup =
    post.dateModified !== post.datePublished
      ? ` · Updated <time datetime="${escapeHtml(post.dateModified)}">${formatDisplayDate(post.dateModified)}</time>`
      : '';

  const html = `${buildHead({
    title: post.title,
    description: post.description,
    canonical,
    ogType: 'article',
    imageAbs,
    imageType: post.image.toLowerCase().endsWith('.jpg') ? 'image/jpeg' : 'image/webp',
    imageWidth: post.imageWidth,
    imageHeight: post.imageHeight,
    imageAlt: post.imageAlt,
    jsonLd,
    preloadImage: {
      href: post.imageWebp,
      srcset: `${post.imageSmall} 960w, ${post.imageWebp} ${post.imageWidth}w`,
      sizes: '(max-width: 960px) 100vw, 920px'
    },
    articleDates: { published: publishedIso, modified: modifiedIso, section: post.category }
  })}
  <body class="b-page b-page--article">
${renderHeader('blog')}
    <main id="main">
      <div class="b-container">
        ${renderBreadcrumb([
          { name: 'Home', href: '/' },
          { name: 'Yala Safari Blog', href: '/blog' },
          { name: post.h1, href: canonical }
        ])}
      </div>
      <article class="b-article">
        <header class="b-article__header">
          <div class="b-article__tags">
            <span class="b-pill">${escapeHtml(post.category)}</span>
            <span class="b-reading-time">${post.readingMinutes} min read</span>
          </div>
          <h1>${escapeHtml(post.h1)}</h1>
          <p class="b-lede">${escapeHtml(post.excerpt)}</p>
          <p class="b-byline">
            By <a href="/"><strong>Wild Yala Safari</strong> Local Team</a>, Tissamaharama · Published <time datetime="${escapeHtml(post.datePublished)}">${formatDisplayDate(post.datePublished)}</time>${updatedMarkup}
          </p>
          ${renderFigure({ src: post.image, imageWebp: post.imageWebp, imageSmall: post.imageSmall, imageWidth: post.imageWidth, imageHeight: post.imageHeight, imageAlt: post.imageAlt, imageCaption: post.imageCaption }, { hero: true })}
        </header>

        <div class="b-prose">
            ${sectionsHtml}
        </div>

        <div class="b-after-article">
          <section class="b-wrap-section" aria-labelledby="related-guides-title">
            <div class="b-section-head">
              <p class="b-eyebrow">Keep Reading</p>
              <h2 id="related-guides-title">Related Yala Safari Guides</h2>
            </div>
            <div class="b-grid">
              ${relatedPosts.map((rp) => renderPostCard(rp)).join('\n              ')}
            </div>
          </section>

          ${renderJeepPackagesSection(post.relatedJeepPackages)}
          ${renderSignatureCards(post.relatedSignatureIds)}
          ${renderTrustBlock()}
        </div>
      </article>
    </main>
${renderFooter()}
    <script type="module" src="/src/blogPage.js"></script>
  </body>
</html>
`;

  return { relativePath: `blog/${post.slug}.html`, html };
}

export function generateBlogPages() {
  return [renderListingPage(), ...BLOG_POSTS.map((post) => renderPostPage(post))];
}

export function writeBlogSourceFiles() {
  const pages = generateBlogPages();
  const blogDir = path.join(ROOT_DIR, 'blog');
  fs.mkdirSync(blogDir, { recursive: true });
  for (const page of pages) {
    const dest = path.join(ROOT_DIR, page.relativePath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, page.html, 'utf8');
  }
  return pages.length;
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : '';
if (invokedPath && invokedPath === import.meta.url) {
  const count = writeBlogSourceFiles();
  console.log(`Generated ${count} static blog HTML files (blog.html + blog/<slug>.html).`);
}
