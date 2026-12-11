import puppeteer from "puppeteer-core";
const base = "https://dockflow-cyan.vercel.app";
const out = "shots/live2";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--disable-dev-shm-usage","--font-render-hinting=none"], headless: true });
const routes = [["/","overview"],["/containers","containers"],["/performance","performance"],["/route","route"]];
const res = [];
for (const vp of [{n:"phone",w:390,h:844},{n:"desktop",w:1440,h:900}]) {
  const page = await b.newPage();
  await page.setViewport({ width: vp.w, height: vp.h, deviceScaleFactor: 1, isMobile: vp.w<500, hasTouch: vp.w<900 });
  for (const [r,n] of routes) {
    const resp = await page.goto(base + r, { waitUntil: "domcontentloaded", timeout: 60000 });
    await new Promise(s=>setTimeout(s, vp.n==="desktop"?2800:2200));
    const info = await page.evaluate(() => ({
      title: document.title,
      h1: document.querySelector(".pagehead__title")?.textContent ?? document.querySelector(".hero")?.textContent?.slice(0,24) ?? null,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      rows: document.querySelectorAll(".listrow, .call").length,
      kpi: [...document.querySelectorAll(".kpi__v")].map(e=>e.textContent),
    }));
    await page.screenshot({ path: `${out}/${n}-${vp.n}.png` });
    res.push({ route:r, vp:vp.n, status: resp?.status(), ...info });
  }
  await page.close();
}
await b.close();
console.log(JSON.stringify(res, null, 1));
