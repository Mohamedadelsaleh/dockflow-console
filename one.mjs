import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--disable-dev-shm-usage"], headless: true });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
p.on("requestfailed", r => console.log("FAIL", r.url().slice(0,80), r.failure()?.errorText));
try {
  const r = await p.goto("https://dockflow-cyan.vercel.app/", { waitUntil: "domcontentloaded", timeout: 60000 });
  console.log("status", r?.status());
} catch (e) { console.log("ERR", e.message); }
await new Promise(s=>setTimeout(s,3000));
console.log("title", await p.title());
await p.screenshot({ path: "shots/live2/probe.png" });
await b.close();
