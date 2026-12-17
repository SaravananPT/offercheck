// Builds site/social-feed.json: one factual post per item, each with a 1080×1080 JPEG card (rendered by scripts/cards.mjs).
// Facts come only from src/tax.js. Hashtags are minimal. Nothing promotional beyond a link to the free tool.
import { writeFileSync, mkdirSync } from 'node:fs';
import { computeSalary, inr, RULES } from '../src/tax.js';
import { breakEvenDeductions } from './pages-extra.mjs';

export function feedItems(BASE_URL) {
  const items = [];
  items.push({ id: 'zero-tax-1275', headline: '₹12.75 lakh', sub: 'salary = ₹0 income tax', text: `In ${RULES.year}, a salary up to ₹12.75 lakh pays zero income tax under the new regime (₹75k standard deduction + 87A rebate up to ₹12L). Just above it, marginal relief applies. Check your number:`, url: `${BASE_URL}/ctc/13-lpa/` });
  const a = computeSalary({ ctc: 1400000, variable: 200000 }), b = computeSalary({ ctc: 1550000, variable: 400000, variablePayoutPct: 70 });
  items.push({ id: 'higher-ctc-less-pay', headline: 'Higher CTC, lower pay', sub: `${inr(b.ctc, { compact: true })} offer: ${inr(b.monthlyInHand)}/mo · ${inr(a.ctc, { compact: true })} offer: ${inr(a.monthlyInHand)}/mo (variable paid at 70% vs 100%)`, text: `A ${inr(b.ctc, { compact: true })} offer with ₹4L variable at 70% payout gives ${inr(b.monthlyInHand)}/month. A ${inr(a.ctc, { compact: true })} offer with ₹2L variable gives ${inr(a.monthlyInHand)}/month. Compare offers by in-hand, not CTC:`, url: `${BASE_URL}/#compare` });
  const lakhs = [6, 8, 10, 12, 15, 18, 20, 25, 30, 40, 50];
  const regime = [15, 18, 20, 25, 30];
  lakhs.forEach((l, i) => {
    const r = computeSalary({ ctc: l * 1e5 });
    items.push({ id: `ctc-${l}`, headline: `₹${l} LPA`, sub: `≈ ${inr(r.monthlyInHand)}/month in hand`, text: `₹${l} LPA CTC → about ${inr(r.monthlyInHand)}/month in hand in ${RULES.year} (new regime, 50% basic, 12% PF). Income tax ${inr(r.tax)}/yr. Full breakdown:`, url: `${BASE_URL}/ctc/${l}-lpa/` });
    const rl = regime[i];
    if (rl) {
      const g = computeSalary({ ctc: rl * 1e5 }); const be = breakEvenDeductions(g.grossCash);
      if (be) items.push({ id: `regime-${rl}`, headline: `Old regime at ₹${rl} LPA?`, sub: `needs > ${inr(be)} deductions`, text: `At ₹${rl} LPA, the old tax regime only beats the new one if your deductions (HRA, 80C, 80D, home loan…) exceed ${inr(be)}/yr. Most people's don't. Details:`, url: `${BASE_URL}/regime/${rl}-lpa/` });
    }
  });
  return items.map((it) => ({ ...it, image: `${BASE_URL}/cards/${it.id}.jpg`, hashtags: ['salary', 'incometax', 'India'] }));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const BASE_URL = process.env.BASE_URL || 'https://saravananpt.github.io/offercheck';
  mkdirSync('site', { recursive: true });
  writeFileSync('site/social-feed.json', JSON.stringify({ product: 'offercheck', items: feedItems(BASE_URL) }, null, 1));
  console.log('feed items:', feedItems(BASE_URL).length);
}
