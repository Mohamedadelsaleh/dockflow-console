import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--disable-dev-shm-usage","--font-render-hinting=none"], headless: true });
const out = "shots/live2";
for (const vp of [{n:"phone",w:390,h:844},{n:"desktop",w:1440,h:900}]) {
  const p = await b.newPage();
  await p.setViewport({ width: vp.w, height: vp.h, isMobile: vp.w<500, hasTouch: vp.w<900 });
  let r = await p.goto("https://dockflow-cyan.vercel.app/?t=20&shot=1", { waitUntil: "domcontentloaded", timeout: 60000 });
  await new Promise(s=>setTimeout(s,2500));
  await p.screenshot({ path: `${out}/overview-${vp.n}.png` });
  console.log("overview", vp.n, r?.status());
  r = await p.goto("https://dockflow-cyan.vercel.app/containers", { waitUntil: "domcontentloaded", timeout: 60000 });
  await new Promise(s=>setTimeout(s,2000));
  const code = await p.evaluate(()=>document.querySelector(".listrow__code")?.textContent);
  await p.screenshot({ path: `${out}/containers-${vp.n}.png` });
  console.log("containers", vp.n, r?.status(), code);
  await p.close();
}
await b.close();
