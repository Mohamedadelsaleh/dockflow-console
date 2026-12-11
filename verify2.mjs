import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";
const base = process.env.BASE;
const out = process.env.OUT ?? "shots/v3";
mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--disable-dev-shm-usage","--font-render-hinting=none"], headless: true });
const routes = ["/", "/containers", "/performance", "/route"];
const name = { "/": "overview", "/containers": "containers", "/performance": "performance", "/route": "route" };
const results = [];

for (const vp of [{ n: "phone", w: 390, h: 844 }, { n: "desktop", w: 1440, h: 900 }]) {
  const page = await b.newPage();
  await page.setViewport({ width: vp.w, height: vp.h, deviceScaleFactor: 1, isMobile: vp.w < 500, hasTouch: vp.w < 900 });
  for (const r of routes) {
    const resp = await page.goto(base + r, { waitUntil: "domcontentloaded", timeout: 60000 });
    await new Promise(res => setTimeout(res, vp.n === "desktop" ? 3000 : 2200));
    const info = await page.evaluate(() => ({
      title: document.title,
      h1: document.querySelector(".pagehead__title")?.textContent ?? document.querySelector(".hero")?.textContent?.slice(0, 30) ?? null,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      rows: document.querySelectorAll(".listrow, .call").length,
      kpi: [...document.querySelectorAll(".kpi__v")].map(e => e.textContent),
    }));
    await page.screenshot({ path: `${out}/${name[r]}-${vp.n}.png`, fullPage: false });
    results.push({ vp: vp.n, route: r, status: resp?.status(), ...info });
  }
  await page.close();
}

// write proof 1: change a box state through the form (server action)
const w = await b.newPage();
await w.setViewport({ width: 1440, height: 900 });
await w.goto(base + "/containers", { waitUntil: "domcontentloaded" });
await new Promise(r => setTimeout(r, 2000));
const before = await w.evaluate(() => {
  const row = document.querySelector(".listrow");
  return { code: row.querySelector(".listrow__code").textContent, state: row.querySelector(".listrow__meta ~ div")?.textContent?.trim() ?? row.textContent.slice(-40) };
});
await w.screenshot({ path: `${out}/write-before.png` });
await w.select("form select", "cleared");
await Promise.all([w.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => {}), w.click("form button[type=submit]")]);
await new Promise(r => setTimeout(r, 2500));
const after = await w.evaluate(() => {
  const row = document.querySelector(".listrow");
  return { code: row.querySelector(".listrow__code").textContent, text: row.textContent.replace(/\s+/g, " ").slice(0, 90) };
});
await w.screenshot({ path: `${out}/write-after.png` });
const st1 = await (await fetch(base + "/api/status")).json();

// write proof 2: advance the voyage call
await w.goto(base + "/route", { waitUntil: "domcontentloaded" });
await new Promise(r => setTimeout(r, 1800));
const vBefore = await w.evaluate(() => document.querySelector(".viewall")?.textContent ?? null);
await w.screenshot({ path: `${out}/route-before.png` });
await Promise.all([w.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => {}), w.click("form button[type=submit]")]);
await new Promise(r => setTimeout(r, 2500));
const vAfter = await w.evaluate(() => document.querySelector(".viewall")?.textContent ?? null);
await w.screenshot({ path: `${out}/route-after.png` });
const st2 = await (await fetch(base + "/api/status")).json();
await w.close();
await b.close();
console.log(JSON.stringify({ results, box: { before, after }, events: [st1.counts.events, st2.counts.events], voyage: { before: vBefore, after: vAfter } }, null, 1));
