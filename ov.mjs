import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--disable-dev-shm-usage","--font-render-hinting=none"], headless: true });
for (const vp of [{n:"phone",w:390,h:844},{n:"desktop",w:1440,h:900}]) {
  const p = await b.newPage();
  await p.setViewport({ width: vp.w, height: vp.h, isMobile: vp.w<500, hasTouch: vp.w<900 });
  const r = await p.goto("https://dockflow-cyan.vercel.app/?t=20&shot=1", { waitUntil: "domcontentloaded", timeout: 60000 });
  await new Promise(s=>setTimeout(s,3000));
  const info = await p.evaluate(()=>({title:document.title, overflow:document.documentElement.scrollWidth-window.innerWidth, stats:[...document.querySelectorAll(".stat .value")].map(e=>e.textContent)}));
  await p.screenshot({ path: `shots/live2/overview-${vp.n}.png` });
  console.log(vp.n, r?.status(), JSON.stringify(info));
  await p.close();
}
await b.close();
