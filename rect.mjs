import { spawn } from "node:child_process";
const PORT = 9231;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn("/usr/bin/google-chrome", ["--headless=new",`--remote-debugging-port=${PORT}`,"--no-sandbox","--disable-gpu","--hide-scrollbars","--force-device-scale-factor=1","--user-data-dir=/tmp/cdp-rect","about:blank"], { stdio: "ignore" });
for (let i=0;i<60;i++){ try{ const r=await fetch(`http://127.0.0.1:${PORT}/json/version`); if(r.ok) break; }catch{} await sleep(250); }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`,{method:"PUT"})).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((res,rej)=>{ws.addEventListener("open",res);ws.addEventListener("error",rej);});
let id=0; const pend=new Map();
ws.addEventListener("message",e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){const{resolve}=pend.get(m.id);pend.delete(m.id);resolve(m.result);}});
const send=(method,params={})=>{const i=++id;ws.send(JSON.stringify({id:i,method,params}));return new Promise(r=>pend.set(i,{resolve:r}));};
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride",{width:1440,height:1080,deviceScaleFactor:1,mobile:false});
await send("Page.navigate",{url:process.env.URL||"http://127.0.0.1:3200/?shot=1&t=22"});
await sleep(2600);
const sel = process.env.SEL || ".visual,.stagebox,.lower,.perf,.route,.map,.flat,.col.mid";
const r = await send("Runtime.evaluate",{expression:`JSON.stringify([...document.querySelectorAll(${JSON.stringify(sel)})].map(e=>{const b=e.getBoundingClientRect();return {c:e.className,x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)}}))`,returnByValue:true});
console.log(r.result.value);
chrome.kill("SIGKILL");
