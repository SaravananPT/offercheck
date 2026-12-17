// Notifies Bing, Yandex, Seznam, Naver etc. (IndexNow) about new or changed URLs. Free, no account.
// Usage: node scripts/indexnow.mjs [--all]   (default: only pages that went live in the last 24h)
import { readFileSync } from 'node:fs';
const pub = JSON.parse(readFileSync('site/published.json', 'utf8'));
const KEY = process.env.INDEXNOW_KEY || '7f3c9a1e5b2d4c8f9e0a1b2c3d4e5f60';
const base = new URL(pub.urls[0]);
let urls = pub.urls;
if (!process.argv.includes('--all')) {
  const { publishedPages } = await import('./pages-extra.mjs');
  const strategy = JSON.parse(readFileSync('content/strategy.json', 'utf8'));
  const ctx = { BASE_URL: pub.urls[0].replace(/\/$/, ''), LAUNCH_DATE: process.env.LAUNCH_DATE || '2026-12-18', PAGES_PER_DAY: strategy.pagesPerDay };
  const now = publishedPages(ctx, new Date(), strategy).map((p) => p.path);
  const before = new Set(publishedPages(ctx, new Date(Date.now() - 86400000), strategy).map((p) => p.path));
  urls = [`${ctx.BASE_URL}/`, ...now.filter((p) => !before.has(p)).map((p) => `${ctx.BASE_URL}/${p}`)];
}
const body = { host: base.host, key: KEY, keyLocation: `${pub.urls[0].replace(/\/$/, '')}/${KEY}.txt`, urlList: urls.slice(0, 10000) };
const res = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) });
console.log(`IndexNow: submitted ${urls.length} URLs → HTTP ${res.status}`);
if (res.status >= 400 && res.status !== 422) process.exitCode = 1;
