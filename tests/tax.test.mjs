import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incomeTax, slabTax, computeSalary, requiredCtc, compareOffers, counterOffer, inr, RULES } from '../src/tax.js';

test('new regime: nil tax up to ₹12L taxable (87A)', () => {
  assert.equal(incomeTax(1200000, 'new').total, 0);
  assert.equal(incomeTax(0, 'new').total, 0);
});

test('new regime: marginal relief just above ₹12L', () => {
  // slab tax 61,500 but capped at income above 12L = 10,000; +4% cess
  assert.equal(incomeTax(1210000, 'new').total, 10400);
});

test('new regime: slab values', () => {
  assert.equal(incomeTax(1600000, 'new').total, 124800);
  assert.equal(incomeTax(2400000, 'new').total, 312000);
  assert.equal(slabTax(5000000, RULES.newRegime.slabs), 1080000);
});

test('new regime: surcharge marginal relief above ₹50L', () => {
  const t = incomeTax(5010000, 'new');
  assert.equal(t.surcharge, 7000);
  assert.equal(t.total, 1133600);
});

test('new regime: full 10% surcharge well above ₹50L', () => {
  const t = incomeTax(6000000, 'new');
  assert.equal(t.tax, 1380000);
  assert.equal(t.surcharge, 138000);
});

test('old regime: rebate to ₹5L and slabs', () => {
  assert.equal(incomeTax(500000, 'old').total, 0);
  assert.equal(incomeTax(1000000, 'old').total, 117000);
});

test('₹12.75L CTC-equivalent gross pays zero tax in new regime', () => {
  const res = computeSalary({ ctc: 1275000, pfMode: 'none', gratuityInCtc: false, state: 'Delhi' });
  assert.equal(res.newRegime.total, 0);
  assert.equal(res.annualInHand, 1275000);
});

test('salary breakdown is internally consistent', () => {
  const res = computeSalary({ ctc: 2000000, variable: 200000 });
  assert.equal(res.basic, 900000);
  assert.equal(res.employerPF, 108000);
  assert.equal(res.gratuity, Math.round(900000 * 0.0481));
  const expect = res.grossCash - res.employeePF - res.professionalTax - res.tax;
  assert.ok(Math.abs(res.annualInHand - expect) <= 1);
  assert.ok(res.monthlyInHand > 0 && res.monthlyInHand * 12 < res.annualInHand);
});

test('capped PF uses ₹15k wage ceiling', () => {
  const res = computeSalary({ ctc: 3000000, pfMode: 'capped' });
  assert.equal(res.employerPF, 21600);
});

test('old regime wins with large deductions at moderate salary', () => {
  const res = computeSalary({ ctc: 1800000, rentMonthly: 40000, extra80C: 100000, ded80D: 25000, nps80CCD1B: 50000, homeLoanInterest: 200000 });
  assert.ok(res.oldRegime.total < res.newRegime.total);
  assert.equal(res.best, 'old');
});

test('requiredCtc round-trips', () => {
  const target = 150000;
  const ctc = requiredCtc(target, {});
  assert.ok(computeSalary({ ctc }).monthlyInHand >= target);
  assert.ok(computeSalary({ ctc: ctc - 5000 }).monthlyInHand < target);
});

test('compareOffers ranks by total value and computes hikes', () => {
  const out = compareOffers({ ctc: 1000000 }, [
    { name: 'A', ctc: 1400000 },
    { name: 'B', ctc: 1500000, esopAnnual: 200000 },
  ]);
  assert.deepEqual(out.ranked, ['B', 'A']);
  assert.ok(Math.abs(out.results[0].ctcHike - 0.4) < 1e-9);
  assert.ok(out.results[0].inHandHike > 0);
});

test('counterOffer anchors above the offer and walk-away is sane', () => {
  const c = counterOffer({ currentCtc: 1000000, offerCtc: 1250000, desiredHikePct: 40 });
  assert.equal(c.target, 1400000);
  assert.ok(c.anchor > c.target);
  assert.ok(c.walkAway >= 1250000);
});

test('inr formatting', () => {
  assert.equal(inr(1234567), '₹12,34,567');
  assert.equal(inr(1234567, { compact: true }), '₹12.35 L');
  assert.equal(inr(-500), '-₹500');
});

test('zero / garbage input does not throw', () => {
  const res = computeSalary({ ctc: 'abc' });
  assert.equal(res.annualInHand, 0);
});
