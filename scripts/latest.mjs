// Before each build: fetch the channel's newest long videos (Shorts excluded)
// and save their thumbnails next to the site, because the page may only load
// images from its own origin. If YouTube can't be reached, the section stays hidden.
import { writeFile, mkdir, rm } from 'node:fs/promises';

const FEED = 'https://www.youtube.com/feeds/videos.xml?playlist_id=UULF3QACHI7e7aTDWmM0jwXeHw';
const OUT = new URL('../public/', import.meta.url);
const ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" };
const clean = (t) => t.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, k) => ent[k])
  .split(' | ')[0]
  .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
  .replace(/\s+/g, ' ').trim().slice(0, 120);

try {
  const xml = await (await fetch(FEED, { signal: AbortSignal.timeout(10000) })).text();
  const videos = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 3).map(([, e]) => {
    const get = (tag) => (e.match(new RegExp(`<${tag}>([^<]*)</${tag}>`)) || [])[1] || '';
    return { id: get('yt:videoId'), title: clean(get('title')), date: get('published') };
  }).filter((v) => /^[\w-]{11}$/.test(v.id) && v.title && !Number.isNaN(Date.parse(v.date)));
  if (!videos.length) throw new Error('no videos in feed');
  await rm(new URL('media/new/', OUT), { recursive: true, force: true });
  await mkdir(new URL('media/new/', OUT), { recursive: true });
  for (const v of videos) {
    const img = await fetch(`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, { signal: AbortSignal.timeout(10000) });
    if (!img.ok || !img.headers.get('content-type')?.startsWith('image/jpeg')) throw new Error('thumbnail ' + v.id);
    await writeFile(new URL(`media/new/${v.id}.jpg`, OUT), Buffer.from(await img.arrayBuffer()));
  }
  await writeFile(new URL('new.json', OUT), JSON.stringify(videos));
  console.log('newest videos:', videos.map((v) => v.title).join(' / '));
} catch (err) {
  console.warn('newest videos skipped:', err.message);
}
