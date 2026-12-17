// Weekly: collect metrics → apply simple, conservative rules → write strategy + metrics log → print report markdown.
// Rules only act on real analytics data. With no analytics connected, it changes nothing.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { collect } from './metrics.mjs';
import { publishedPages } from './pages-extra.mjs';

const TRIAL_DAYS = 45, MIN_VIEWS_PER_PAGE_WEEK = 0.5, MAX_PER_DAY = 12;
const strategy = JSON.parse(readFileSync('content/strategy.json', 'utf8'));
const logPath = 'content/metrics-log.json';
const log = existsSync(logPath) ? JSON.parse(readFileSync(logPath, 'utf8')) : [];
const m = await collect();
const changes = [];
const launch = new Date((process.env.LAUNCH_DATE || '2026-12-18') + 'T00:00:00Z');
const ageDays = (Date.now() - launch) / 864e5;

if (m.byFamily && ageDays > TRIAL_DAYS) {
  const ctx = { BASE_URL: '', LAUNCH_DATE: process.env.LAUNCH_DATE || '2026-12-18', PAGES_PER_DAY: strategy.pagesPerDay };
  const live = publishedPages(ctx, new Date(), strategy);
  for (const fam of Object.keys(strategy.families)) {
    const f = strategy.families[fam]; if (f.enabled === false) continue;
    const pages = live.filter((p) => p.path.startsWith(fam + '/')).length || 1;
    const vpp = (m.byFamily[fam] || 0) / pages;
    if (vpp < MIN_VIEWS_PER_PAGE_WEEK) { f.enabled = false; f.liveAtPause = pages; changes.push(`Paused "${fam}" pages: ${vpp.toFixed(2)} views/page/week < ${MIN_VIEWS_PER_PAGE_WEEK} after ${Math.round(ageDays)} days.`); }
  }
  const prev = log.at(-1);
  if (prev?.pageviews7d && m.pageviews7d > prev.pageviews7d * 1.2 && strategy.pagesPerDay < MAX_PER_DAY) {
    strategy.pagesPerDay += 2; changes.push(`Traffic up ${Math.round((m.pageviews7d / prev.pageviews7d - 1) * 100)}% week over week → drip raised to ${strategy.pagesPerDay}/day.`);
  }
}
if (changes.length) strategy.history.push({ at: m.at, changes });
log.push(m);
writeFileSync('content/strategy.json', JSON.stringify(strategy, null, 2) + '\n');
writeFileSync(logPath, JSON.stringify(log.slice(-104), null, 1) + '\n');

const fmt = (v) => (v === undefined ? '_not connected_' : v);
const report = `## OfferCheck weekly report: ${m.at.slice(0, 10)}

| Metric | Value |
|---|---|
| Pages live | ${fmt(m.pagesLive)} (drip ${fmt(m.dripLive)}/${fmt(m.dripTotal)}) |
| Pageviews, last 7 days | ${fmt(m.pageviews7d)} |
| Waitlist sign-ups | ${fmt(m.waitlist)} |
| Sales / revenue (Gumroad) | ${m.salesCount === undefined ? '_not connected_' : `${m.salesCount} / ₹${m.revenueINR}`} |
| GitHub stars | ${fmt(m.stars)} |
| Data sources | ${m.sources.join(', ') || 'none'} |

**Automatic changes this week:** ${changes.length ? '\n- ' + changes.join('\n- ') : 'none'}
${m.byFamily ? `\n**Views by section (7d):** ${Object.entries(m.byFamily).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}: ${v}`).join(' · ')}` : ''}

_No action needed unless something says "not connected" and you want it connected. See docs/OWNER_CHECKLIST.md._`;
writeFileSync('weekly-report.md', report);
console.log(report);
