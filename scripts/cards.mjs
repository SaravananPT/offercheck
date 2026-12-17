// Renders 1080×1080 JPEG cards for every social-feed item into site/cards/ (Instagram requires JPEG).
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
const { items } = JSON.parse(readFileSync('site/social-feed.json', 'utf8'));
mkdirSync('site/cards', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1080 } });
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
for (const it of items) {
  await page.setContent(`<html><body style="margin:0;width:1080px;height:1080px;display:flex;flex-direction:column;padding:90px;box-sizing:border-box;background:#0f7b5f;color:#fff;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
  <div style="margin-top:auto;font-size:34px;opacity:.85;letter-spacing:.08em;text-transform:uppercase">FY 2026-27 · India</div>
  <div style="font-size:${it.headline.length > 16 ? 92 : 130}px;font-weight:800;line-height:1.05;margin:30px 0">${esc(it.headline)}</div>
  <div style="font-size:${it.sub.length > 40 ? 44 : 56}px;font-weight:600;line-height:1.25">${esc(it.sub)}</div>
  <div style="margin-top:auto;font-size:36px;display:flex;align-items:center;gap:18px"><span style="background:#fff;color:#0f7b5f;border-radius:16px;width:64px;height:64px;display:grid;place-items:center;font-weight:800">₹</span>OfferCheck · free offer & in-hand calculator</div></body></html>`);
  await page.screenshot({ path: `site/cards/${it.id}.jpg`, type: 'jpeg', quality: 88 });
}
await browser.close();
console.log(`rendered ${items.length} cards`);
