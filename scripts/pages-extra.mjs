// Page families published on a drip schedule (a few per day) by the daily scheduled build.
// Every number comes from src/tax.js. No LLM-invented facts, no thin duplicate pages.
import { computeSalary, incomeTax, inr, RULES } from '../src/tax.js';

export const CITIES = [
  { slug: 'bangalore', name: 'Bangalore', state: 'Karnataka', metro: false },
  { slug: 'hyderabad', name: 'Hyderabad', state: 'Telangana', metro: false },
  { slug: 'pune', name: 'Pune', state: 'Maharashtra', metro: false },
  { slug: 'mumbai', name: 'Mumbai', state: 'Maharashtra', metro: true },
  { slug: 'chennai', name: 'Chennai', state: 'Tamil Nadu', metro: true },
  { slug: 'delhi', name: 'Delhi', state: 'Delhi', metro: true },
  { slug: 'gurgaon', name: 'Gurgaon', state: 'Haryana', metro: false },
  { slug: 'noida', name: 'Noida', state: 'Uttar Pradesh', metro: false },
  { slug: 'kolkata', name: 'Kolkata', state: 'West Bengal', metro: true },
];
const CITY_CTCS = [6, 8, 10, 12, 15, 18, 20, 25, 30, 40, 50];
const REGIME_CTCS = [8, 10, 12, 13, 14, 15, 16, 18, 20, 22, 24, 25, 28, 30, 35, 40, 45, 50, 60, 75, 100];

const L = (l) => (l === 100 ? '₹1 Crore' : `₹${l} LPA`);
const S = (l) => (l === 100 ? '1-crore' : `${l}-lpa`);
const row = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;

// Deductions (beyond standard deduction) at which the old regime becomes cheaper than the new one.
export function breakEvenDeductions(gross) {
  const newTax = incomeTax(gross - RULES.newRegime.stdDeduction, 'new').total;
  const oldAt = (d) => incomeTax(gross - RULES.oldRegime.stdDeduction - d, 'old').total;
  if (oldAt(0) < newTax) return 0;
  let lo = 0, hi = gross;
  if (oldAt(hi) >= newTax) return null;
  while (hi - lo > 500) { const m = (lo + hi) / 2; if (oldAt(m) < newTax) hi = m; else lo = m; }
  return Math.ceil(hi / 1000) * 1000;
}

function regimePage(l, ctx) {
  const ctc = l * 1e5; const r = computeSalary({ ctc });
  const be = breakEvenDeductions(r.grossCash);
  const typical = [0, 150000, 250000, 400000, 600000];
  const rows = typical.map((d) => {
    const old = incomeTax(r.grossCash - RULES.oldRegime.stdDeduction - d, 'old').total;
    return `<tr><td>${inr(d)}</td><td>${inr(r.newRegime.total)}</td><td>${inr(old)}</td><td>${old < r.newRegime.total ? 'Old' : 'New'}</td></tr>`;
  }).join('');
  const verdict = be === null ? 'the old regime can never beat the new regime at this salary' : be === 0 ? 'the old regime is already cheaper even without deductions' : `the old regime only wins if your deductions (HRA exemption, 80C, 80D, home-loan interest, NPS, professional tax) add up to more than <b>${inr(be)}</b> a year`;
  return {
    path: `regime/${S(l)}/`,
    title: `Old vs new tax regime at ${L(l)} (${RULES.year}): break-even deductions ${be ? inr(be) : '—'}`,
    desc: `At ${L(l)} CTC, the new regime tax is ${inr(r.newRegime.total)}. See exactly how much in deductions you need before the old regime saves you money.`,
    body: `<section class="card"><p class="eyebrow">${RULES.year}</p><h1>Old vs new regime at ${L(l)}: which saves more?</h1>
<p class="lede">With a ${L(l)} CTC (≈${inr(r.grossCash)} gross cash salary), new-regime tax is <b>${inr(r.newRegime.total)}</b>. At this salary, ${verdict}.</p>
<p><a class="btn" href="${ctx.BASE_URL}/#calc">Check with your own deductions →</a></p></section>
<section class="card"><h2>Tax at different deduction levels</h2><div class="tablewrap"><table><tr><th>Total old-regime deductions (beyond ₹50k std)</th><th>New regime tax</th><th>Old regime tax</th><th>Cheaper</th></tr>${rows}</table></div>
<p class="fine">Includes 4% cess, 87A rebate and marginal relief. Employee PF counts toward 80C. Gross cash salary assumes 50% basic, 12% PF and gratuity inside CTC.</p></section>`,
  };
}

function cityPage(c, l, ctx) {
  const ctc = l * 1e5;
  const r = computeSalary({ ctc, state: c.state, metro: c.metro });
  const rent = Math.round((ctc / 12) * 0.22 / 1000) * 1000;
  const rOld = computeSalary({ ctc, state: c.state, metro: c.metro, rentMonthly: rent, extra80C: 50000, ded80D: 25000 });
  return {
    path: `city/${c.slug}/${S(l)}/`,
    title: `${L(l)} in-hand salary in ${c.name} (${RULES.year}): ${inr(r.monthlyInHand)}/month`,
    desc: `${L(l)} CTC in ${c.name} gives about ${inr(r.monthlyInHand)}/month in hand. Includes ${c.state} professional tax and ${c.metro ? 'metro (50%)' : 'non-metro (40%)'} HRA rules.`,
    body: `<section class="card"><p class="eyebrow">${c.name} · ${RULES.year}</p><h1>${L(l)} salary in ${c.name}: about ${inr(r.monthlyInHand)} a month in hand</h1>
<p class="lede">${c.name} is in ${c.state}. Professional tax there is <b>${inr(r.professionalTax)}/year</b>, and for HRA purposes the city is <b>${c.metro ? 'a metro (50% of basic)' : 'a non-metro (40% of basic)'}</b>.</p>
<p><a class="btn" href="${ctx.BASE_URL}/#compare">Compare your ${c.name} offers side by side →</a></p></section>
<section class="card"><h2>Breakdown</h2><div class="tablewrap"><table>
${row('Annual CTC', inr(ctc))}${row('Gross cash salary', inr(r.grossCash))}${row(`Professional tax (${c.state})`, inr(r.professionalTax))}${row('Your PF', inr(r.employeePF))}
${row('Income tax (new regime)', inr(r.newRegime.total))}${row('<b>Monthly in-hand</b>', `<b>${inr(r.monthlyInHand)}</b>`)}
${row(`If you pay ${inr(rent)}/mo rent + ₹50k 80C + ₹25k 80D`, `${inr(rOld.monthlyInHand)}/mo (${rOld.best} regime)`)}
</table></div></section>
<section class="card"><p>Same CTC in other cities: ${CITIES.filter((x) => x.slug !== c.slug).map((x) => `<a href="../../${x.slug}/${S(l)}/">${x.name}</a>`).join(' · ')}</p></section>`,
  };
}

// Interleave families so each day's drip is varied.
export function allExtraPages(ctx) {
  const regime = REGIME_CTCS.map((l) => regimePage(l, ctx));
  const city = CITY_CTCS.flatMap((l) => CITIES.map((c) => cityPage(c, l, ctx)));
  const out = [];
  for (let i = 0; out.length < regime.length + city.length; i++) {
    if (regime[i]) out.push(regime[i]);
    for (const p of city.slice(i * 4, i * 4 + 4)) out.push(p);
  }
  return out;
}

// Drip schedule: PAGES_PER_DAY pages go live per day from LAUNCH_DATE, in a fixed order.
// strategy.families[f] = { enabled, liveAtPause } — a paused family keeps its live pages but stops growing.
export function publishedPages(ctx, today = new Date(), strategy = { families: {} }) {
  const start = new Date(ctx.LAUNCH_DATE + 'T00:00:00Z');
  const days = Math.max(0, Math.floor((today - start) / 86400000)) + 1;
  const scheduled = allExtraPages(ctx).slice(0, days * ctx.PAGES_PER_DAY);
  const seen = {};
  return scheduled.filter((p) => {
    const fam = p.path.split('/')[0];
    seen[fam] = (seen[fam] || 0) + 1;
    const f = strategy.families?.[fam];
    return !f || f.enabled !== false || seen[fam] <= (f.liveAtPause ?? 0);
  });
}
