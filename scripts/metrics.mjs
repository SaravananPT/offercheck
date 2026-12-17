// Collects metrics from whatever sources the owner has connected. Missing tokens → that source is skipped.
const BASE = process.env.BASE_URL || 'https://saravananpt.github.io/offercheck';
const REPO = process.env.GITHUB_REPOSITORY || 'SaravananPT/offercheck';
const gh = async (path) => {
  const r = await fetch(`https://api.github.com/${path}`, { headers: { accept: 'application/vnd.github+json', ...(process.env.GH_TOKEN ? { authorization: `Bearer ${process.env.GH_TOKEN}` } : {}) } });
  return r.ok ? r.json() : null;
};

export async function collect() {
  const m = { at: new Date().toISOString(), sources: [] };
  try { const pub = await (await fetch(`${BASE}/published.json`)).json(); m.pagesLive = pub.total; m.dripLive = pub.dripLive; m.dripTotal = pub.dripTotal; m.sources.push('site'); } catch { /* site down is caught by monitor */ }
  const repo = await gh(`repos/${REPO}`);
  if (repo) { m.stars = repo.stargazers_count; m.forks = repo.forks_count; m.sources.push('github'); }
  const wl = await gh(`search/issues?q=repo:${REPO}+label:waitlist+is:issue`);
  if (wl) m.waitlist = wl.total_count;

  // GoatCounter (cookie-free analytics). Needs GOATCOUNTER_CODE + GOATCOUNTER_TOKEN.
  const { GOATCOUNTER_CODE: gc, GOATCOUNTER_TOKEN: gt } = process.env;
  if (gc && gt) {
    try {
      const start = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
      const r = await fetch(`https://${gc}.goatcounter.com/api/v0/stats/hits?start=${start}&limit=200`, { headers: { authorization: `Bearer ${gt}`, 'content-type': 'application/json' } });
      const j = await r.json();
      m.pageviews7d = (j.hits || []).reduce((a, h) => a + (h.count || 0), 0);
      m.byFamily = {};
      for (const h of j.hits || []) {
        const fam = (h.path || '/').replace(/^\/(offercheck\/)?/, '').split('/')[0] || 'home';
        m.byFamily[fam] = (m.byFamily[fam] || 0) + (h.count || 0);
      }
      m.events = Object.fromEntries((j.hits || []).filter((h) => h.event || String(h.path).startsWith('event/')).map((h) => [h.path, h.count]));
      m.sources.push('goatcounter');
    } catch (e) { m.goatcounterError = e.message; }
  }

  // Gumroad sales (if the pack is sold there). Needs GUMROAD_TOKEN.
  if (process.env.GUMROAD_TOKEN) {
    try {
      const r = await fetch(`https://api.gumroad.com/v2/sales?access_token=${process.env.GUMROAD_TOKEN}`);
      const j = await r.json();
      const sales = j.sales || [];
      m.salesCount = sales.length; m.revenueINR = Math.round(sales.reduce((a, s) => a + (s.price || 0), 0) / 100);
      m.sources.push('gumroad');
    } catch (e) { m.gumroadError = e.message; }
  }
  return m;
}
