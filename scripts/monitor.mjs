// Health check of the LIVE site. Exits 1 (→ workflow opens an issue) if anything is broken.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
const BASE = process.env.BASE_URL || 'https://saravananpt.github.io/offercheck';
const problems = [];
const get = async (p) => { const r = await fetch(`${BASE}/${p}`, { redirect: 'follow' }); return { status: r.status, text: await r.text() }; };
for (const p of ['', 'ctc/', 'ctc/10-lpa/', 'sitemap.xml', 'robots.txt', 'published.json']) {
  const r = await get(p).catch((e) => ({ status: 0, text: String(e) }));
  if (r.status !== 200) problems.push(`${p || '/'} → HTTP ${r.status}`);
  if (p === '' && !r.text.includes('OfferCheck')) problems.push('home page missing brand text');
}
// Every browser module must parse. This catches the kind of bug that silently kills the app.
const dir = mkdtempSync(`${tmpdir()}/oc-`);
for (const f of ['app.js', 'tax.js', 'config.js']) {
  const r = await get(f).catch(() => ({ status: 0, text: '' }));
  if (r.status !== 200) { problems.push(`${f} → HTTP ${r.status}`); continue; }
  writeFileSync(`${dir}/${f.replace('.js', '.mjs')}`, r.text);
  try { execFileSync('node', ['--check', `${dir}/${f.replace('.js', '.mjs')}`], { stdio: 'pipe' }); }
  catch (e) { problems.push(`${f} has a syntax error: ${String(e.stderr).split('\n').find((l) => l.includes('Error')) || ''}`); }
}
// Numeric regression on the deployed engine
try {
  const { computeSalary } = await import(`${dir}/tax.mjs`);
  const m = computeSalary({ ctc: 1000000 }).monthlyInHand;
  if (m < 65000 || m > 78000) problems.push(`₹10L monthly in-hand out of expected range: ${m}`);
} catch (e) { problems.push(`could not load live tax.js: ${e.message}`); }
// Sample a few drip pages
let pub = { urls: [] };
try { pub = JSON.parse((await get('published.json')).text); } catch { /* reported above */ }
for (const u of pub.urls.sort(() => Math.random() - 0.5).slice(0, 5)) {
  const r = await fetch(u).catch(() => ({ status: 0 }));
  if (r.status !== 200) problems.push(`${u} → HTTP ${r.status}`);
}
if (problems.length) { console.log('PROBLEMS:\n- ' + problems.join('\n- ')); writeFileSync('monitor-report.md', '- ' + problems.join('\n- ')); process.exit(1); }
console.log(`OK: ${pub.urls.length} URLs live, modules parse, engine sane.`);
