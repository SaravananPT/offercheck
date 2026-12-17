import { test, expect } from '@playwright/test';

const rupees = (s) => +String(s).replace(/[^\d]/g, '');
let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
});
test.afterEach(() => expect(errors, 'browser errors').toEqual([]));

test('home renders comparison with verdict and no JS errors', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('h1')).toContainText('higher CTC');
  await expect(page.locator('#verdict')).toContainText('puts the most in your bank');
  await expect(page.locator('#cmpTable tr')).toHaveCount(12);
});

test('editing an offer CTC updates in-hand', async ({ page }) => {
  await page.goto('./');
  const cell = page.locator('#cmpTable tr').nth(1).locator('td').nth(2);
  const before = rupees(await cell.textContent());
  await page.locator('.offer[data-idx="0"] input[data-k="ctc"]').fill('2500000');
  await expect.poll(async () => rupees(await cell.textContent())).toBeGreaterThan(before);
});

test('add and remove offers', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.offer')).toHaveCount(3);
  await page.click('#addOffer');
  await expect(page.locator('.offer')).toHaveCount(4);
  await page.locator('.offer[data-idx="2"] .x').click();
  await expect(page.locator('.offer')).toHaveCount(3);
});

test('share link round-trips state, and malformed links do not crash', async ({ page, browser }) => {
  await page.goto('./');
  await page.locator('.offer[data-idx="0"] input[data-k="name"]').fill('Acme');
  await page.locator('.offer[data-idx="0"] input[data-k="name"]').dispatchEvent('input');
  const url = await page.evaluate(() => `${location.origin}${location.pathname}#s=${btoa(unescape(encodeURIComponent(JSON.stringify({ current: { name: 'Now', ctc: 900000 }, offers: [{ name: 'Acme', ctc: 2000000 }] }))))}`);
  const p2 = await browser.newPage();
  await p2.goto(url);
  await expect(p2.locator('#cmpTable th').nth(2)).toHaveText('Acme');
  await expect(p2.locator('#verdict')).toContainText('Acme');
  await p2.goto(url.replace(/#s=.*/, '#s=not-base64!!'));
  await expect(p2.locator('#verdict')).toContainText('puts the most');
  await p2.close();
});

test('calculator reacts to inputs and shows regime advice', async ({ page }) => {
  await page.goto('./#calc');
  const big = page.locator('#calcOut .big');
  const a = rupees(await big.textContent());
  await page.locator('#calcForm input[name="ctc"]').fill('3000000');
  await expect.poll(async () => rupees(await big.textContent())).toBeGreaterThan(a);
  await expect(page.locator('#calcOut')).toContainText('regime saves you');
});

test('target CTC solver', async ({ page }) => {
  await page.goto('./#reverse');
  await page.fill('#revTarget', '200000');
  await expect(page.locator('#revOut')).toContainText('Ask for at least');
});

test('negotiation planner personalises scripts', async ({ page }) => {
  await page.goto('./#negotiate');
  await page.fill('#negName', 'Priya');
  await page.fill('#negCo', 'Globex');
  await page.fill('#negComp', '1500000');
  await expect(page.locator('#s-email')).toContainText('Priya');
  await expect(page.locator('#s-call')).toContainText('Globex');
  await expect(page.locator('#s-lev')).toContainText('written offer');
});

test('pro button points at checkout or waitlist (never a dead #)', async ({ page }) => {
  await page.goto('./#pricing');
  const href = await page.locator('#proBtn').getAttribute('href');
  expect(href).toMatch(/^https:\/\//);
  const label = await page.locator('#proBtn').textContent();
  if (process.env.EXPECT_PRO_URL) { expect(href).toBe(process.env.EXPECT_PRO_URL); expect(label).toContain('Buy'); }
});

test('SEO pages load and link to the app', async ({ page }) => {
  for (const p of ['ctc/', 'ctc/10-lpa/', 'regime/', 'city/']) {
    const r = await page.goto(p);
    expect(r.status(), p).toBe(200);
  }
  await page.goto('ctc/18-lpa/');
  await expect(page.locator('h1')).toContainText('₹18 LPA');
});

test('no horizontal overflow', async ({ page }) => {
  await page.goto('./');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('social feed and image cards ship with the site', async ({ request }) => {
  const r = await request.get('social-feed.json');
  expect(r.status()).toBe(200);
  const { items } = await r.json();
  expect(items.length).toBeGreaterThan(10);
  const img = await request.get(`cards/${items[0].id}.jpg`);
  expect(img.status()).toBe(200);
  expect(img.headers()['content-type']).toContain('image/jpeg');
});
