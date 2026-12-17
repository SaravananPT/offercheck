# Status: 2026-12-18

## Model (pivoted after owner feedback)
An **autonomous SEO money site**. GitHub Actions acts as the operator: it publishes content on a drip, pings search engines, monitors, converts the waitlist, reports and optimizes. You are the owner, not the operator. Revenue streams: ₹299 digital pack (automatic delivery via Gumroad), AdSense Auto Ads, disclosed affiliate links. Each switches on with a single repo variable.

**Why this model over faceless IG/YouTube:** zero budget plus no daily involvement rules out paid ads and manual posting. IG/YouTube automated publishing needs your accounts, Meta app review and YouTube API audit (unaudited apps can only upload *private* videos), and mass-generated AI channels risk demonetization under "inauthentic/reused content" rules. Search is the only free acquisition channel a bot can legitimately run end to end. Calculator pages with real computed numbers are the kind of scaled content search engines reward, unlike AI filler.

## Live
- App: https://saravananpt.github.io/offercheck/ · Repo: https://github.com/SaravananPT/offercheck
- ~57 pages on day 1, growing by 4 pages/day to ~177 (queue: 99 city pages + 21 regime pages).

## Done
- Tested tax engine (18 tests incl. build + drip schedule), offer comparison app, negotiation planner, 50 CTC pages
- Drip publisher, IndexNow pings, monitor with incident issues, waitlist auto-responder and launch notifier, weekly metrics + rule-based optimizer + report, Budget reminder
- Paid product written: `~/offercheck-private/OfferCheck-Offer-Review-Pack.pdf` (kept private)

## Traction / revenue
None yet. 0 users, 0 sign-ups, ₹0. Nothing was posted anywhere on your behalf.

## Blockers
All consolidated in **docs/OWNER_CHECKLIST.md**: Gumroad (revenue), GoatCounter (analytics), custom domain + Search Console + AdSense, affiliates.

## Known limitations
- Waitlist uses GitHub issues (only reachable by GitHub users). The real funnel is the Gumroad buy button once step 1 is done.
- Professional tax approximated per state. Perquisites and other income not modelled.
- GitHub disables cron in public repos after 60 days without commits. The weekly job commits metrics, which prevents this.
