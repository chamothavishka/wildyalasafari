/**
 * Zero-config production build using esbuild (an alternative to `vite build`).
 *
 *   node scripts/build.mjs          → builds to ./dist
 *   node scripts/build.mjs --serve  → builds, then serves ./dist on http://localhost:5173
 *
 * Produces the same multi-page output as Vite: index.html (single-page site),
 * booking.html, login.html, blog.html and blog/<slug>.html, with code-splitting.
 */
import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile, readdir, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateBlogPages, writeBlogSourceFiles } from './generate-blog.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
const pages = [
  { html: 'index.html', entry: 'src/main.jsx', name: 'main' },
  { html: 'booking.html', entry: 'src/booking.jsx', name: 'booking' },
  { html: 'login.html', entry: 'src/login.jsx', name: 'login' },
  { html: 'blog.html', entry: 'src/blogPage.js', name: 'blogPage', isBlogEntry: true },
];

writeBlogSourceFiles();
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(join(root, 'public'), out, { recursive: true });

const result = await build({
  absWorkingDir: root,
  entryPoints: Object.fromEntries(pages.map((p) => [p.name, p.entry])),
  bundle: true,
  splitting: true,
  format: 'esm',
  outdir: join(out, 'assets'),
  entryNames: '[name]-[hash]',
  chunkNames: 'chunk-[hash]',
  assetNames: '[name]-[hash]',
  minify: true,
  sourcemap: false,
  target: ['es2020', 'chrome100', 'safari15', 'firefox100'],
  jsx: 'automatic',
  loader: { '.js': 'jsx', '.woff2': 'file', '.webp': 'file', '.png': 'file' },
  define: {
    'process.env.NODE_ENV': '"production"',
    'import.meta.env': JSON.stringify({
      DEV: false,
      PROD: true,
      MODE: 'production',
      BASE_URL: './',
      VITE_AUTH_LOGIN_URL: process.env.VITE_AUTH_LOGIN_URL || '',
      VITE_AUTH_RESET_URL: process.env.VITE_AUTH_RESET_URL || '',
      VITE_API_BASE_URL: process.env.VITE_API_BASE_URL || '',
      VITE_GA_MEASUREMENT_ID: process.env.VITE_GA_MEASUREMENT_ID || '',
      VITE_GA4_MEASUREMENT_ID: process.env.VITE_GA4_MEASUREMENT_ID || '',
      VITE_GOOGLE_SITE_VERIFICATION: process.env.VITE_GOOGLE_SITE_VERIFICATION || '',
    }),
  },
  metafile: true,
  legalComments: 'none',
  logLevel: 'warning',
});

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const gscToken = String(process.env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();
const gscMeta = gscToken ? `<meta name="google-site-verification" content="${escapeAttr(gscToken)}" />\n    ` : '';

const injectAssets = (html, jsFile, cssFile, isRootIndex = false) => {
  const scriptTag = `<script type="module" src="/${jsFile}"></script>`;
  const stylesTag = cssFile ? `<link rel="stylesheet" href="/${cssFile}" />\n  ` : '';
  let next = html.replace(/<script type="module" src="[^"]*src\/(?:main|booking|login|blogPage)\.(?:jsx|js)"><\/script>/, scriptTag);
  if (!next.includes(scriptTag)) {
    next = next.replace('</body>', `  ${scriptTag}\n  </body>`);
  }
  next = next.replace('</head>', `  ${stylesTag}${gscMeta && isRootIndex ? gscMeta : ''}</head>`);
  return next;
};

// Map each entry to its generated JS + CSS files.
const outputs = result.metafile.outputs;
for (const page of pages) {
  const [jsFile, meta] = Object.entries(outputs).find(([, m]) => m.entryPoint === page.entry) || [];
  if (!jsFile) throw new Error(`No output for ${page.entry}`);
  const relJs = jsFile.slice(jsFile.indexOf('dist/') + 5);
  const relCss = meta.cssBundle ? meta.cssBundle.slice(meta.cssBundle.indexOf('dist/') + 5) : null;

  if (page.isBlogEntry) {
    for (const blogPage of generateBlogPages()) {
      const html = injectAssets(blogPage.html, relJs, relCss, false);
      const dest = join(out, blogPage.relativePath);
      await mkdir(dirname(dest), { recursive: true });
      await writeFile(dest, html);
    }
    continue;
  }

  const html = injectAssets(await readFile(join(root, page.html), 'utf8'), relJs, relCss, page.html === 'index.html');
  await writeFile(join(out, page.html), html);
}

const size = async (dir) => {
  let total = 0;
  for (const f of await readdir(dir)) {
    const s = await stat(join(dir, f));
    total += s.isDirectory() ? await size(join(dir, f)) : s.size;
  }
  return total;
};
const jsKb = Object.entries(outputs)
  .filter(([f]) => f.endsWith('.js'))
  .map(([f, m]) => `${basename(f)} ${(m.bytes / 1024).toFixed(0)} KB`);
console.log('Built →', jsKb.join(' · '));
console.log(`dist total: ${((await size(out)) / 1024 / 1024).toFixed(1)} MB`);

if (process.argv.includes('--serve')) {
  const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.avif': 'image/avif',
    '.png': 'image/png',
    '.woff2': 'font/woff2',
    '.glb': 'model/gltf-binary',
    '.mp4': 'video/mp4',
    '.svg': 'image/svg+xml',
    '.xml': 'application/xml',
    '.txt': 'text/plain',
  };
  createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p === '/blog' || p === '/blog/') p = '/blog.html';
      else if (p.startsWith('/blog/') && !extname(p)) p = `/blog/${p.slice(6).replace(/\/+$/, '')}.html`;
      else if (p.endsWith('/')) p += 'index.html';
      else if (p === '/booking' || p === '/login') p = `${p}.html`;
      const file = join(out, p);
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  }).listen(5173, () => console.log('Serving dist on http://localhost:5173'));
}
