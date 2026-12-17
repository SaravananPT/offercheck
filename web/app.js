import { computeSalary, compareOffers, requiredCtc, counterOffer, inr, PROFESSIONAL_TAX } from './tax.js';
import { CONFIG } from './config.js';

const $ = (s, el = document) => el.querySelector(s);
const pct = (x) => (x == null ? '—' : `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1)}%`);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const track = (name, props) => { try { CONFIG.track?.(name, props); } catch { /* analytics must never break the app */ } };

// ---------- state ----------
const blank = (name, ctc, extra = {}) => ({ name, ctc, variable: 0, variablePayoutPct: 100, basicPct: 50, pfMode: 'full', gratuityInCtc: true, joiningBonus: 0, esopAnnual: 0, state: 'Karnataka', ...extra });
let state = {
  current: blank('Current job', 1000000, { variable: 100000 }),
  offers: [blank('Offer A', 1400000, { variable: 200000, joiningBonus: 100000 }), blank('Offer B', 1550000, { variable: 400000, variablePayoutPct: 70, pfMode: 'full' })],
};

function loadFromHash() {
  const m = location.hash.match(/s=([^&]+)/);
  if (!m) return;
  try {
    const parsed = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
    if (parsed && typeof parsed.current === 'object' && Array.isArray(parsed.offers)) {
      // Merge with defaults so partial / hand-edited links never break the UI
      state = {
        current: blank('Current job', 0, parsed.current),
        offers: parsed.offers.slice(0, 4).map((o, i) => blank(`Offer ${String.fromCharCode(65 + i)}`, 0, o)),
      };
      track('shared_link_open');
    }
  } catch { /* ignore malformed links */ }
}
const shareUrl = () => `${location.origin}${location.pathname}#s=${btoa(unescape(encodeURIComponent(JSON.stringify(state))))}`;

// ---------- compare ----------
const FIELDS = [
  ['ctc', 'CTC (₹/yr)', 'number', 10000],
  ['variable', 'Variable in CTC (₹/yr)', 'number', 10000],
  ['variablePayoutPct', 'Expected variable payout %', 'number', 5],
  ['joiningBonus', 'Joining bonus (₹)', 'number', 10000],
  ['esopAnnual', 'ESOP/RSU value per year (₹)', 'number', 10000],
  ['basicPct', 'Basic % of fixed', 'number', 5],
  ['pfMode', 'PF', 'select', ['full', 'capped', 'none']],
  ['state', 'Work state', 'select', Object.keys(PROFESSIONAL_TAX)],
];
const PF_LABEL = { full: '12% of basic', capped: 'Capped (₹1,800/mo)', none: 'No PF' };

function offerCard(o, idx) {
  const isCur = idx === -1;
  const inputs = FIELDS.filter(([k]) => !(isCur && (k === 'joiningBonus'))).map(([k, label, type, opt]) => {
    if (type === 'select') {
      return `<label>${label}<select data-k="${k}">${opt.map((v) => `<option value="${esc(v)}" ${o[k] === v ? 'selected' : ''}>${esc(PF_LABEL[v] || v)}</option>`).join('')}</select></label>`;
    }
    return `<label>${label}<input type="number" min="0" step="${opt}" data-k="${k}" value="${esc(o[k])}"></label>`;
  }).join('');
  return `<div class="offer ${isCur ? 'current' : ''}" data-idx="${idx}">
    <div class="offer-head"><input class="oname" data-k="name" value="${esc(o.name)}" aria-label="Name">
    ${isCur ? '<span class="tag">baseline</span>' : `<button class="x" data-del="${idx}" aria-label="Remove offer">×</button>`}</div>
    ${inputs}</div>`;
}

function renderCompareInputs() {
  $('#offerCols').innerHTML = offerCard(state.current, -1) + state.offers.map(offerCard).join('');
}

function renderCompareResults() {
  const { base, results } = compareOffers(state.current, state.offers);
  const all = [{ name: state.current.name, res: base }, ...results];
  const rows = [
    ['Monthly in-hand', (x) => inr(x.res.monthlyInHand), true],
    ['vs current (in-hand)', (x) => (x.inHandHike === undefined ? '—' : pct(x.inHandHike))],
    ['CTC hike', (x) => (x.ctcHike === undefined ? '—' : pct(x.ctcHike))],
    ['Annual take-home (incl. variable)', (x) => inr(x.res.annualInHand)],
    ['Year-1 cash (incl. joining bonus)', (x) => inr(x.res.year1Cash)],
    ['PF + NPS savings / yr', (x) => inr(x.res.retirementSavings)],
    ['Total value / yr (take-home + savings + ESOP)', (x) => inr(x.res.totalValue), true],
    ['Income tax / yr', (x) => inr(x.res.tax)],
    ['Better regime', (x) => (x.res.best === 'new' ? 'New' : 'Old')],
    ['Effective tax rate', (x) => `${(x.res.effectiveTaxRate * 100).toFixed(1)}%`],
    ['Gratuity locked in CTC', (x) => inr(x.res.gratuity)],
  ];
  const head = `<tr><th></th>${all.map((x) => `<th>${esc(x.name)}</th>`).join('')}</tr>`;
  const body = rows.map(([label, f, strong]) => `<tr class="${strong ? 'strong' : ''}"><td>${label}</td>${all.map((x) => `<td>${f(x)}</td>`).join('')}</tr>`).join('');
  $('#cmpTable').innerHTML = head + body;

  if (!results.length) { $('#verdict').innerHTML = ''; return; }
  const byMonthly = [...results].sort((a, b) => b.res.monthlyInHand - a.res.monthlyInHand)[0];
  const byCtc = [...results].sort((a, b) => b.res.ctc - a.res.ctc)[0];
  const byValue = [...results].sort((a, b) => b.res.totalValue - a.res.totalValue)[0];
  let msg = `<b>${esc(byMonthly.name)}</b> puts the most in your bank each month: <b>${inr(byMonthly.res.monthlyInHand)}</b> (${pct(byMonthly.inHandHike)} vs current).`;
  if (byCtc.name !== byMonthly.name) msg += ` <span class="warn">${esc(byCtc.name)} has the higher CTC but pays less each month.</span>`;
  if (byValue.name !== byMonthly.name) msg += ` Counting PF, NPS and ESOPs, <b>${esc(byValue.name)}</b> is worth more per year.`;
  $('#verdict').innerHTML = msg;
}

function bindCompare() {
  $('#offerCols').addEventListener('input', (e) => {
    const card = e.target.closest('.offer'); const k = e.target.dataset.k;
    if (!card || !k) return;
    const idx = +card.dataset.idx; const target = idx === -1 ? state.current : state.offers[idx];
    const v = e.target.type === 'number' ? Math.max(0, +e.target.value || 0) : e.target.value;
    target[k] = v;
    renderCompareResults();
  });
  $('#offerCols').addEventListener('change', () => track('compare_edit'));
  $('#offerCols').addEventListener('click', (e) => {
    const d = e.target.dataset.del; if (d === undefined) return;
    state.offers.splice(+d, 1); renderCompareInputs(); renderCompareResults();
  });
  $('#addOffer').onclick = () => {
    if (state.offers.length >= 4) return;
    state.offers.push(blank(`Offer ${String.fromCharCode(65 + state.offers.length)}`, state.current.ctc * 1.3));
    renderCompareInputs(); renderCompareResults(); track('add_offer');
  };
  $('#shareBtn').onclick = async () => {
    const url = shareUrl();
    try { await navigator.clipboard.writeText(url); $('#shareBtn').textContent = 'Link copied ✓'; } catch { prompt('Copy this link:', url); }
    setTimeout(() => ($('#shareBtn').textContent = 'Copy share link'), 2000);
    track('share');
  };
  $('#printBtn').onclick = () => { track('print'); window.print(); };
}

// ---------- single calculator ----------
const CALC_FIELDS = [
  ['ctc', 'Annual CTC (₹)', 1800000, 10000], ['variable', 'Variable in CTC (₹)', 150000, 10000],
  ['basicPct', 'Basic % of fixed', 50, 5], ['employerNpsPct', 'Employer NPS % of basic', 0, 1],
  ['otherBenefits', 'Insurance / other non-cash in CTC (₹)', 0, 1000],
  ['rentMonthly', 'Rent paid / month (₹), old regime', 25000, 1000], ['extra80C', '80C beyond PF (₹)', 0, 10000],
  ['ded80D', '80D health insurance (₹)', 0, 5000], ['nps80CCD1B', 'Own NPS 80CCD(1B) (₹)', 0, 10000],
  ['homeLoanInterest', 'Home-loan interest (₹)', 0, 10000],
];
function renderCalcForm() {
  $('#calcForm').innerHTML = CALC_FIELDS.map(([k, l, v, s]) => `<label>${l}<input type="number" min="0" name="${k}" value="${v}" step="${s}"></label>`).join('')
    + `<label>Work state<select name="state">${Object.keys(PROFESSIONAL_TAX).map((s) => `<option ${s === 'Karnataka' ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`
    + `<label>PF<select name="pfMode"><option value="full">12% of basic</option><option value="capped">Capped (₹1,800/mo)</option><option value="none">No PF</option></select></label>`
    + `<label class="check"><input type="checkbox" name="metro" checked> Metro city (for HRA)</label>`;
}
function renderCalc() {
  const fd = new FormData($('#calcForm')); const inp = {};
  for (const [k, v] of fd.entries()) inp[k] = ['state', 'pfMode'].includes(k) ? v : +v;
  inp.metro = !!fd.get('metro');
  const r = computeSalary(inp);
  const line = (l, v, cls = '') => `<div class="line ${cls}"><span>${l}</span><b>${v}</b></div>`;
  $('#calcOut').innerHTML = `
    <div class="big">${inr(r.monthlyInHand)}<small>/month in-hand (fixed pay)</small></div>
    <p class="muted">${r.best === 'new' ? 'New' : 'Old'} regime saves you <b>${inr(Math.abs(r.newRegime.total - r.oldRegime.total))}</b>/yr.</p>
    ${line('CTC', inr(r.ctc))}${line('− Employer PF', inr(r.employerPF))}${line('− Gratuity (deferred)', inr(r.gratuity))}
    ${r.employerNPS ? line('− Employer NPS', inr(r.employerNPS)) : ''}
    ${line('= Gross cash salary', inr(r.grossCash), 'sum')}
    ${line('− Your PF', inr(r.employeePF))}${line('− Professional tax', inr(r.professionalTax))}
    ${line(`− Income tax (new: ${inr(r.newRegime.total)} · old: ${inr(r.oldRegime.total)})`, inr(r.tax))}
    ${line('= Annual take-home', inr(r.annualInHand), 'sum')}
    ${line('Variable share of take-home (if paid)', inr(r.variableCash))}
    ${line('Retirement savings you own (PF + NPS)', inr(r.retirementSavings))}`;
}

// ---------- reverse ----------
function renderReverse() {
  const target = +$('#revTarget').value || 0, varPct = (+$('#revVar').value || 0) / 100, basicPct = +$('#revBasic').value || 50;
  const ctc = requiredCtc(target, { variableRatio: varPct, basicPct });
  $('#revOut').innerHTML = `Ask for at least <b>${inr(ctc, { compact: true })}</b> CTC <small>(${inr(ctc)}) for ${inr(target)}/month in-hand, before variable pay</small>`;
}

// ---------- negotiate ----------
function renderNegotiate() {
  const cur = +$('#negCur').value || 0, off = +$('#negOffer').value || 0, comp = +$('#negComp').value || 0, hike = +$('#negHike').value || 0;
  const name = $('#negName').value.trim() || '[Your name]', co = $('#negCo').value.trim() || '[Company]';
  const c = counterOffer({ currentCtc: cur, offerCtc: off, competingCtc: comp, desiredHikePct: hike });
  const L = (x) => inr(x, { compact: true });
  const mAnchor = computeSalary({ ctc: c.anchor }).monthlyInHand, mOffer = computeSalary({ ctc: off }).monthlyInHand;
  const compLine = comp > 0 ? ` I also have an offer at ${L(comp)}, but ${co} is my first choice.` : '';
  const email = `Subject: Re: Offer — ${name}

Hi [Recruiter name],

Thank you for the offer. I'm excited about the role and the team at ${co}.

I've looked at the full compensation. Given my current CTC of ${L(cur)} and the scope of this role, I was hoping for a fixed CTC closer to ${L(c.anchor)}.${compLine}

If we can get there, I'm ready to sign quickly. Can we talk about this?

Best,
${name}`;
  const call = `1. Open warm: "I'm really excited about ${co}. I'd like to make this work."
2. Ask first: "Is there flexibility on the fixed component?" (then stop talking)
3. Anchor: "Based on my current ${L(cur)} and this scope, I was expecting around ${L(c.anchor)}."
4. If they say the band is capped: "I understand. Could we close the gap with a joining bonus of ${L(Math.max(0, c.target - off))}, or a guaranteed first-year variable?"
5. Don't accept on the call: "Thanks. Please share the revised numbers in writing and I'll confirm within 24 hours."
Your walk-away line: ${L(c.walkAway)}. Below this, the move isn't worth it on your own numbers.`;
  const leverage = comp > 0 ? `"I have a written offer at ${L(comp)}. I'd prefer ${co} for the role and team. If you can match ${L(Math.max(comp, c.target))}, I'll withdraw from other processes today."` : 'Add a competing offer above to generate a leverage script.';
  $('#negOut').innerHTML = `
    <div class="tri">
      <div><span>Open with</span><b>${L(c.anchor)}</b><small>${inr(mAnchor)}/mo in-hand</small></div>
      <div><span>Target</span><b>${L(c.target)}</b><small>${pct(cur ? c.target / cur - 1 : null)} vs current</small></div>
      <div><span>Walk away below</span><b>${L(c.walkAway)}</b><small>offer: ${inr(mOffer)}/mo</small></div>
    </div>
    <h3>Counter-offer email <button class="ghost sm" data-copy="email">Copy</button></h3><pre id="s-email">${esc(email)}</pre>
    <h3>HR call script <button class="ghost sm" data-copy="call">Copy</button></h3><pre id="s-call">${esc(call)}</pre>
    <h3>Competing-offer leverage <button class="ghost sm" data-copy="lev">Copy</button></h3><pre id="s-lev">${esc(leverage)}</pre>`;
}

// ---------- pricing ----------
function setupPro() {
  const btn = $('#proBtn');
  if (CONFIG.proUrl) { btn.href = CONFIG.proUrl; btn.textContent = 'Buy for ₹299'; $('#proNote').textContent = 'Secure checkout. Instant download.'; }
  else { btn.href = CONFIG.waitlistUrl; btn.textContent = 'Join the early-access list'; $('#proNote').textContent = 'Launching soon. Join the list to be notified first.'; }
  btn.addEventListener('click', () => track('pro_click', { live: !!CONFIG.proUrl }));
}

// ---------- boot ----------
loadFromHash();
renderCompareInputs(); renderCompareResults(); bindCompare();
renderCalcForm(); renderCalc(); $('#calcForm').addEventListener('input', renderCalc);
renderReverse(); ['#revTarget', '#revVar', '#revBasic'].forEach((s) => $(s).addEventListener('input', renderReverse));
renderNegotiate(); document.querySelectorAll('#negotiate input').forEach((i) => i.addEventListener('input', renderNegotiate));
$('#negOut').addEventListener('click', async (e) => {
  const k = e.target.dataset.copy; if (!k) return;
  try { await navigator.clipboard.writeText($(`#s-${k}`).textContent); e.target.textContent = 'Copied ✓'; } catch { /* clipboard blocked */ }
  track('copy_script', { k });
});
setupPro();
