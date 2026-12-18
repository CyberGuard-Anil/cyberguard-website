import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// `npm run preview` serves the build with the same security headers as
// public/_headers (the "/*" block), so CSP problems show up before deploying.
function siteHeaders() {
  const headers = {};
  let inAll = false;
  for (const line of readFileSync(new URL('./public/_headers', import.meta.url), 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) { inAll = line.trim() === '/*'; continue; }
    if (!inAll) continue;
    const i = line.indexOf(':');
    headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  delete headers['Strict-Transport-Security'];
  headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace(/;\s*upgrade-insecure-requests/, '');
  return headers;
}

// GitHub Pages can't send custom headers, so the build also puts the
// Content Security Policy and referrer policy into index.html as <meta> tags.
// (frame-ancestors only works as a real header; main.js handles framing instead.)
function securityMeta() {
  const h = siteHeaders();
  const csp = h['Content-Security-Policy'].split(';').map(d => d.trim()).filter(d => d && !d.startsWith('frame-ancestors')).join('; ');
  return {
    name: 'security-meta',
    apply: 'build',
    // placed right after <meta charset> (which must stay in the first 1024 bytes) and before any script or style
    transformIndexHtml: (html) => {
      const esc = (v) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      const tags = `\n  <meta http-equiv="Content-Security-Policy" content="${esc(csp + '; upgrade-insecure-requests')}">`
        + `\n  <meta name="referrer" content="${esc(h['Referrer-Policy'])}">`;
      if (!html.includes('<meta charset="utf-8">')) throw new Error('security-meta: <meta charset="utf-8"> not found in index.html');
      return html.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + tags);
    },
  };
}

export default defineConfig({
  // Relative paths: the same build works at cyberguardhacker.com and at a github.io sub-path.
  base: './',
  plugins: [securityMeta()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 800,
  },
  preview: { headers: siteHeaders() },
});
