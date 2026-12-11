import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";
const base = process.env.BASE;
const out = process.env.OUT ?? "shots/v2";
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--disable-dev-shm-usage","--font-render-hinting=none"], headless: true });

const routes = ["/", "/containers", "/performance", "/route"];
const results = [];

// 1. every route loads, both layouts
for (const vp of [{ n: "phone", w: 390, h: 844 }, { n: "desktop", w: 1440, h: 900 }]) {
  const page = await browser.newPage();
  await page.setViewport({ width: vp.w, height: vp.h, deviceScaleFactor: 1, isMobile: vp.w < 500, hasTouch: vp.w < 900 });
  for (const r of routes) {
    const resp = await page.goto(base + r, { waitUntil: "domcontentloaded", timeout: 60000 });
    await new Promise(res => setTimeout(res, 2500));
    const info = await page.evaluate(() => ({
      title: document.title,
      h1: document.querySelector(".pagehead__title")?.textContent ?? document.querySelector(".hero")?.textContent?.slice(0, 40) ?? null,
      sw: document.documentElement.scrollWidth,
      cw: window.innerWidth,
      tabs: [...document.querySelectorAll(".tab")].map(t => t.textContent.trim()),
      mini: !!document.querySelector(".minitab__btn"),
    }));
    results.push({ vp: vp.n, route: r, status: resp?.status(), ...info });
  }
  await page.close();
}

// 2. phone: mini tab open + two inner pages reached through it
const phone = await browser.newPage();
await phone.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await phone.goto(base + "/", { waitUntil: "domcontentloaded" });
await new Promise(r => setTimeout(r, 2500));
await phone.click(".minitab__btn");
await new Promise(r => setTimeout(r, 600));
await phone.screenshot({ path: `${out}/phone-menu-open.png` });
const items = await phone.$$eval(".sheet__row", els => els.map(e => e.textContent));
await phone.$$eval(".sheet__row", els => els.find(e => e.textContent.includes("Containers")).click());
await new Promise(r => setTimeout(r, 2200));
await phone.screenshot({ path: `${out}/phone-containers.png` });
const afterContainers = await phone.evaluate(() => ({ url: location.pathname, h1: document.querySelector(".pagehead__title")?.textContent }));
await phone.click(".minitab__btn");
await new Promise(r => setTimeout(r, 500));
await phone.$$eval(".sheet__row", els => els.find(e => e.textContent.includes("Performance")).click());
await new Promise(r => setTimeout(r, 2200));
await phone.screenshot({ path: `${out}/phone-performance.png` });
const afterPerf = await phone.evaluate(() => ({ url: location.pathname, h1: document.querySelector(".pagehead__title")?.textContent }));
await phone.close();

// 3. desktop: tab strip, click each tab
const desk = await browser.newPage();
await desk.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
await desk.goto(base + "/", { waitUntil: "domcontentloaded" });
await new Promise(r => setTimeout(r, 3000));
await desk.screenshot({ path: `${out}/desktop-tabs.png` });
const nav = [];
for (const label of ["Containers", "Performance", "Route", "Overview"]) {
  await desk.$$eval(".tab", (els, l) => els.find(e => e.textContent.trim() === l).click(), label);
  await new Promise(r => setTimeout(r, 1800));
  nav.push({ clicked: label, landed: await desk.evaluate(() => location.pathname) });
}
await desk.close();
await browser.close();
console.log(JSON.stringify({ results, menu: items, afterContainers, afterPerf, nav }, null, 1));
