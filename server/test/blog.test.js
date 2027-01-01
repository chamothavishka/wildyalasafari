import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { createApp, DIST_DIR } from '../app.js';
import { loadConfig } from '../config.js';
import { BLOG_POSTS } from '../../src/data/blogPosts.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(here, '../../public');

function makeCfg(overrides = {}) {
  return {
    ...loadConfig({ NODE_ENV: 'test', SITE_URL: 'https://www.wildyalasafari.com' }),
    ...overrides,
  };
}

function extractTagAttr(tag, attr) {
  const m = tag.match(new RegExp(`${attr}="([^"]*)"`, 'i'));
  return m ? m[1] : null;
}

function getLinkTags(html, rel) {
  return (html.match(/<link\b[^>]*>/gi) || []).filter((t) => {
    const r = extractTagAttr(t, 'rel');
    return r && r.split(/\s+/).includes(rel);
  });
}

function getMeta(html, attrName, attrVal) {
  const tag = (html.match(/<meta\b[^>]*>/gi) || []).find((t) => extractTagAttr(t, attrName) === attrVal);
  return tag ? extractTagAttr(tag, 'content') : null;
}

function parseJsonLdBlocks(html, urlLabel) {
  const matches = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(matches.length >= 1, `${urlLabel} must include JSON-LD structured data`);
  const blocks = matches.map((m) => JSON.parse(m[1]));
  const nodes = blocks.flatMap((b) => (Array.isArray(b['@graph']) ? b['@graph'] : [b]));
  // Recursively collect all @type values and assert no review rating spam anywhere in JSON-LD.
  const rawJson = JSON.stringify(blocks);
  assert.ok(!/"aggregateRating"/.test(rawJson), `${urlLabel} must not contain aggregateRating`);
  assert.ok(!/"@type"\s*:\s*"Review"/.test(rawJson), `${urlLabel} must not contain Review schema`);
  assert.ok(!/"reviewRating"/.test(rawJson), `${urlLabel} must not contain reviewRating`);
  return { blocks, nodes };
}

test('Blog listing and all 8 articles serve clean canonical URLs with 200, unique SEO meta, one H1 and valid JSON-LD', async () => {
  const agent = request(createApp(makeCfg()));
  assert.equal(BLOG_POSTS.length, 8, 'exactly 8 blog posts expected');

  const titles = new Set();
  const descriptions = new Set();
  const canonicals = new Set();

  const listRes = await agent.get('/blog').expect(200);
  assert.match(listRes.headers['content-type'], /text\/html/);
  assert.equal(listRes.headers.location, undefined, '/blog must return 200 directly (no redirect to /blog/)');
  assert.ok(!listRes.headers['x-robots-tag'], '/blog must NOT send noindex X-Robots-Tag');

  const listH1 = listRes.text.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
  assert.equal(listH1.length, 1, '/blog must have exactly one <h1>');
  const listCanonical = extractTagAttr(getLinkTags(listRes.text, 'canonical')[0] || '', 'href');
  assert.equal(listCanonical, 'https://www.wildyalasafari.com/blog');
  canonicals.add(listCanonical);

  const listTitle = (listRes.text.match(/<title>([^<]+)<\/title>/) || [])[1];
  const listDesc = getMeta(listRes.text, 'name', 'description');
  assert.ok(listTitle && listTitle.length >= 30 && listTitle.length <= 65, `blog listing title length: ${listTitle?.length}`);
  assert.ok(listDesc && listDesc.length >= 120 && listDesc.length <= 165, `blog listing description length: ${listDesc?.length}`);
  titles.add(listTitle);
  descriptions.add(listDesc);

  assert.equal(getMeta(listRes.text, 'property', 'og:title'), listTitle);
  assert.equal(getMeta(listRes.text, 'property', 'og:url'), listCanonical);
  assert.equal(getMeta(listRes.text, 'name', 'twitter:card'), 'summary_large_image');

  const listLd = parseJsonLdBlocks(listRes.text, '/blog');
  const listTypes = listLd.nodes.map((n) => n['@type']);
  assert.ok(listTypes.includes('CollectionPage'), 'listing has CollectionPage schema');
  assert.ok(listTypes.includes('BreadcrumbList'), 'listing has BreadcrumbList schema');
  assert.ok(listTypes.includes('ItemList'), 'listing has ItemList schema');
  const itemList = listLd.nodes.find((n) => n['@type'] === 'ItemList');
  assert.equal(itemList.itemListElement.length, 8);

  for (const post of BLOG_POSTS) {
    const urlPath = `/blog/${post.slug}`;
    const res = await agent.get(urlPath).expect(200);
    assert.match(res.headers['content-type'], /text\/html/);
    assert.equal(res.headers.location, undefined, `${urlPath} must return 200 directly`);
    assert.ok(!res.headers['x-robots-tag'], `${urlPath} must not be noindex`);

    const h1s = res.text.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
    assert.equal(h1s.length, 1, `${urlPath} must have exactly one <h1>`);
    assert.ok(h1s[0].includes(post.h1), `${urlPath} H1 must match post.h1`);

    const title = (res.text.match(/<title>([^<]+)<\/title>/) || [])[1];
    const desc = getMeta(res.text, 'name', 'description');
    const canonical = extractTagAttr(getLinkTags(res.text, 'canonical')[0] || '', 'href');
    assert.ok(title && title.length >= 30 && title.length <= 65, `${urlPath} title length ${title?.length}`);
    assert.ok(desc && desc.length >= 120 && desc.length <= 165, `${urlPath} description length ${desc?.length}`);
    assert.equal(canonical, `https://www.wildyalasafari.com/blog/${post.slug}`);
    assert.equal(getMeta(res.text, 'property', 'og:url'), canonical);
    assert.equal(getMeta(res.text, 'property', 'og:type'), 'article');
    assert.equal(getMeta(res.text, 'property', 'og:image:type'), 'image/jpeg');
    assert.ok((getMeta(res.text, 'property', 'og:image') || '').startsWith('https://www.wildyalasafari.com/media/'));

    assert.ok(!titles.has(title), `duplicate title on ${urlPath}`);
    assert.ok(!descriptions.has(desc), `duplicate description on ${urlPath}`);
    assert.ok(!canonicals.has(canonical), `duplicate canonical on ${urlPath}`);
    titles.add(title);
    descriptions.add(desc);
    canonicals.add(canonical);

    const { nodes } = parseJsonLdBlocks(res.text, urlPath);
    const types = nodes.map((n) => n['@type']);
    assert.ok(types.includes('Article'), `${urlPath} has Article schema`);
    assert.ok(types.includes('BreadcrumbList'), `${urlPath} has BreadcrumbList schema`);
    const article = nodes.find((n) => n['@type'] === 'Article');
    assert.equal(article.headline, post.h1);
    assert.ok(article.datePublished.startsWith(post.datePublished));
    assert.equal(article.author['@type'], 'Organization');
    assert.equal(article.publisher['@type'], 'Organization');
    assert.ok(article.publisher.logo && article.publisher.logo.url.startsWith('https://www.wildyalasafari.com/brand/'));
    const bc = nodes.find((n) => n['@type'] === 'BreadcrumbList');
    assert.equal(bc.itemListElement.length, 3);
    assert.equal(bc.itemListElement[2].item, canonical);

    // Full content is in static HTML (no JS required to read the article).
    assert.ok(res.text.includes('id="main"'));
    assert.ok(res.text.includes('info@wildyalasafari.com'));
    assert.ok(res.text.includes('40774131751'), `${urlPath} must include WhatsApp number`);
    assert.ok(res.text.includes('+40 774 131 751'), `${urlPath} must include phone number`);
    assert.ok(res.text.includes('LKR 17,000') && res.text.includes('LKR 25,000'), `${urlPath} shows exact Hilux/Cruiser half-day prices`);
    assert.ok(res.text.includes('LKR 37,000') && res.text.includes('LKR 55,000'), `${urlPath} shows exact full-day prices`);
    assert.ok(/Jeep Price Only/i.test(res.text), `${urlPath} states tickets excluded`);

    // Root-relative built asset paths only (never ./ or ../ values on src/href/srcset attributes).
    for (const tag of res.text.match(/<[a-zA-Z]+\b[^>]*>/g) || []) {
      for (const attr of ['src', 'href', 'imagesrcset']) {
        const v = extractTagAttr(tag, attr);
        if (v) assert.ok(!/^\.{1,2}\//.test(v), `${urlPath} has relative ${attr} attribute value: ${v}`);
      }
      const ss = extractTagAttr(tag, 'srcset');
      if (ss) {
        for (const item of ss.split(',')) {
          assert.ok(!/^\s*\.{1,2}\//.test(item), `${urlPath} has relative srcset item: ${item}`);
        }
      }
    }
    const scripts = (res.text.match(/<script\b[^>]*src="[^"]+"[^>]*><\/script>/gi) || []).map((s) => extractTagAttr(s, 'src'));
    assert.ok(scripts.length >= 1 && scripts.length <= 4, `${urlPath} loads only the tiny blog script graph`);
    for (const s of scripts) {
      assert.match(s, /^\/assets\/.+\.js$/);
      assert.ok(!/three|react|gsap/i.test(s), `${urlPath} does not load three/react/gsap script`);
      assert.ok(fs.existsSync(path.join(DIST_DIR, s)), `script file exists in dist: ${s}`);
    }

    const cssLinks = getLinkTags(res.text, 'stylesheet').map((l) => extractTagAttr(l, 'href')).filter((h) => h.startsWith('/'));
    assert.ok(cssLinks.length >= 1, `${urlPath} links local built CSS`);
    for (const href of cssLinks) {
      assert.ok(!href.includes('three') && !href.includes('react') && !href.includes('gsap'), `${urlPath} does not load heavy home chunks`);
      assert.ok(fs.existsSync(path.join(DIST_DIR, href)), `CSS file exists in dist: ${href}`);
    }
    assert.ok(!/modulepreload[^>]*(?:three|react|gsap)/i.test(res.text), `${urlPath} does not preload three/react/gsap`);

    // Related guides & packages links exist in HTML.
    assert.ok(res.text.includes('Related Yala Safari Guides'));
    assert.ok(res.text.includes('href="/booking"'));
    assert.ok(res.text.includes('href="/#packages"'));
  }
});

test('Blog clean URL redirects: .html and trailing slash 301 to canonical /blog URLs preserving query strings', async () => {
  const agent = request(createApp(makeCfg()));

  const cases = [
    ['/blog.html', '/blog'],
    ['/blog/', '/blog'],
    ['/blog.html?ref=test', '/blog?ref=test'],
  ];
  for (const post of BLOG_POSTS) {
    cases.push([`/blog/${post.slug}.html`, `/blog/${post.slug}`]);
    cases.push([`/blog/${post.slug}/`, `/blog/${post.slug}`]);
  }
  for (const [from, to] of cases) {
    const res = await agent.get(from);
    assert.equal(res.status, 301, `${from} should redirect 301`);
    assert.equal(res.headers.location, to, `${from} should redirect to ${to}`);
  }

  // In production, host/HTTPS and path canonicalisation combine into a single 301 hop to https://www.wildyalasafari.com
  const prodAgent = request(
    createApp(
      makeCfg({
        nodeEnv: 'production',
        isProd: true,
        isTest: false,
        trustProxy: 1,
        cookieSecure: true,
        siteUrl: 'https://www.wildyalasafari.com',
        canonicalHost: 'www.wildyalasafari.com',
      })
    )
  );
  const prodApex = await prodAgent
    .get('/blog/best-time-to-see-leopards-in-yala.html')
    .set('Host', 'wildyalasafari.com')
    .set('X-Forwarded-Proto', 'http');
  assert.equal(prodApex.status, 301);
  assert.equal(prodApex.headers.location, 'https://www.wildyalasafari.com/blog/best-time-to-see-leopards-in-yala');
});

test('Unknown routes (including /blog/nonexistent-slug) return real 404 with noindex, not a soft-200', async () => {
  const agent = request(createApp(makeCfg()));
  for (const badPath of ['/blog/nonexistent-slug', '/blog/deep/nested/missing', '/this-page-does-not-exist']) {
    const res = await agent.get(badPath).set('Accept', 'text/html');
    assert.equal(res.status, 404, `${badPath} should return HTTP 404`);
    assert.equal(res.headers['x-robots-tag'], 'noindex, nofollow', `${badPath} should be noindex`);
  }
  // .html variant first canonicalises to clean URL (301) which itself is a real 404 (never soft-200).
  const htmlVariant = await agent.get('/blog/nonexistent-slug.html').set('Accept', 'text/html');
  assert.equal(htmlVariant.status, 301);
  assert.equal(htmlVariant.headers.location, '/blog/nonexistent-slug');
});

test('All internal links and image URLs on blog pages resolve cleanly (200 or valid external scheme)', async () => {
  const agent = request(createApp(makeCfg()));
  const checkedInternal = new Set(['/', '/booking', '/blog', '/sitemap.xml', '/robots.txt']);
  const checkedAssets = new Set();

  const pages = ['/blog', ...BLOG_POSTS.map((p) => `/blog/${p.slug}`)];
  for (const pageUrl of pages) {
    const { text: html } = await agent.get(pageUrl).expect(200);

    const hrefs = (html.match(/<a\b[^>]*>/gi) || []).map((t) => extractTagAttr(t, 'href')).filter(Boolean);
    for (const href of hrefs) {
      if (href.startsWith('#')) continue;
      assert.ok(!href.startsWith('javascript:'), `no javascript: links on ${pageUrl}`);
      assert.ok(!/\.html(?:$|[?#])/.test(href), `no .html internal links on ${pageUrl}: ${href}`);
      if (/^(https:|mailto:|tel:)/.test(href)) {
        if (href.startsWith('mailto:')) assert.ok(href.startsWith('mailto:info@wildyalasafari.com'));
        if (href.startsWith('tel:')) assert.ok(href.includes('40774131751'));
        continue;
      }
      assert.ok(href.startsWith('/'), `href must be root-relative or safe scheme on ${pageUrl}: ${href}`);
      const cleanPath = href.split(/[?#]/)[0] || '/';
      if (checkedInternal.has(cleanPath)) continue;
      checkedInternal.add(cleanPath);
      const res = await agent.get(cleanPath);
      assert.equal(res.status, 200, `broken internal link from ${pageUrl}: ${href} -> HTTP ${res.status}`);
    }

    const srcs = (html.match(/<img\b[^>]*>/gi) || [])
      .flatMap((tag) => {
        const out = [extractTagAttr(tag, 'src')];
        const ss = extractTagAttr(tag, 'srcset');
        if (ss) {
          for (const part of ss.split(',')) out.push(part.trim().split(/\s+/)[0]);
        }
        return out;
      })
      .filter((u) => u && u.startsWith('/'));

    for (const src of srcs) {
      if (checkedAssets.has(src)) continue;
      checkedAssets.add(src);
      const res = await agent.get(src);
      assert.equal(res.status, 200, `missing image from ${pageUrl}: ${src} -> HTTP ${res.status}`);
    }
  }

  // Every blog post is internally linked from the shared footer across pages.
  for (const clean of ['/blog', ...BLOG_POSTS.map((p) => `/blog/${p.slug}`)]) {
    assert.ok(checkedInternal.has(clean), `${clean} is linked internally across the blog`);
  }
});

test('sitemap.xml and robots.txt expose clean blog URLs and real images, and home page structured data stays intact', async () => {
  const agent = request(createApp(makeCfg()));

  const sm = await agent.get('/sitemap.xml').expect(200);
  assert.match(sm.headers['content-type'], /xml/);
  assert.ok(!/<loc>[^<]*\.html<\/loc>/.test(sm.text), 'sitemap must contain zero .html URLs');

  const locs = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.includes('https://www.wildyalasafari.com/'));
  assert.ok(locs.includes('https://www.wildyalasafari.com/booking'));
  assert.ok(locs.includes('https://www.wildyalasafari.com/blog'));
  for (const p of BLOG_POSTS) {
    assert.ok(locs.includes(`https://www.wildyalasafari.com/blog/${p.slug}`), `sitemap missing ${p.slug}`);
  }
  assert.equal(locs.length, 11, 'sitemap lists home, booking, blog listing and 8 posts');

  const imgLocs = [...sm.text.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map((m) => m[1]);
  assert.ok(imgLocs.length >= 19);
  for (const imgUrl of imgLocs) {
    assert.ok(imgUrl.startsWith('https://www.wildyalasafari.com/'));
    const rel = imgUrl.replace('https://www.wildyalasafari.com/', '');
    assert.ok(fs.existsSync(path.join(PUBLIC_DIR, rel)) || fs.existsSync(path.join(DIST_DIR, rel)), `sitemap image exists on disk: ${rel}`);
  }

  const robots = await agent.get('/robots.txt').expect(200);
  assert.match(robots.text, /User-agent: \*/);
  assert.match(robots.text, /Allow: \//);
  assert.match(robots.text, /Disallow: \/api\//);
  assert.match(robots.text, /Sitemap: https:\/\/www\.wildyalasafari\.com\/sitemap\.xml/);
  assert.ok(!/Disallow: \/blog/.test(robots.text), 'robots.txt must not block /blog');

  // Home page SEO + schema regression checks.
  const home = await agent.get('/').expect(200);
  assert.equal(extractTagAttr(getLinkTags(home.text, 'canonical')[0] || '', 'href'), 'https://www.wildyalasafari.com/');
  assert.ok((home.text.match(/<title>([^<]+)<\/title>/) || [])[1].includes('Yala Safari Sri Lanka'));
  assert.ok(home.text.includes('href="/blog"'), 'home HTML links to /blog (noscript fallback)');
  const { nodes } = parseJsonLdBlocks(home.text, '/');
  const flatTypes = nodes.flatMap((n) => (Array.isArray(n['@type']) ? n['@type'] : [n['@type']]));
  for (const expected of ['Organization', 'LocalBusiness', 'WebSite', 'BreadcrumbList']) {
    assert.ok(flatTypes.includes(expected), `home JSON-LD includes ${expected}`);
  }
  const homeRaw = JSON.stringify(nodes);
  assert.ok(homeRaw.includes('TouristTrip'), 'home JSON-LD includes TouristTrip');
  assert.ok(homeRaw.includes('6.333527') && homeRaw.includes('81.241203'), 'home JSON-LD includes real coordinates');
  assert.ok(homeRaw.includes('40774131751') || homeRaw.includes('+40774131751') || homeRaw.includes('+40 774 131 751'), 'home JSON-LD includes real phone');

  const bookingPage = await agent.get('/booking').expect(200);
  assert.equal(extractTagAttr(getLinkTags(bookingPage.text, 'canonical')[0] || '', 'href'), 'https://www.wildyalasafari.com/booking');
});

test('GA4 environment variable VITE_GA_MEASUREMENT_ID enables config value and Google Analytics CSP hosts', async () => {
  const gaCfg = loadConfig({
    NODE_ENV: 'test',
    SITE_URL: 'https://www.wildyalasafari.com',
    VITE_GA_MEASUREMENT_ID: 'G-TEST12345',
  });
  assert.equal(gaCfg.analytics.ga4Id, 'G-TEST12345');

  const withGa = await request(createApp(gaCfg)).get('/blog');
  assert.match(withGa.headers['content-security-policy'], /script-src 'self' https:\/\/www\.googletagmanager\.com/);
  assert.match(withGa.headers['content-security-policy'], /connect-src [^;]*https:\/\/www\.google-analytics\.com/);

  const invalidCfg = loadConfig({ NODE_ENV: 'test', VITE_GA_MEASUREMENT_ID: 'not-a-ga-id' });
  assert.equal(invalidCfg.analytics.ga4Id, '');

  const noGaCfg = loadConfig({ NODE_ENV: 'test', VITE_GA_MEASUREMENT_ID: '' });
  assert.equal(noGaCfg.analytics.ga4Id, '');
  const withoutGa = await request(createApp(noGaCfg)).get('/blog');
  assert.ok(!withoutGa.headers['content-security-policy'].includes('googletagmanager.com'));
});
