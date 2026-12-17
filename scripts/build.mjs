// Builds the static site into ./site: app + one SEO page per CTC + sitemap.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { computeSalary, inr, RULES } from '../src/tax.js';
import { publishedPages, allExtraPages } from './pages-extra.mjs';

const BASE_URL = process.env.BASE_URL || 'https://saravananpt.github.io/offercheck';
const REPO_URL = process.env.REPO_URL || 'https://github.com/SaravananPT/offercheck';
const PRO_URL = process.env.PRO_URL || ''; // e.g. a Razorpay Payment Page / Gumroad link once the owner creates one
const WAITLIST_URL = process.env.WAITLIST_URL || `${REPO_URL}/issues/new?template=pro-early-access.md&title=Pro+early+access`;
const YEAR = RULES.year;
// Monetization + analytics switch on when the owner sets these (GitHub repo variables). All optional.
const ADSENSE_CLIENT = process.env.ADSENSE_CLIENT || '';       // ca-pub-XXXXXXXXXXXXXXXX → Google Auto Ads
const GOATCOUNTER_CODE = process.env.GOATCOUNTER_CODE || '';   // e.g. "offercheck" → offercheck.goatcounter.com
const AFFILIATES = JSON.parse(process.env.AFFILIATES_JSON || '[]'); // [{label,url,blurb}]
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || '7f3c9a1e5b2d4c8f9e0a1b2c3d4e5f60';
const LAUNCH_DATE = process.env.LAUNCH_DATE || '2026-12-18';
const STRATEGY = JSON.parse(readFileSync('content/strategy.json', 'utf8'));
const PAGES_PER_DAY = +(process.env.PAGES_PER_DAY || STRATEGY.pagesPerDay || 4);
const HEAD_EXTRA = [
  ADSENSE_CLIENT && `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}" crossorigin="anonymous"></script>`,
  GOATCOUNTER_CODE && `<script data-goatcounter="https://${GOATCOUNTER_CODE}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>`,
].filter(Boolean).join('\n');
const AFF_BOX = AFFILIATES.length ? `<section class="card"><h2>Useful next steps</h2><ul>${AFFILIATES.map((a) => `<li><a href="${a.url}" rel="sponsored nofollow noopener" target="_blank">${a.label}</a>: ${a.blurb || ''}</li>`).join('')}</ul><p class="fine">Some links are affiliate links. We may earn a commission at no cost to you.</p></section>` : '';
const OUT = 'site';

const fill = (s) => s.replace('</head>', `${HEAD_EXTRA}\n</head>`).replaceAll('{{BASE_URL}}', BASE_URL).replaceAll('{{REPO_URL}}', REPO_URL).replaceAll('{{YEAR}}', YEAR);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const f of ['app.js', 'style.css']) cpSync(`web/${f}`, `${OUT}/${f}`);
cpSync('src/tax.js', `${OUT}/tax.js`);
if (existsSync('web/og.png')) cpSync('web/og.png', `${OUT}/og.png`);
writeFileSync(`${OUT}/index.html`, fill(readFileSync('web/index.html', 'utf8')));
writeFileSync(`${OUT}/config.js`, `// Generated at build time. No secrets here.
export const CONFIG = {
  proUrl: ${JSON.stringify(PRO_URL)},
  waitlistUrl: ${JSON.stringify(WAITLIST_URL)},
  // Plug in privacy-friendly analytics here (e.g. GoatCounter / Cloudflare Web Analytics). No-op by default.
  track: (name, props) => { if (window.goatcounter?.count) window.goatcounter.count({ path: 'event/' + name, event: true }); },
};
`);
writeFileSync(`${OUT}/favicon.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0f7b5f"/><text x="32" y="45" font-size="38" text-anchor="middle" fill="#fff" font-family="Arial" font-weight="700">₹</text></svg>`);
writeFileSync(`${OUT}/.nojekyll`, '');

// ---------- privacy ----------
const shell = (title, desc, path, body) => `<!DOCTYPE html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${BASE_URL}/${path}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:image" content="${BASE_URL}/og.png">
<link rel="icon" href="${'../'.repeat(path.split('/').filter(Boolean).length - (path.endsWith('/') ? 0 : 1))}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${'../'.repeat(path.split('/').filter(Boolean).length - (path.endsWith('/') ? 0 : 1))}style.css">${HEAD_EXTRA}</head>
<body><header class="top"><a class="brand" href="${BASE_URL}/"><span class="logo">₹</span>OfferCheck</a><nav><a href="${BASE_URL}/#compare">Compare offers</a><a href="${BASE_URL}/ctc/">In-hand by CTC</a><a href="${BASE_URL}/#negotiate">Negotiate</a></nav></header>
<main class="seo">${body}${path.includes('/') && !path.startsWith('privacy') ? AFF_BOX : ''}</main><footer><p>OfferCheck · <a href="${REPO_URL}">Open source</a> · Estimates only, not tax advice. ${YEAR} rules.</p></footer></body></html>`;

writeFileSync(`${OUT}/privacy.html`, shell('Privacy — OfferCheck', 'OfferCheck runs entirely in your browser.', 'privacy.html', `<section class="card"><h1>Privacy</h1>
<p>Every OfferCheck calculation runs in your browser. Salary figures are never sent to or stored on any server we run. We don't have one.</p>
<p>When you use “Copy share link”, your numbers are encoded in the part of the link after <code>#</code>. Browsers don't send that part to the web host. Anyone you share the link with can see the numbers.</p>
<p>Hosting is on GitHub Pages, which may keep standard access logs (IP address, user agent) under GitHub's own privacy policy. If we add analytics later, it will be cookie-free and count page views only, never salary values.</p></section>`));

// ---------- CTC SEO pages ----------
const lakhs = [];
for (let l = 3; l <= 30; l++) lakhs.push(l);
for (let l = 32; l <= 50; l += 2) lakhs.push(l);
for (let l = 55; l <= 100; l += 5) lakhs.push(l);
const slug = (l) => (l === 100 ? '1-crore' : `${l}-lpa`);
const label = (l) => (l === 100 ? '₹1 Crore' : `₹${l} LPA`);

mkdirSync(`${OUT}/ctc`, { recursive: true });
const urls = ['', 'ctc/', 'privacy.html'];
lakhs.forEach((l, i) => {
  const ctc = l * 100000;
  const r = computeSalary({ ctc });
  const rCap = computeSalary({ ctc, pfMode: 'capped' });
  const rVar = computeSalary({ ctc, variable: ctc * 0.1 });
  const rOld = computeSalary({ ctc, rentMonthly: Math.round(ctc / 12 * 0.2 / 1000) * 1000, extra80C: 50000, ded80D: 25000 });
  const title = `${label(l)} in-hand salary ${YEAR}: ${inr(r.monthlyInHand)}/month`;
  const desc = `${label(l)} CTC gives about ${inr(r.monthlyInHand)} per month in hand under the new regime (${YEAR}). Full breakdown: PF, gratuity, tax, old vs new regime.`;
  const prev = lakhs[i - 1], next = lakhs[i + 1];
  const row = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  const body = `<section class="card"><p class="eyebrow">${YEAR} · Income-tax Act, 2025</p>
<h1>${label(l)} CTC: in-hand salary is about ${inr(r.monthlyInHand)} a month</h1>
<p class="lede">At a CTC of ${inr(ctc)} with a 50% basic, 12% PF and gratuity inside CTC, your take-home is <b>${inr(r.monthlyInHand)}/month</b> (${inr(r.annualInHand)}/year) under the ${r.best} tax regime. Income tax comes to <b>${inr(r.tax)}</b> a year, an effective rate of ${(r.effectiveTaxRate * 100).toFixed(1)}%.</p>
<p><a class="btn" href="${BASE_URL}/#compare">Comparing two offers? Check them side by side →</a></p></section>
<section class="card"><h2>Breakdown</h2><div class="tablewrap"><table>
${row('Annual CTC', inr(ctc))}${row('Basic salary (50% of CTC)', inr(r.basic))}${row('Employer PF (12% of basic)', inr(r.employerPF))}${row('Gratuity (4.81% of basic, paid after ~5 yrs)', inr(r.gratuity))}
${row('Gross cash salary', inr(r.grossCash))}${row('Your PF deduction', inr(r.employeePF))}${row('Professional tax (Karnataka)', inr(r.professionalTax))}
${row('Income tax, new regime', inr(r.newRegime.total))}${row('Income tax, old regime (no extra deductions)', inr(r.oldRegime.total))}
${row('<b>Monthly in-hand</b>', `<b>${inr(r.monthlyInHand)}</b>`)}${row('PF savings you own per year', inr(r.retirementSavings))}
</table></div></section>
<section class="card"><h2>How the same ${label(l)} changes with salary structure</h2><div class="tablewrap"><table>
<tr><th>Structure</th><th>Monthly in-hand</th></tr>
${row('Standard (above)', inr(r.monthlyInHand))}
${row('PF capped at ₹1,800/month', inr(rCap.monthlyInHand))}
${row('10% of CTC as variable (fixed pay only)', inr(rVar.monthlyInHand))}
${row(`Old regime with HRA (rent ${inr(Math.round(ctc / 12 * 0.2 / 1000) * 1000)}/mo) + ₹50k 80C + ₹25k 80D`, `${inr(rOld.monthlyInHand)} (${rOld.best} regime is better)`)}
</table></div>
<p class="fine">Professional tax is assumed for Karnataka. Your payslip may differ depending on how your employer structures salary, perquisites and other income.</p></section>
<section class="card"><h2>Negotiating a ${label(l)} offer?</h2><p>A ${label(l)} offer with a big variable or a capped PF can pay more, or less, each month than a slightly lower CTC. Add both offers to <a href="${BASE_URL}/#compare">OfferCheck</a> to see the real monthly difference. The <a href="${BASE_URL}/#negotiate">negotiation planner</a> then gives you an opening number and an email you can send.</p>
<p>${prev ? `<a href="../${slug(prev)}/">← ${label(prev)}</a>` : ''} ${next ? ` · <a href="../${slug(next)}/">${label(next)} →</a>` : ''} · <a href="../">All CTCs</a></p></section>`;
  mkdirSync(`${OUT}/ctc/${slug(l)}`, { recursive: true });
  writeFileSync(`${OUT}/ctc/${slug(l)}/index.html`, shell(title, desc, `ctc/${slug(l)}/`, body));
  urls.push(`ctc/${slug(l)}/`);
});

const indexRows = lakhs.map((l) => { const r = computeSalary({ ctc: l * 1e5 }); return `<tr><td><a href="${slug(l)}/">${label(l)}</a></td><td>${inr(r.monthlyInHand)}</td><td>${inr(r.tax)}</td></tr>`; }).join('');
writeFileSync(`${OUT}/ctc/index.html`, shell(`CTC to in-hand salary table ${YEAR}: every CTC from ₹3L to ₹1Cr`, `Monthly in-hand salary for every CTC from ₹3 LPA to ₹1 Crore under ${YEAR} tax rules.`, 'ctc/',
  `<section class="card"><h1>In-hand salary for every CTC, ${YEAR}</h1><p class="muted">New tax regime, 50% basic, 12% PF, gratuity inside CTC, Karnataka professional tax. To use your own structure, try the <a href="${BASE_URL}/#calc">calculator</a>.</p>
<div class="tablewrap"><table><tr><th>CTC</th><th>Monthly in-hand</th><th>Income tax / yr</th></tr>${indexRows}</table></div></section>`));

// ---------- drip-published page families ----------
const ctx = { BASE_URL, LAUNCH_DATE, PAGES_PER_DAY };
const live = publishedPages(ctx, process.env.PAUSED_AT ? new Date(process.env.PAUSED_AT + 'T00:00:00Z') : new Date(), STRATEGY); // controller can freeze growth
for (const pg of live) {
  mkdirSync(`${OUT}/${pg.path}`, { recursive: true });
  writeFileSync(`${OUT}/${pg.path}index.html`, shell(pg.title, pg.desc, pg.path, pg.body));
  urls.push(pg.path);
}
for (const fam of ['regime', 'city']) {
  const items = live.filter((p) => p.path.startsWith(fam + '/'));
  if (!items.length) continue;
  const h = fam === 'regime' ? `Old vs new regime by salary, ${YEAR}` : `In-hand salary by city, ${YEAR}`;
  writeFileSync(`${OUT}/${fam}/index.html`, shell(h, h, `${fam}/`, `<section class="card"><h1>${h}</h1><ul>${items.map((p) => `<li><a href="${BASE_URL}/${p.path}">${p.title}</a></li>`).join('')}</ul></section>`));
  urls.push(`${fam}/`);
}
writeFileSync(`${OUT}/published.json`, JSON.stringify({ built: new Date().toISOString(), total: urls.length, dripLive: live.length, dripTotal: allExtraPages(ctx).length, urls: urls.map((u) => `${BASE_URL}/${u}`) }, null, 1));
writeFileSync(`${OUT}/${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);
if (ADSENSE_CLIENT) writeFileSync(`${OUT}/ads.txt`, `google.com, ${ADSENSE_CLIENT.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);

const today = new Date().toISOString().slice(0, 10);
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${BASE_URL}/${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${BASE_URL}/sitemap.xml\n`);
writeFileSync(`${OUT}/404.html`, shell('Not found — OfferCheck', 'Page not found', '404.html', `<section class="card"><h1>Page not found</h1><p><a href="${BASE_URL}/">Go to OfferCheck →</a></p></section>`));
console.log(`Built ${urls.length} pages → ${OUT}/ (base ${BASE_URL})`);
