const { chromium } = require('/opt/node22/lib/node_modules/playwright');
exports.ouvrir = async (port, { W = 1000, H = 640, neuf = false, url = 'http://localhost:8123/troie/index.html', choix = { mode: 'bataille', camp: 1, hero: 'achille', dieu: 'zeus', niv: 1 } } = {}) => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:' + port), c = b.contexts()[0]; let p = c.pages().find(p => p.url().includes('/troie/'));
  if (p && !neuf) return { b, p };
  if (p) await p.close(); p = await c.newPage(); await p.setViewportSize({ width: W, height: H });
  p.on('pageerror', e => console.log('[err]', String(e).slice(0, 500)));
  { const s = await c.newCDPSession(p); await s.send('Network.enable'); await s.send('Network.setCacheDisabled', { cacheDisabled: true }); } await p.addInitScript(ch => { sessionStorage.setItem('kleos-relance', JSON.stringify(ch)); localStorage.setItem('kleos-ecole', '3'); let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, choix);
  await p.goto(url); await p.waitForFunction(() => window.troie, null, { timeout: 400000 }); await p.evaluate(() => troie.stop()); return { b, p };
};
