import puppeteer from "puppeteer-core";
const base = process.env.BASE, out = "shots/v3";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--disable-dev-shm-usage","--font-render-hinting=none"], headless: true });
const page = await b.newPage();
await page.setViewport({ width: 1440, height: 900 });
const res = [];
for (const [r, n] of [["/containers","containers"],["/performance","performance"],["/route","route"]]) {
  const resp = await page.goto(base + r, { waitUntil: "domcontentloaded", timeout: 45000 });
  await new Promise(s => setTimeout(s, 2500));
  const info = await page.evaluate(() => ({ title: document.title, h1: document.querySelector(".pagehead__title")?.textContent, overflow: document.documentElement.scrollWidth - window.innerWidth, rows: document.querySelectorAll(".listrow, .call").length, kpi: [...document.querySelectorAll(".kpi__v")].map(e => e.textContent) }));
  await page.screenshot({ path: `${out}/${n}-desktop.png` });
  res.push({ route: r, status: resp?.status(), ...info });
}
await b.close();
console.log(JSON.stringify(res, null, 1));
