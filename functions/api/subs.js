// Cloudflare Pages Function: GET /api/subs
// Returns the live Cyber Guard subscriber count from the YouTube Data API.
// Set the secret YT_API_KEY in Cloudflare Pages → Settings → Variables and Secrets.
//
// Hardening:
// - One cache entry for everyone (query strings are ignored), so floods of
//   requests can't burn the YouTube API quota or reach Google at all.
// - The API key stays on the server; it is never logged or sent to the browser.
// - Google gets 5 seconds, and only clean numbers are passed on.
// - Only GET and HEAD are answered; everything else gets 405.
const CHANNEL_ID = 'UC3QACHI7e7aTDWmM0jwXeHw';

const SECURITY = {
  'x-content-type-options': 'nosniff',
  'x-robots-tag': 'noindex',
  'cross-origin-resource-policy': 'same-origin',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
  'referrer-policy': 'no-referrer',
};

const json = (body, status, maxAge) => new Response(JSON.stringify(body), {
  status,
  headers: { ...SECURITY, 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${maxAge}` },
});

const count = (v) => {
  const n = Number(v);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
};

async function handleGet({ env, request, waitUntil }) {
  const cache = caches.default;
  const cacheKey = new Request(new URL('/api/subs', request.url).toString(), { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  if (!env.YT_API_KEY) return json({ error: 'not configured' }, 503, 60);
  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/channels');
    url.search = new URLSearchParams({ part: 'statistics', id: CHANNEL_ID, key: env.YT_API_KEY }).toString();
    const r = await fetch(url, { signal: AbortSignal.timeout(5000), headers: { accept: 'application/json' } });
    if (!r.ok) return json({ error: 'unavailable' }, 502, 60);
    const data = await r.json();
    const s = data && Array.isArray(data.items) && data.items[0] && data.items[0].statistics;
    if (!s || s.hiddenSubscriberCount) return json({ error: 'unavailable' }, 502, 60);
    const subscribers = count(s.subscriberCount);
    if (subscribers === null) return json({ error: 'unavailable' }, 502, 60);
    const res = json({ subscribers, views: count(s.viewCount), videos: count(s.videoCount), at: new Date().toISOString() }, 200, 3600);
    waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  } catch (e) {
    return json({ error: 'fetch failed' }, 502, 60);
  }
}

export async function onRequest(ctx) {
  const method = ctx.request.method;
  if (method === 'GET') return handleGet(ctx);
  if (method === 'HEAD') {
    const res = await handleGet(ctx);
    return new Response(null, { status: res.status, headers: res.headers });
  }
  return new Response('Method not allowed', { status: 405, headers: { ...SECURITY, allow: 'GET, HEAD', 'content-type': 'text/plain; charset=utf-8' } });
}
