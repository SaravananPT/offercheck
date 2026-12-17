// OfferCheck salary + tax engine — India, Tax Year 2026-27 (Income-tax Act, 2025).
// Budget 2026 kept FY 2025-26 slabs unchanged. Pure functions, no DOM: runs in browser and Node.

export const RULES = {
  year: 'FY 2026-27',
  newRegime: {
    stdDeduction: 75000,
    slabs: [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]],
    rebateLimit: 1200000, // 87A: nil tax up to ₹12L taxable, with marginal relief above
    surcharge: [[5000000, 0.10], [10000000, 0.15], [20000000, 0.25]], // capped at 25%
    employerNpsCapPct: 0.14,
  },
  oldRegime: {
    stdDeduction: 50000,
    slabs: [[250000, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30]],
    rebateLimit: 500000,
    surcharge: [[5000000, 0.10], [10000000, 0.15], [20000000, 0.25], [50000000, 0.37]],
    employerNpsCapPct: 0.10,
    cap80C: 150000, cap80CCD1B: 50000, capHomeLoan: 200000,
  },
  cess: 0.04,
  pfRate: 0.12,
  pfWageCeilingAnnual: 180000, // ₹15,000/month
  gratuityRate: 0.0481,
};

// Approximate annual professional tax for a salaried employee earning above slab thresholds.
export const PROFESSIONAL_TAX = {
  'Karnataka': 2500, 'Maharashtra': 2500, 'Tamil Nadu': 2500, 'Telangana': 2400,
  'Andhra Pradesh': 2400, 'West Bengal': 2400, 'Gujarat': 2400, 'Kerala': 2500,
  'Madhya Pradesh': 2500, 'Odisha': 2500, 'Delhi': 0, 'Haryana': 0, 'Uttar Pradesh': 0,
  'Rajasthan': 0, 'Punjab': 2400, 'Other / None': 0,
};

const r = (x) => Math.round(x);

export function slabTax(income, slabs) {
  let tax = 0, prev = 0;
  for (const [upto, rate] of slabs) {
    if (income <= prev) break;
    tax += (Math.min(income, upto) - prev) * rate;
    prev = upto;
  }
  return tax;
}

function baseTax(income, cfg) {
  let tax = slabTax(income, cfg.slabs);
  if (income <= cfg.rebateLimit) return 0;
  if (cfg === RULES.newRegime) tax = Math.min(tax, income - cfg.rebateLimit); // marginal relief on 87A
  return tax;
}

// Tax incl. surcharge (with marginal relief) and 4% cess.
export function incomeTax(taxable, regime = 'new') {
  const cfg = regime === 'new' ? RULES.newRegime : RULES.oldRegime;
  const income = Math.max(0, taxable);
  const tax = baseTax(income, cfg);
  let surcharge = 0;
  for (let i = cfg.surcharge.length - 1; i >= 0; i--) {
    const [threshold, rate] = cfg.surcharge[i];
    if (income > threshold) {
      surcharge = tax * rate;
      // Marginal relief: tax+surcharge can't exceed tax at threshold (+ its surcharge) + income above threshold
      const prevRate = i > 0 ? cfg.surcharge[i - 1][1] : 0;
      const atThreshold = baseTax(threshold, cfg) * (1 + prevRate);
      const cap = atThreshold + (income - threshold);
      if (tax + surcharge > cap) surcharge = Math.max(0, cap - tax);
      break;
    }
  }
  const cess = (tax + surcharge) * RULES.cess;
  return { tax: r(tax), surcharge: r(surcharge), cess: r(cess), total: r(tax + surcharge + cess) };
}

export const DEFAULTS = {
  ctc: 1200000,           // annual cost-to-company
  variable: 0,            // annual variable / performance bonus included in CTC
  variablePayoutPct: 100, // expected payout of variable
  basicPct: 50,           // % of fixed pay (new Labour Codes: wages ≥ 50% of remuneration)
  pfMode: 'full',         // 'full' = 12% of basic, 'capped' = 12% of ₹15k/month, 'none'
  gratuityInCtc: true,
  employerNpsPct: 0,      // employer NPS as % of basic
  otherBenefits: 0,       // insurance etc. counted in CTC but not paid as cash
  state: 'Karnataka',
  metro: true,
  rentMonthly: 0,         // old regime HRA
  extra80C: 0,            // over and above employee PF
  ded80D: 0, nps80CCD1B: 0, homeLoanInterest: 0,
  joiningBonus: 0,
  esopAnnual: 0,          // expected annual vesting value
};

export function computeSalary(input = {}) {
  const p = { ...DEFAULTS, ...input };
  const ctc = Math.max(0, +p.ctc || 0);
  const variable = Math.min(ctc, Math.max(0, +p.variable || 0));
  const fixed = ctc - variable;
  const basic = fixed * (p.basicPct / 100);

  const pfWage = p.pfMode === 'capped' ? Math.min(basic, RULES.pfWageCeilingAnnual) : basic;
  const employerPF = p.pfMode === 'none' ? 0 : pfWage * RULES.pfRate;
  const employeePF = employerPF;
  const gratuity = p.gratuityInCtc ? basic * RULES.gratuityRate : 0;
  const employerNPS = basic * (p.employerNpsPct / 100);
  const other = Math.max(0, +p.otherBenefits || 0);

  const fixedCash = Math.max(0, fixed - employerPF - gratuity - employerNPS - other);
  const variableCash = variable * (p.variablePayoutPct / 100);
  const grossCash = fixedCash + variableCash;
  const pt = grossCash >= 180000 ? (PROFESSIONAL_TAX[p.state] ?? 0) : 0; // PT kicks in above low-salary slabs

  // NEW regime — employer NPS beyond 14% of basic is taxable
  const npsExcessNew = Math.max(0, employerNPS - basic * RULES.newRegime.employerNpsCapPct);
  const taxableNew = Math.max(0, grossCash + npsExcessNew - RULES.newRegime.stdDeduction);
  const taxNew = incomeTax(taxableNew, 'new');

  // OLD regime
  const o = RULES.oldRegime;
  const hra = Math.min(basic * 0.5, fixedCash * 0.4); // typical HRA component
  const rent = (+p.rentMonthly || 0) * 12;
  const hraExempt = rent > 0 ? Math.max(0, Math.min(hra, rent - 0.1 * basic, basic * (p.metro ? 0.5 : 0.4))) : 0;
  const npsExcessOld = Math.max(0, employerNPS - basic * o.employerNpsCapPct);
  const ded80C = Math.min(o.cap80C, employeePF + (+p.extra80C || 0));
  const deductionsOld = o.stdDeduction + pt + hraExempt + ded80C + (+p.ded80D || 0)
    + Math.min(o.cap80CCD1B, +p.nps80CCD1B || 0) + Math.min(o.capHomeLoan, +p.homeLoanInterest || 0);
  const taxableOld = Math.max(0, grossCash + npsExcessOld - deductionsOld);
  const taxOld = incomeTax(taxableOld, 'old');

  const best = taxOld.total < taxNew.total ? 'old' : 'new';
  const tax = best === 'new' ? taxNew : taxOld;

  const annualInHand = grossCash - employeePF - pt - tax.total;
  // Monthly in-hand on fixed pay only (tax apportioned by share of cash)
  const fixedShare = grossCash > 0 ? fixedCash / grossCash : 1;
  const monthlyInHand = (fixedCash - employeePF - pt - tax.total * fixedShare) / 12;
  const retirementSavings = employeePF + employerPF + employerNPS;

  return {
    input: p,
    ctc, fixed, variable, basic: r(basic),
    employerPF: r(employerPF), employeePF: r(employeePF), gratuity: r(gratuity), employerNPS: r(employerNPS),
    fixedCash: r(fixedCash), variableCash: r(variableCash), grossCash: r(grossCash), professionalTax: pt,
    newRegime: { taxable: r(taxableNew), ...taxNew },
    oldRegime: { taxable: r(taxableOld), deductions: r(deductionsOld), hraExempt: r(hraExempt), ...taxOld },
    best, tax: tax.total,
    annualInHand: r(annualInHand), monthlyInHand: r(monthlyInHand),
    retirementSavings: r(retirementSavings),
    year1Cash: r(annualInHand + (+p.joiningBonus || 0)),
    totalValue: r(annualInHand + retirementSavings + (+p.esopAnnual || 0)),
    effectiveTaxRate: grossCash > 0 ? tax.total / grossCash : 0,
  };
}

// Smallest CTC (to the nearest ₹1,000) whose monthly in-hand reaches the target, same structure.
export function requiredCtc(targetMonthly, structure = {}) {
  let lo = 0, hi = 50_000_000;
  for (let i = 0; i < 60 && hi - lo > 1000; i++) {
    const mid = (lo + hi) / 2;
    const variableRatio = structure.variableRatio || 0;
    const res = computeSalary({ ...structure, ctc: mid, variable: mid * variableRatio });
    if (res.monthlyInHand >= targetMonthly) hi = mid; else lo = mid;
  }
  return Math.ceil(hi / 1000) * 1000;
}

// Compare offers against current job. Returns per-offer deltas and a ranking.
export function compareOffers(current, offers) {
  const base = current ? computeSalary(current) : null;
  const results = offers.map((o, i) => {
    const res = computeSalary(o);
    const hike = (a, b) => (b > 0 ? (a - b) / b : null);
    return {
      name: o.name || `Offer ${i + 1}`, res,
      ctcHike: base ? hike(res.ctc, base.ctc) : null,
      inHandHike: base ? hike(res.monthlyInHand, base.monthlyInHand) : null,
      totalValueHike: base ? hike(res.totalValue, base.totalValue) : null,
    };
  });
  const ranked = [...results].sort((a, b) => b.res.totalValue - a.res.totalValue).map((x) => x.name);
  return { base, results, ranked };
}

// Transparent counter-offer suggestion. No fabricated market data: uses only the user's own numbers.
export function counterOffer({ currentCtc, offerCtc, competingCtc = 0, desiredHikePct = 30 }) {
  const desired = currentCtc * (1 + desiredHikePct / 100);
  const target = Math.max(desired, competingCtc * 1.05, offerCtc);
  const anchor = Math.round((target * 1.08) / 10000) * 10000; // open ~8% above target, leave room
  const walkAway = Math.round(Math.max(offerCtc, currentCtc * 1.15) / 10000) * 10000;
  return {
    target: Math.round(target / 10000) * 10000,
    anchor,
    walkAway,
    gapVsOffer: anchor - offerCtc,
    askPctOverOffer: offerCtc > 0 ? (anchor - offerCtc) / offerCtc : 0,
  };
}

export function inr(n, { compact = false } = {}) {
  const v = Math.round(+n || 0);
  if (compact) {
    if (Math.abs(v) >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
    if (Math.abs(v) >= 1e5) return `₹${(v / 1e5).toFixed(2)} L`;
  }
  return (v < 0 ? '-₹' : '₹') + Math.abs(v).toLocaleString('en-IN');
}
