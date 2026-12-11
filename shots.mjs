import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";
const base = process.env.BASE ?? "http://localhost:3110";
const out = process.env.OUT ?? "shots";
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--disable-dev-shm-usage","--font-render-hinting=none"], headless: true });
const jobs = [
  { name: "phone-final", w: 390, h: 844, url: "/?t=21.9&shot=1", full: true },
  { name: "phone-early", w: 390, h: 844, url: "/?t=13.4&shot=1", full: true },
  { name: "desktop-final", w: 1440, h: 900, url: "/?t=21.9&shot=1", full: false },
];
for (const j of jobs) {
  const page = await browser.newPage();
  await page.setViewport({ width: j.w, height: j.h, deviceScaleFactor: 1, isMobile: j.w < 500, hasTouch: j.w < 900 });
  await page.goto(base + j.url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await new Promise(r => setTimeout(r, 4000));
  await page.screenshot({ path: `${out}/${j.name}.png`, fullPage: j.full });
  const dims = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: window.innerWidth, h: document.body.scrollHeight }));
  console.log(j.name, JSON.stringify(dims));
  await page.close();
}
await browser.close();
