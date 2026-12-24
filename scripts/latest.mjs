// Before each build: fetch the channel's newest long videos (Shorts excluded)
// and save their thumbnails next to the site, because the page may only load
// images from its own origin. YouTube sometimes refuses build servers, so each
// request is retried, and if YouTube stays unreachable the list already on the
// live site is reused. If that fails too, the copy saved in the repo is kept.
import { writeFile, mkdir, rm } from 'node:fs/promises';


const FEEDS = [
  'https://www.youtube.com/feeds/videos.xml?playlist_id=UULF3QACHI7e7aTDWmM0jwXeHw',
  'https://www.youtube.com/feeds/videos.xml?channel_id=UC3QACHI7e7aTDWmM0jwXeHw',
];
const LIVE = 'https://cyberguard-anil.github.io/cyberguard-website/';
const OUT = new URL('../public/', import.meta.url);
const HEADERS = { 'user-agent': 'Mozilla/5.0 (compatible; cyberguard-site-build)' };
const ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" };
const clean = (t) => t.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, k) => ent[k])
  .split(' | ')[0]
  .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
  .replace(/\s+/g, ' ').trim().slice(0, 120);
const valid = (v) => v && /^[\w-]{11}$/.test(v.id) && typeof v.title === 'string' && v.title && !Number.isNaN(Date.parse(v.date));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(10000) });
      if (res.ok) return res;
      throw new Error(`${res.status} ${url}`);
    } catch (err) {
      if (i >= tries) throw err;
      await sleep(1500 * i);
    }
  }
}

async function fromYouTube() {
  let lastErr;
  for (const feed of FEEDS) {
    try {
      const xml = await (await get(feed)).text();
      const videos = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
        const tag = (t) => (e.match(new RegExp(`<${t}>([^<]*)</${t}>`)) || [])[1] || '';
        return { id: tag('yt:videoId'), title: clean(tag('title')), date: tag('published') };
      });
      // The channel feed includes Shorts; their links say /shorts/.
      const list = videos.filter((v, i) => valid(v) && (feed.includes('playlist_id') || !/\/shorts\//.test(xml.split('<entry>')[i + 1] || ''))).slice(0, 3);
      if (list.length) return { list, thumb: (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
      lastErr = new Error('no videos in feed');
    } catch (err) { lastErr = err; }
  }
  throw lastErr;
}

async function fromLiveSite() {
  const list = (await (await get(LIVE + 'new.json')).json()).filter(valid).slice(0, 3);
  if (!list.length) throw new Error('live list empty');
  return { list, thumb: (id) => `${LIVE}media/new/${id}.jpg` };
}

let source = 'YouTube', data;
try { data = await fromYouTube(); } catch (err) {
  console.warn('YouTube feed failed:', err.message);
  source = 'the live site';
  try { data = await fromLiveSite(); } catch (err2) {
    console.warn('live site list failed, keeping the saved copy:', err2.message);
    process.exit(0);
  }
}
// Download everything first, so a failure never leaves half a list behind.
try {
  const thumbs = [];
  for (const v of data.list) {
    const img = await get(data.thumb(v.id));
    if (!img.headers.get('content-type')?.startsWith('image/jpeg')) throw new Error('thumbnail ' + v.id);
    thumbs.push(Buffer.from(await img.arrayBuffer()));
  }
  await rm(new URL('media/new/', OUT), { recursive: true, force: true });
  await mkdir(new URL('media/new/', OUT), { recursive: true });
  for (const [i, v] of data.list.entries()) await writeFile(new URL(`media/new/${v.id}.jpg`, OUT), thumbs[i]);
  await writeFile(new URL('new.json', OUT), JSON.stringify(data.list));
  console.log(`newest videos (from ${source}):`, data.list.map((v) => v.title).join(' / '));
} catch (err) {
  console.warn('thumbnails failed, keeping the saved copy:', err.message);
}
