# Status: 2026-12-18 (overnight build)

## Live
- **App:** https://saravananpt.github.io/offercheck/
- **Repo:** https://github.com/SaravananPT/offercheck (public, MIT). CI runs tests → build → deploy to Pages on every push to `main`.
- **SEO:** 50 CTC pages (`/ctc/3-lpa/` … `/ctc/1-crore/`) + index + sitemap.xml + robots.txt + OG image.

## Done
- Tax engine `src/tax.js`: FY 2026-27 new + old regime, 87A rebate with marginal relief, surcharge with marginal relief, cess, PF (full/capped/none), gratuity, employer NPS caps, HRA, 80C/80D/80CCD(1B)/home loan, professional tax by state, reverse CTC solver, offer comparison, counter-offer math. **15 unit tests pass.** Spot-checked against public calculators (₹10L CTC → ~₹71k/mo).
- UI: offer comparison (up to 4 + current), verdict, share links (state in URL fragment), print-to-PDF, in-hand calculator, target-CTC, negotiation planner with 3 copyable scripts, pricing, FAQ, privacy page. Tested on desktop + mobile, no console errors.
- Paid product: **Offer Review Pack** written and exported to PDF, kept private outside the repo: `~/offercheck-private/OfferCheck-Offer-Review-Pack.pdf`.
- Docs: BUSINESS.md (validation, model, $1M roadmap), LAUNCH_KIT.md (drafted posts).

## Traction / revenue
**None yet.** No users, no sign-ups, no sales. Nothing was posted on any community because that needs your accounts.

## Blockers needing you (≈30 min total)
1. **Checkout (needs your KYC):** create a Razorpay Payment Page (₹299, deliver the PDF via the thank-you redirect/email) or a Gumroad product (upload the PDF). Then:
   `gh variable set PRO_URL -R SaravananPT/offercheck --body "<your link>" && gh workflow run deploy.yml -R SaravananPT/offercheck`
   The Pro button switches automatically from "Join early-access list" to "Buy for ₹299".
2. **Analytics:** create a free GoatCounter account (cookie-free) and add its script tag to `web/index.html`. `config.js` already sends events (share, add_offer, pro_click, copy_script) to `window.goatcounter`.
3. **Search Console:** verify the site and submit the sitemap.
4. **Cloudflare (optional):** `wrangler login` had expired, so the site is on GitHub Pages instead. A custom domain (e.g. offercheck.maydec.in) can be pointed at Pages later. If you do, rebuild with `BASE_URL` set.
5. **Post the launch drafts** in `docs/LAUNCH_KIT.md` from your own accounts.

## Known limitations
- Professional-tax values are approximate per state. HRA component assumed at min(50% basic, 40% of cash).
- Variable pay is taxed in the same year at the expected payout %. Perquisites and other income are not modelled.
- Waitlist uses public GitHub issues, so the audience is limited to GitHub users. Replace it with a form once analytics/email exist.
- ESOP value is a user input; no valuation logic.

## Next build items
- City pages ("X LPA in Bangalore/Hyderabad/Pune"), "old vs new regime at X LPA" pages
- Email capture (once a provider is chosen) instead of GitHub-issue waitlist
- Offer-letter PDF upload → field extraction (client-side) for the paid tier
- Hindi/Tamil versions of the top SEO pages
