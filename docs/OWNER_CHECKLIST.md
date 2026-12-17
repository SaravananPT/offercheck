# Owner checklist: the one-time steps only you can do

Everything else runs on its own (see "What runs without you"). These steps need your identity, KYC or a login, so I can't do them for you. Each one takes 2–10 minutes and is done **once**. After each step, the command shown switches the feature on.

> Commands run from any terminal where `gh` is logged in. Nothing here costs money.

| # | Step | Unlocks | Time |
|---|---|---|---|
| 1 | **Gumroad** account → new product "OfferCheck Offer Review Pack", ₹299, upload `~/offercheck-private/OfferCheck-Offer-Review-Pack.pdf`. Payout setup needs PAN/bank (Gumroad's own KYC). | **Revenue.** Automatic checkout, PDF delivery, receipts and refunds. Waitlist is auto-notified. | 10 min |
| | `gh variable set PRO_URL -R SaravananPT/offercheck --body "https://<you>.gumroad.com/l/<product>"` | | |
| | Gumroad → Settings → Advanced → create application → access token: `gh secret set GUMROAD_TOKEN -R SaravananPT/offercheck` (paste when prompted) | Sales appear in the weekly report | 2 min |
| 2 | **GoatCounter** (free, cookie-free analytics): sign up at goatcounter.com with code `offercheck`. Then Settings → API → token with "read statistics". | Traffic data, so the optimizer can make decisions | 3 min |
| | `gh variable set GOATCOUNTER_CODE -R SaravananPT/offercheck --body offercheck` and `gh secret set GOATCOUNTER_TOKEN -R SaravananPT/offercheck` | | |
| 3 | **Custom domain** (needed for AdSense). Run `npx wrangler login` once, or use the Cloudflare dashboard. Add DNS `CNAME offercheck → saravananpt.github.io` on maydec.in. Then: | AdSense eligibility, better SEO | 5 min |
| | `gh api -X PUT repos/SaravananPT/offercheck/pages -f cname=offercheck.maydec.in` and `gh variable set BASE_URL -R SaravananPT/offercheck --body https://offercheck.maydec.in` | | |
| 4 | **Google Search Console**: add the property, verify via the Cloudflare DNS TXT record, submit `/sitemap.xml`. | Google indexing (Bing/Yandex are already pinged automatically via IndexNow) | 5 min |
| 5 | **AdSense** (after step 3, once ~30+ pages are indexed): apply with PAN/address. When approved: `gh variable set ADSENSE_CLIENT -R SaravananPT/offercheck --body ca-pub-XXXXXXXX` | Auto Ads on every page, plus ads.txt generated automatically | 10 min + Google review |
| 6 | **Affiliate** (optional): join an Indian aggregator such as Cuelinks or EarnKaro (PAN needed). Pick 2–3 relevant offers (tax filing, health insurance for 80D, NPS). | Affiliate box on every SEO page, disclosed and marked rel=sponsored | 10 min |
| | `gh variable set AFFILIATES_JSON -R SaravananPT/offercheck --body '[{"label":"File ITR online","url":"https://...","blurb":"..."}]'` | | |
| 7 | **Notifications**: make sure GitHub emails you about issues on this repo (Watch → All activity, or at least Issues). | You hear about incidents, weekly reports and sales | 1 min |

After any `gh variable set`, the next daily build (07:00 IST) picks it up. To apply it right away: `gh workflow run build-deploy -R SaravananPT/offercheck`.

## What runs without you
| Schedule | Workflow | Does |
|---|---|---|
| Every push + daily 07:00 IST | `build-deploy` | Tests → build → deploy. Publishes the next **4 new SEO pages/day** (120 queued: city × CTC, old-vs-new regime break-even). Pings Bing/Yandex via IndexNow. |
| Every 6 h | `ops-monitor` | Checks the live site, JS syntax, a tax-engine regression and random pages. Opens an incident issue if broken and closes it when it recovers. |
| On new issue + daily | `waitlist-automation` | Auto-replies to sign-ups and support questions. When `PRO_URL` is set, sends each waitlisted person the buy link exactly once. |
| Mondays | `weekly-optimize-report` | Collects traffic and sales. Pauses page families that underperform after 45 days and speeds up the drip when traffic grows. Commits the changes and posts a report issue. |
| 2 Feb yearly | `budget-watch` | Reminder issue to re-verify tax rules after the Union Budget. This is the one recurring human task, about 30 min a year. |

## Honest expectations
- Revenue is ₹0 until step 1 is done. Traffic is near zero for the first 4–8 weeks while search engines index the pages. That's normal for SEO.
- Google AdSense pays roughly ₹50–250 per 1,000 Indian finance pageviews. The ₹299 pack is the main revenue lever early on.
- Optional "AI operator" upgrade: a weekly Claude scheduled task (`/schedule`) can read the weekly report issue and ship improvements, such as new page families and copy tests. It uses your Claude plan quota, so I didn't turn it on.
