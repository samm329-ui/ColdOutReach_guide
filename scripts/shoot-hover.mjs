// Fit-view hover captures: full cross-arc routes visible without camera flight.
// Usage: node scripts/shoot-hover.mjs [chromePort] [appPort]
import fs from "node:fs";

const chromePort = Number(process.argv[2] ?? 9333);
const appPort = Number(process.argv[3] ?? 3100);
const OUT = "artifacts/screenshots/after20";
fs.mkdirSync(OUT, { recursive: true });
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
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
const evalJs = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300));
  return r.result?.value;
};

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: `http://127.0.0.1:${appPort}` });
await sleep(1500);
// hydration probe (theme toggle flips back)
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

for (const call of ["call12", "call10", "call30"]) {
  await evalJs(`(() => {
    const g = document.querySelector('[data-node-id="${call}"]');
    if (!g) return 'NOT FOUND';
    g.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    return 'hovered ${call}';
  })()`);
  await sleep(1200);
  const r = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`${OUT}/hover-${call}-fit.png`, Buffer.from(r.data, "base64"));
  console.log("shot: hover-" + call + "-fit");
  await evalJs(`(() => {
    const g = document.querySelector('[data-node-id="${call}"]');
    g && g.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
    return 'unhovered';
  })()`);
  await sleep(600);
}
ws.close();
console.log("done");
