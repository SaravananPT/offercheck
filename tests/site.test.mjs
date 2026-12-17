import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

test('browser JS files parse', () => {
  for (const f of ['web/app.js', 'src/tax.js']) execSync(`node --check ${f}`);
});

test('build produces all pages with no unfilled placeholders', () => {
  execSync('node scripts/build.mjs', { stdio: 'pipe' });
  for (const f of ['index.html', 'app.js', 'tax.js', 'config.js', 'sitemap.xml', 'ctc/index.html', 'ctc/10-lpa/index.html', 'ctc/1-crore/index.html', 'privacy.html']) {
    assert.ok(existsSync(`site/${f}`), f);
  }
  const html = readFileSync('site/index.html', 'utf8');
  assert.ok(!html.includes('{{'), 'placeholder left in index.html');
  execSync('node --check site/config.js');
  const sm = readFileSync('site/sitemap.xml', 'utf8');
  const pub = JSON.parse(readFileSync('site/published.json', 'utf8'));
  assert.equal((sm.match(/<loc>/g) || []).length, pub.total);
  assert.ok(pub.dripLive >= 4 && pub.dripTotal > 100);
});

test('drip schedule is monotonic and break-even math is sane', async () => {
  const { publishedPages, breakEvenDeductions } = await import('../scripts/pages-extra.mjs');
  const ctx = { BASE_URL: 'x', LAUNCH_DATE: '2026-12-18', PAGES_PER_DAY: 4 };
  const d1 = publishedPages(ctx, new Date('2026-12-18T12:00:00Z')).length;
  const d5 = publishedPages(ctx, new Date('2026-12-22T12:00:00Z')).length;
  assert.equal(d1, 4); assert.equal(d5, 20);
  assert.equal(breakEvenDeductions(1200000), null); // ≤12.75L: new regime is zero tax, old can never beat it
  const be = breakEvenDeductions(2000000);
  assert.ok(be > 300000 && be < 900000, String(be));
});

test('social feed is factual and links to live pages', async () => {
  const { feedItems } = await import('../scripts/social-feed.mjs');
  const items = feedItems('https://x.test');
  assert.ok(items.length >= 10);
  for (const it of items) {
    assert.ok(it.text.length + it.url.length < 290, `${it.id} too long for Bluesky`);
    assert.match(it.url, /^https:\/\/x\.test\//);
    assert.ok(!/</.test(it.headline), `${it.id} headline uses a comparison symbol`);
  }
});
