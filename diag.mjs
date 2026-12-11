import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"], headless: true });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await p.goto("http://localhost:3113/?t=21.9&shot=1", { waitUntil: "domcontentloaded" });
await new Promise(r => setTimeout(r, 3500));
console.log(JSON.stringify(await p.evaluate(() => {
  const bars = document.querySelector(".bars");
  const bar = document.querySelector(".bar");
  const fill = document.querySelector(".bar__fill");
  const perf = document.querySelector(".perf");
  const r = (e) => e ? { w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) } : null;
  return { bars: r(bars), bar: r(bar), fill: r(fill), perf: r(perf), fillH: fill ? getComputedStyle(fill).height : null, cls: perf?.className };
})));
await b.close();
