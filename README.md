# OfferCheck

**Compare Indian job offers by real monthly in-hand pay, then plan the salary negotiation.** FY 2026-27 rules (Income-tax Act, 2025; Budget 2026 slabs unchanged).

Live: https://saravananpt.github.io/offercheck/

- **Compare offers**: up to 4 offers against your current job. Shows monthly in-hand, year-1 cash (joining bonus), PF/NPS savings, ESOPs, the better tax regime, and the gratuity locked inside CTC.
- **CTC → in-hand**: new vs old regime, HRA, 80C/80D/NPS/home loan, employer NPS, PF modes, professional tax by state.
- **Target CTC**: reverse-solves the CTC needed for a monthly in-hand target.
- **Negotiation planner**: opening ask, target and walk-away line from your own numbers, plus an email, a call script and a leverage script.
- **SEO pages**: `/ctc/<n>-lpa/` for every CTC from ₹3L to ₹1Cr, plus a sitemap.
- **Privacy**: no backend. Share links carry state in the URL fragment, which never reaches the server.

## Develop
```bash
npm test          # tax engine unit tests (node:test, no dependencies)
npm run build     # → site/
npm run serve     # preview site/ locally
```
Zero runtime dependencies. `src/tax.js` is the single source of truth, used by the browser app, the SEO page generator and the tests.

## Deploy
Every push to `main` runs tests, builds, and deploys to GitHub Pages (`.github/workflows/deploy.yml`).
To turn on paid checkout, set the repo variable `PRO_URL` (Settings → Secrets and variables → Actions → Variables) to a Razorpay Payment Page or Gumroad link and re-run the workflow. The Pro button switches from waitlist to "Buy".

See `docs/` for the business plan, launch kit and status.

*Estimates only, not tax or legal advice.*
