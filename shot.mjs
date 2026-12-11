import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";

const CHROME = "/usr/bin/google-chrome";
const PORT = 9226;
const OUT = process.env.OUT || "/downloads/dockflow/shots";
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, "--no-sandbox", "--disable-gpu",
  "--hide-scrollbars", "--disable-lcd-text", "--force-device-scale-factor=1",
  "--user-data-dir=/tmp/cdp-dockflow", "about:blank",
], { stdio: "ignore" });

async function waitChrome() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) return; } catch {}
    await sleep(250);
  }
  throw new Error("chrome did not start");
}

class Conn {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.events = [];
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
      } else if (m.method) this.events.push(m);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async waitEvent(method, timeout = 25000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const i = this.events.findIndex((e) => e.method === method);
      if (i >= 0) return this.events.splice(i, 1)[0];
      await sleep(50);
    }
    return null;
  }
}

async function shot({ name, url, width, theme, full = true }) {
  const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" });
  const target = await r.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener("open", res); ws.addEventListener("error", rej); });
  const c = new Conn(ws);
  await c.send("Page.enable");
  await c.send("Runtime.enable");
  await c.send("Emulation.setDeviceMetricsOverride", { width, height: width < 500 ? 844 : Number(process.env.H || 1080), deviceScaleFactor: 1, mobile: width < 500 });
  if (theme) await c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  await c.send("Page.navigate", { url });
  await c.waitEvent("Page.loadEventFired");
  await c.send("Runtime.evaluate", { expression: "document.fonts.ready", awaitPromise: true });
  await sleep(1600);
  const rectJson = await c.send("Runtime.evaluate", {
    expression: "JSON.stringify(document.querySelector('.canvas').getBoundingClientRect())",
    returnByValue: true,
  });
  const r0 = JSON.parse(rectJson.result.value);
  const clip = { x: Math.round(r0.x), y: Math.round(r0.y), width: Math.round(r0.width), height: Math.round(r0.height), scale: 1 };
  const height = clip.height;
  const res = await c.send("Page.captureScreenshot", { format: "png", clip });
  const file = `${OUT}/${name}.png`;
  writeFileSync(file, Buffer.from(res.data, "base64"));
  console.log(`${name}  ${width}x${height}  theme=${theme}  -> ${file}`);
  ws.close();
  await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`);
  await sleep(150);
}

const APP = process.env.APP || "http://127.0.0.1:3200";
const routes = [{ tag: "home", path: "/" }];
const shots = [];
for (const theme of ["light"]) {
  for (const width of [1440]) {
    for (const r of routes) shots.push({ name: `${r.tag}-${theme}-${width}`, url: `${APP}${r.path}`, width, theme });
  }
}
for (const m of (process.env.MOMENTS || "").split(",").filter(Boolean))
  shots.push({ name: `moment-${m.replace(".", "_")}-light-1440`, url: `${APP}/?shot=1&t=${m}`, width: 1440, theme: "light" });
if (process.env.EXTRA) {
  for (const theme of ["light"]) for (const width of [1440])
    shots.push({ name: `extra-${process.env.EXTRA_TAG || "page"}-${theme}-${width}`, url: `${APP}${process.env.EXTRA}`, width, theme });
}

try {
  await waitChrome();
  const list = process.env.ONLY ? shots.filter((s) => s.name.startsWith(process.env.ONLY)) : shots;
  for (const s of list) {
    try { await shot(s); } catch (e) { console.log(`FAILED ${s.name}: ${e.message}`); }
  }
} finally { chrome.kill("SIGKILL"); }
