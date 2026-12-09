// Targeted capture: drag-rotate the wheel, verify labels stay upright.
import fs from "node:fs";
const chromePort = 9333, appPort = 3100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = await fetch(`http://127.0.0.1:${chromePort}/json/new?about:blank`, { method: "PUT" });
const target = await res.json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res2, rej) => { ws.onopen = res2; ws.onerror = rej; });
let id = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error))); else resolve(msg.result);
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const mid = ++id; pending.set(mid, { resolve, reject });
  ws.send(JSON.stringify({ id: mid, method, params }));
});
const evalJs = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result?.value;
};
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: `http://127.0.0.1:${appPort}` });
await sleep(1500);
await evalJs(`(async () => {
  const btn = [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label')||'').toLowerCase().includes('help'));
  if (!btn) return 'missing';
  btn.click();
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 100));
    if (document.body.innerText.includes('Canvas Controls')) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return 'hydrated';
    }
  }
  return 'waiting';
})()`);
const out = await evalJs(`(async () => {
  const hub = document.querySelector('[data-node-id="callInfo"]');
  const wrap = hub.closest('div');
  const r = hub.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const ev = (type, x, y) => new PointerEvent(type, { bubbles: true, pointerId: 99, clientX: x, clientY: y, isPrimary: true });
  const pt = (a) => ({ x: cx + Math.sin(a) * 150, y: cy - Math.cos(a) * 150 });
  const p0 = pt(0);
  wrap.dispatchEvent(ev('pointerdown', p0.x, p0.y));
  for (let i = 1; i <= 10; i++) {
    const p = pt(i * 0.06);
    wrap.dispatchEvent(ev('pointermove', p.x, p.y));
    await new Promise(res => setTimeout(res, 40));
  }
  const pEnd = pt(0.6);
  wrap.dispatchEvent(ev('pointerup', pEnd.x, pEnd.y));
  await new Promise(res => setTimeout(res, 1200));
  const gs = [...document.querySelectorAll('g[transform^="rotate"]')];
  return gs.map(g => g.getAttribute('transform')).join(' | ');
})()`);
console.log("rotation:", out);
const shot = await send("Page.captureScreenshot", { format: "png" });
fs.mkdirSync("artifacts/screenshots/after20", { recursive: true });
fs.writeFileSync("artifacts/screenshots/after20/desktop-1440-wheel-rotated.png", Buffer.from(shot.data, "base64"));
console.log("shot saved");
ws.close();
