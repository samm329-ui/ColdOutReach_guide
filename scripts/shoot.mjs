// CDP screenshot + layout-check driver (Node 24: global fetch + WebSocket).
// Usage: node scripts/shoot.mjs <outDir> [chromePort] [appPort]
// Requires: chrome launched with --remote-debugging-port=<chromePort>, dev server on <appPort>.
import fs from "node:fs";
import path from "node:path";

const outDir = process.argv[2] ?? "artifacts/screenshots/after";
const chromePort = Number(process.argv[3] ?? 9333);
const appPort = Number(process.argv[4] ?? 3100);
const APP = `http://127.0.0.1:${appPort}`;
fs.mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect() {
  // Create a fresh target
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
  return { ws, send };
}

async function evalJs(send, expression) {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error("eval failed: " + JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result?.value;
}

const clickByText = (t) => `(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)})); if(!b) return 'NOT FOUND'; b.click(); return 'clicked '+b.textContent.trim().slice(0,40); })()`;
const clickNode = (id) => `(() => { const g=document.querySelector('[data-node-id="${id}"]'); if(!g) return 'NOT FOUND'; g.dispatchEvent(new MouseEvent('click',{bubbles:true})); return 'clicked node ${id}'; })()`;

async function shot(send, name) {
  const r = await send("Page.captureScreenshot", { format: "png" });
  const file = path.join(outDir, name + ".png");
  fs.writeFileSync(file, Buffer.from(r.data, "base64"));
  console.log("shot:", name);
}

async function layoutCheck(send, label) {
  const v = await evalJs(send, `(() => {
    const de = document.documentElement;
    const svg = document.querySelector('svg[viewBox]');
    const r = svg ? svg.getBoundingClientRect() : null;
    return {
      innerW: window.innerWidth, innerH: window.innerHeight,
      docScrollW: de.scrollWidth, bodyScrollW: document.body.scrollWidth,
      hOverflow: de.scrollWidth > window.innerWidth + 1 || document.body.scrollWidth > window.innerWidth + 1,
      svgRect: r ? { w: Math.round(r.width), h: Math.round(r.height) } : null,
    };
  })()`);
  console.log(`layout[${label}]:`, JSON.stringify(v));
  return v;
}

const { ws, send } = await connect();
await send("Page.enable");
await send("Runtime.enable");

// SSR paints instantly but React handlers attach at hydration; clicking
// before that silently does nothing. Probe with the theme toggle (click →
// data-theme flips → click back) until it responds, max ~20s.
async function waitHydrated(send) {
  // Async probe: open Help, poll for its content (React commits async),
  // then Escape-close. Resolves 'hydrated' once handlers respond.
  const probe = `(async () => {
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
  })()`;
  for (let i = 0; i < 8; i++) {
    try {
      const r = await evalJs(send, probe);
      if (r === "hydrated") return true;
    } catch { /* page still loading */ }
    await sleep(400);
  }
  return false;
}

async function scenario({ name, width, height, mobile, actions = [] }) {
  await send("Emulation.setDeviceMetricsOverride", {
    width, height, deviceScaleFactor: 1, mobile: !!mobile,
  });
  await send("Page.navigate", { url: APP });
  await sleep(1500);
  const ok = await waitHydrated(send);
  console.log(name, "hydrated:", ok);
  await sleep(500);
  for (const a of actions) {
    if (a.clickText) console.log(name, await evalJs(send, clickByText(a.clickText)));
    if (a.clickNode) console.log(name, await evalJs(send, clickNode(a.clickNode)));
    if (a.eval) console.log(name, await evalJs(send, a.eval));
    await sleep(a.wait ?? 1600);
  }
  await layoutCheck(send, name);
  await shot(send, name);
}

// Desktop scenarios (1440x900)
await scenario({ name: "desktop-1440-fit", width: 1440, height: 900 });
await scenario({ name: "desktop-1440-region", width: 1440, height: 900, actions: [{ clickNode: "part2", wait: 2200 }] });
await scenario({ name: "desktop-1440-drills", width: 1440, height: 900, actions: [{ clickNode: "part7", wait: 2200 }] });
await scenario({ name: "desktop-1440-selected-call", width: 1440, height: 900, actions: [{ clickNode: "call7", wait: 2600 }] });
await scenario({ name: "desktop-1440-selected-card", width: 1440, height: 900, actions: [{ clickNode: "part2", wait: 2600 }] });
await scenario({ name: "desktop-1440-call6", width: 1440, height: 900, actions: [{ clickNode: "call6", wait: 2600 }] });
await scenario({ name: "desktop-1440-call8", width: 1440, height: 900, actions: [{ clickNode: "call8", wait: 2600 }] });
await scenario({ name: "desktop-1440-call10", width: 1440, height: 900, actions: [{ clickNode: "call10", wait: 2600 }] });
await scenario({ name: "desktop-1440-call12", width: 1440, height: 900, actions: [{ clickNode: "call12", wait: 2600 }] });
await scenario({
  name: "desktop-1440-wheel-rotated", width: 1440, height: 900,
  actions: [{
    eval: `(async () => {
      const hub = document.querySelector('[data-node-id="callInfo"]');
      const wrap = hub ? hub.closest('div') : null;
      if (!hub || !wrap) return 'NOT FOUND';
      const r = hub.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const R = 150, id = 99;
      const ev = (type, x, y) => new PointerEvent(type, { bubbles: true, pointerId: id, clientX: x, clientY: y, isPrimary: true });
      const pt = (a) => ({ x: cx + Math.sin(a) * R, y: cy - Math.cos(a) * R });
      const p0 = pt(0);
      wrap.dispatchEvent(ev('pointerdown', p0.x, p0.y));
      for (let i = 1; i <= 10; i++) {
        const p = pt(i * 0.06);
        wrap.dispatchEvent(ev('pointermove', p.x, p.y));
        await new Promise(res => setTimeout(res, 40));
      }
      const pEnd = pt(0.6);
      wrap.dispatchEvent(ev('pointerup', pEnd.x, pEnd.y));
      return 'rotated by ~0.6rad';
    })()`,
    wait: 1800,
  }],
});
await scenario({ name: "desktop-1440-call8-midflight", width: 1440, height: 900, actions: [{ clickNode: "call8", wait: 450 }] });
await scenario({ name: "desktop-1440-part8unit3", width: 1440, height: 900, actions: [{ clickNode: "refUnit3", wait: 2600 }] });
await scenario({ name: "desktop-1440-panel-phrasecat", width: 1440, height: 900, actions: [{ clickNode: "cat2", wait: 2400 }] });
await scenario({ name: "desktop-1440-panel-drill", width: 1440, height: 900, actions: [{ clickNode: "drillB", wait: 2400 }] });
await scenario({ name: "desktop-1440-panel-reftable", width: 1440, height: 900, actions: [{ clickNode: "refTable", wait: 2400 }] });
await scenario({ name: "desktop-1440-panel-part8", width: 1440, height: 900, actions: [{ clickNode: "part8", wait: 2400 }] });


// Mobile scenarios (390x844)
await scenario({ name: "mobile-390-fit", width: 390, height: 844, mobile: true });
await scenario({ name: "mobile-390-selected-call", width: 390, height: 844, mobile: true, actions: [{ clickNode: "call7", wait: 2000 }] });

// Viewport matrix overflow checks
for (const w of [360, 390, 430, 768, 1024, 1920]) {
  const h = w < 768 ? 800 : 900;
  await scenario({ name: `matrix-${w}`, width: w, height: h, mobile: w < 768 });
}

await send("Emulation.clearDeviceMetricsOverride");
ws.close();
console.log("done ->", outDir);
