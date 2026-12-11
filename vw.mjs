import puppeteer from "puppeteer-core";
const base = process.env.BASE, out = "shots/v3";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--disable-dev-shm-usage","--font-render-hinting=none"], headless: true });
const w = await b.newPage();
await w.setViewport({ width: 1440, height: 900 });
const read = () => w.evaluate(() => {
  const row = document.querySelector(".listrow");
  const sel = row.querySelector("select");
  return { code: row.querySelector(".listrow__code").textContent, selectValue: sel?.value, rowText: row.textContent.replace(/\s+/g, " ").trim().slice(0, 80) };
});
const st = async () => (await (await fetch(base + "/api/status")).json()).counts;
await w.goto(base + "/containers", { waitUntil: "domcontentloaded" });
await new Promise(s => setTimeout(s, 2000));
const before = await read();
const c1 = await st();
await w.screenshot({ path: `${out}/write-before.png` });
await w.select("form select", "cleared");
await w.click("form button[type=submit]");
await new Promise(s => setTimeout(s, 4000));
const after = await read();
const c2 = await st();
await w.screenshot({ path: `${out}/write-after.png` });
// reload to prove it persisted, not just a client repaint
await w.goto(base + "/containers", { waitUntil: "domcontentloaded" });
await new Promise(s => setTimeout(s, 2000));
const reloaded = await read();
// second write path: advance the voyage
await w.goto(base + "/route", { waitUntil: "domcontentloaded" });
await new Promise(s => setTimeout(s, 1800));
const vBefore = await w.evaluate(() => ({ label: document.querySelector(".viewall")?.textContent, calls: [...document.querySelectorAll(".call")].map(c => c.textContent.replace(/\s+/g, " ").trim()) }));
await w.screenshot({ path: `${out}/route-before.png` });
await w.click("form button[type=submit]");
await new Promise(s => setTimeout(s, 4000));
const vAfter = await w.evaluate(() => ({ label: document.querySelector(".viewall")?.textContent, calls: [...document.querySelectorAll(".call")].map(c => c.textContent.replace(/\s+/g, " ").trim()) }));
await w.screenshot({ path: `${out}/route-after.png` });
const c3 = await st();
await b.close();
console.log(JSON.stringify({ box: { before, after, reloaded }, counts: { before: c1, afterBox: c2, afterVoyage: c3 }, voyage: { before: vBefore, after: vAfter } }, null, 1));
