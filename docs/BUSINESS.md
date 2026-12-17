# OfferCheck: business case

## The opportunity (why this, why now)
- **Pain:** Indian salaried job switchers compare offers by CTC, but CTC hides employer PF, gratuity (paid only after ~5 yrs), insurance, and variable pay that may pay out at 60–80%. A higher CTC can pay *less* monthly. Then they negotiate blind.
- **Timing (2026):** two rule changes create a spike in confusion:
  1. **Income-tax Act, 2025** took effect 1 Apr 2026 (slabs unchanged by Budget 2026; ₹12L rebate, ₹75k std deduction).
  2. **New Labour Codes**: wages must be ≥50% of pay, which raises PF and gratuity and lowers in-hand at the same CTC. Most people haven't adjusted.
- **Demand signal:** "CTC to in-hand calculator" is a crowded, high-volume query. Dozens of calculators exist (Jupiter, greytHR, salaryinhand.in, fincalculator, etc.). That proves search demand. But they're single-salary calculators. **None we found focuses on side-by-side offer comparison with joining bonus, variable payout risk and ESOPs, plus a negotiation plan.** That's the wedge.
- **Who pays:** people who are about to accept an offer are in the highest-intent money moment of their year. A ₹2–5L hike is at stake, so ₹299 is an easy buy if it gets them ₹50k more.

## Validation status (honest)
- Desk research only: competitor scan + rule verification. **No customer interviews, no traffic, no sales yet.** The product shipped on 2026-12-18.
- Next validation milestones: 500 visitors, 25 waitlist sign-ups (GitHub issues), first 10 paid sales once checkout is live.

## Product
| Tier | Price | What |
|---|---|---|
| Free | ₹0 | Offer comparison, in-hand calculator, target-CTC, negotiation planner + 3 scripts, share links, PDF export, SEO pages |
| Offer Review Pack | ₹299 one-time | 12 scripts, red-flag checklist, HR-call one-pager, FY rules sheet (built: `~/offercheck-private/`) |
| *Later:* Offer Review (human/AI-assisted) | ₹999–2,499 | Async review of your actual offer letter |
| *Later:* OfferCheck for Teams | ₹4,999+/mo | Recruiters/HR embed a "your real in-hand" widget in offer letters, which cuts offer declines and renegotiation |

## Acquisition (organic, no spam)
1. **Programmatic SEO**: 50 `/ctc/<n>-lpa/` pages are live. Expand to "X LPA in <city>", "<company> offer in-hand" (only with public data), "old vs new regime at X LPA".
2. **Share-loop**: comparisons travel by share link to friends, spouses and WhatsApp groups ("which one should I take?").
3. **Founder-led community posts** (see LAUNCH_KIT.md): r/developersIndia, r/IndianWorkplace, r/personalfinanceindia, LinkedIn, Twitter/X. Post them yourself, follow each community's self-promotion rules, and lead with value, not links.
4. **Open source**: the tax engine is MIT on GitHub. Developers star it and link it. The engine needs a yearly update after each Budget.
5. **Partnerships (later)**: placement cells, bootcamps, career coaches (affiliate 30%).

## Unit economics
- Hosting ₹0 (GitHub Pages). Payment fees ~2–3% (Razorpay) or ~10% (Gumroad).
- ₹299 × 2% conversion from offer-comparison users. At 50k monthly users that's ≈ ₹3L/month.

## Realistic road to $1M (~₹8.5 Cr) cumulative revenue
B2C alone at ₹299 would need ~2.8 lakh sales, which isn't realistic on its own. The path combines B2C with B2B:
| Stage | Timeframe | Goal | Revenue run-rate |
|---|---|---|---|
| 0. Launch | Week 1 | Checkout live, 3 community posts, Search Console | ₹0 → first sale |
| 1. SEO foothold | Months 1–3 | 200 pages indexed, 20k visits/mo, 1–2% buy | ₹50k–1L/mo |
| 2. Review service | Months 3–6 | ₹999+ offer reviews (AI-drafted, human-checked) | ₹2–4L/mo |
| 3. B2B pilot | Months 6–12 | 5 recruiting firms/startups on ₹5k–25k/mo widget | ₹5–10L/mo |
| 4. Scale | Months 12–24 | 100 B2B accounts + B2C | ₹40–70L/mo → ~$1M ARR |

Kill criteria: if month-3 SEO traffic < 3k/mo **and** <5 paid sales, pivot the engine into the B2B recruiter widget only.
