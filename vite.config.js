import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

/**
 * Optional Google Search Console HTML verification meta tag injection at build time.
 * Only injects <meta name="google-site-verification" ...> when a real non-empty
 * VITE_GOOGLE_SITE_VERIFICATION value is configured in .env or hosting env vars.
 */
function seoHtmlPlugin(verificationCode) {
  const token = String(verificationCode || '').trim();
  return {
    name: 'wild-yala-seo-html',
    transformIndexHtml(html, ctx) {
      if (!token || !ctx.path || !ctx.path.endsWith('index.html')) return html;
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

// Multi-page build: the main single-page site plus the separate Booking and Login pages.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: './',
    plugins: [react(), seoHtmlPlugin(env.VITE_GOOGLE_SITE_VERIFICATION)],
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
