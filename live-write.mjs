import puppeteer from "puppeteer-core";
const base = "https://dockflow-cyan.vercel.app";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--disable-dev-shm-usage","--font-render-hinting=none"], headless: true });
const w = await b.newPage();
await w.setViewport({ width: 1440, height: 900 });
// missing shot
let r = await w.goto(base + "/route", { waitUntil: "domcontentloaded", timeout: 60000 });
await new Promise(s=>setTimeout(s,2500));
await w.screenshot({ path: "shots/live2/route-desktop.png" });
console.log("route desktop status", r?.status());
// write 1: box state
await w.goto(base + "/containers", { waitUntil: "domcontentloaded", timeout: 60000 });
await new Promise(s=>setTimeout(s,2000));
const read = () => w.evaluate(() => { const row=document.querySelector(".listrow"); return {code:row.querySelector(".listrow__code").textContent, sel:row.querySelector("select")?.value}; });
const before = await read();
await w.screenshot({ path: "shots/live2/write-before.png" });
await w.select("form select", "on_hold");
await w.click("form button[type=submit]");
await new Promise(s=>setTimeout(s,5000));
await w.goto(base + "/containers", { waitUntil: "domcontentloaded", timeout: 60000 });
await new Promise(s=>setTimeout(s,2000));
const afterReload = await read();
await w.screenshot({ path: "shots/live2/write-after.png" });
// write 2: voyage call
await w.goto(base + "/route", { waitUntil: "domcontentloaded", timeout: 60000 });
await new Promise(s=>setTimeout(s,2000));
const vB = await w.evaluate(()=>[...document.querySelectorAll(".call")].map(c=>c.textContent.replace(/\s+/g," ").trim()));
await w.click("form button[type=submit]");
await new Promise(s=>setTimeout(s,5000));
const vA = await w.evaluate(()=>[...document.querySelectorAll(".call")].map(c=>c.textContent.replace(/\s+/g," ").trim()));
await w.screenshot({ path: "shots/live2/route-after.png" });
await b.close();
console.log(JSON.stringify({ before, afterReload, voyageBefore: vB, voyageAfter: vA }, null, 1));
