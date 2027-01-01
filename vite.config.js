import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import fs from 'node:fs';
import { BLOG_POSTS } from './src/data/blogPosts.js';
import { generateBlogPages, writeBlogSourceFiles } from './scripts/generate-blog.mjs';

/**
 * Optional Google Search Console HTML verification meta tag injection at build time.
 * Only injects <meta name="google-site-verification" ...> on the root index.html page
 * when a real non-empty VITE_GOOGLE_SITE_VERIFICATION value is configured.
 */
function seoHtmlPlugin(verificationCode) {
  const token = String(verificationCode || '').trim();
  return {
    name: 'wild-yala-seo-html',
    transformIndexHtml(html, ctx) {
      const urlPath = String(ctx.path || '').replace(/\\/g, '/');
      const filePath = String(ctx.filename || '').replace(/\\/g, '/');
      const rootIndexFile = resolve(__dirname, 'index.html').replace(/\\/g, '/');
      if (!token || !(urlPath === '/index.html' || filePath === rootIndexFile)) return html;
      return [
        {
          tag: 'meta',
          attrs: { name: 'google-site-verification', content: token },
          injectTo: 'head-prepend',
        },
      ];
    },
  };
}

/**
 * Keeps the pre-generated static blog HTML files in the project root in sync during dev
 * and build, and ensures built blog asset URLs are root-relative (/assets/...) so they
 * load identically at /blog, /blog.html and /blog/<slug>.
 */
function blogPagesPlugin() {
  // With base: './', Vite rebases root-relative public asset URLs (e.g. /media/a.jpg) in
  // nested HTML files to relative ./media/a.jpg or ../media/a.jpg. Restore root-relative
  // /... URLs on src/href/srcset/imagesrcset so /blog and /blog/<slug> load identically.
  const toRootUrl = (u) => u.replace(/^(?:\.{1,2}\/)+/, '/');
  const toRootSrcset = (val) =>
    val
      .split(',')
      .map((item) => item.trim().replace(/^(\S+)/, (url) => toRootUrl(url)))
      .filter(Boolean)
      .join(', ');
  const fixTagUrls = (tag) =>
    tag
      .replace(/\b(src|href|imagesrcset)="([^"]*)"/g, (m, attr, val) => `${attr}="${toRootUrl(val)}"`)
      .replace(/\b(srcset)="([^"]*)"/g, (m, attr, val) => `${attr}="${toRootSrcset(val)}"`);
  const fixAssetPaths = (html) => html.replace(/<[a-zA-Z][^>]*>/g, fixTagUrls);

  let outDir = resolve(__dirname, 'dist');
  return {
    name: 'wild-yala-blog-pages',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    buildStart() {
      writeBlogSourceFiles();
    },
    configureServer(server) {
      writeBlogSourceFiles();
      server.middlewares.use((req, res, next) => {
        if (req.url === '/blog' || req.url === '/blog/') {
          req.url = '/blog.html';
        } else if (req.url && req.url.startsWith('/blog/') && !/\.[a-z0-9]+(?:\?|$)/i.test(req.url)) {
          const slug = req.url.split('?')[0].replace(/^\/blog\//, '').replace(/\/+$/, '');
          req.url = `/blog/${slug}.html`;
        }
        next();
      });
    },
    closeBundle() {
      for (const page of generateBlogPages()) {
        const outFile = resolve(outDir, page.relativePath);
        if (fs.existsSync(outFile)) {
          fs.writeFileSync(outFile, fixAssetPaths(fs.readFileSync(outFile, 'utf8')), 'utf8');
        }
      }
    },
  };
}

const blogInputs = Object.fromEntries(
  BLOG_POSTS.map((post) => [`blog-${post.slug}`, resolve(__dirname, `blog/${post.slug}.html`)])
);

// Multi-page build: main single-page site, Booking, Login, Blog listing + 8 static articles.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: './',
    appType: 'mpa',
    plugins: [react(), blogPagesPlugin(), seoHtmlPlugin(env.VITE_GOOGLE_SITE_VERIFICATION)],
    // Development only: forward API calls to the backend (`npm run dev:server`, port 4000) so the pages use relative /api URLs everywhere.
    server: {
      proxy: {
        '/api': 'http://localhost:4000',
        '/reset-password': 'http://localhost:4000',
      },
    },
    build: {
      target: 'es2020',
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          booking: resolve(__dirname, 'booking.html'),
          login: resolve(__dirname, 'login.html'),
          blog: resolve(__dirname, 'blog.html'),
          ...blogInputs,
        },
        output: {
          manualChunks: {
            three: ['three'],
            gsap: ['gsap'],
            react: ['react', 'react-dom'],
          },
        },
      },
    },
  };
});
