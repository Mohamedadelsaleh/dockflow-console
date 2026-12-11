"use client";
import { useEffect, useRef, useState } from "react";
import { Stage } from "@/components/stage";
import { Icon, I } from "@/components/icons";
import { Container3D } from "@/components/container3d";
import { Terrain3D } from "@/components/terrain3d";
import { Chrome, Rail } from "@/components/chrome";

const DUR = 22;

const STATE_LABEL: Record<string, string> = {
  in_transit: "In Transit",
  in_yard: "In Yard",
  cleared: "Cleared",
  delayed: "Delayed",
  on_hold: "On Hold",
};



const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v: number) => 1 - Math.pow(1 - clamp(v), 3);
const seg = (t: number, from: number, to: number) => ease((t - from) / (to - from));

/* the headline types out between 3.6s and 5.0s */
const HEAD = [
  { ch: "D", c: "ai" }, { ch: "F", c: "ai" }, { ch: "_", c: "cur", cur: true },
  { ch: "\u2009", c: "" }, { ch: "\u2192", c: "arrow" }, { ch: "\u2009", c: "" },
  { ch: "P", c: "" }, { ch: "o", c: "" }, { ch: "r", c: "" }, { ch: "t", c: "" },
  { ch: "\n", c: "" },
  { ch: "O", c: "" }, { ch: "p", c: "" }, { ch: "e", c: "" }, { ch: "r", c: "" }, { ch: "a", c: "" }, { ch: "t", c: "" }, { ch: "i", c: "" }, { ch: "o", c: "" }, { ch: "n", c: "" }, { ch: "s", c: "" },
  { ch: "\u2009", c: "" }, { ch: "H", c: "" }, { ch: "u", c: "" }, { ch: "b", c: "" },
];

type Props = {
  kpis: { boxes: number; inTransit: number; inYard: number; delayed: number; utilisation: number; onTimePct: number; turnaroundH: number; terminals: number };
  boxes: { code: string; spec: string; terminal: string; state: string }[];
};

export default function HomeClient({ kpis, boxes }: Props) {
  const stats = [
    { icon: I.box2, label: "Boxes Tracked", value: kpis.boxes.toLocaleString("en-US") },
    { icon: I.temp, label: "In Transit", value: String(kpis.inTransit) },
    { icon: I.drop, label: "In The Yard", value: String(kpis.inYard) },
    { icon: I.cal, label: "Delayed", value: String(kpis.delayed) },
  ];

  const lead = boxes[0];
  const record = [
    { icon: I.flatcar, k: "Type", v: lead?.spec ?? "40ft High Cube" },
    { icon: I.weight, k: "Tare Weight", v: "3,780 kg" },
    { icon: I.status, k: "Status", v: lead ? STATE_LABEL[lead.state] ?? lead.state : "Cleared for loading" },
    { icon: I.box, k: "Max Payload", v: "30,480 kg" },
    { icon: I.cube, k: "Capacity", v: "2 TEU · 76 m³" },
  ];

  const recent = boxes.slice(0, 4).map((b) => ({
    code: b.code,
    spec: b.spec,
    yard: b.terminal,
    state: STATE_LABEL[b.state] ?? b.state,
    tag: b.state === "delayed" ? "Delayed" : b.state === "in_transit" ? "Active" : "",
  }));

  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [shot, setShot] = useState(false);
  const raf = useRef(0);
  const last = useRef(0);

  /* ?t=12.5 seeks the timeline, ?shot=1 hides the scrubber, for captures */
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const qs = q.get("t");
    if (qs !== null && !Number.isNaN(parseFloat(qs))) { setPlaying(false); setT(parseFloat(qs)); }
    if (q.has("shot")) setShot(true);
  }, []);

  useEffect(() => {
    const tick = (now: number) => {
      if (!last.current) last.current = now;
      const dt = (now - last.current) / 1000;
      last.current = now;
      if (playing) {
        setT((v) => {
          const n = v + dt;
          if (n >= DUR) { setPlaying(false); return DUR; }
          return n;
        });
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]);

  /* wireframe until each block's start, then it resolves */
  const on = (start: number) => (t >= start ? " rv" : " sk");
  const st = (start: number) => ({ "--st": `${start}s` } as React.CSSProperties);

  const typed = Math.round(seg(t, 3.6, 5.0) * HEAD.length);
  const sp = seg(t, 4.2, 5.8);
  const statVal = (v: string) => {
    const m = v.match(/^([\d,]+)(.*)$/);
    if (!m) return t > 5.4 ? v : "";
    const n = parseInt(m[1].replace(/,/g, ""), 10);
    return `${Math.round(n * sp)}${m[2]}`;
  };
  const typing = t > 3.4 && t < 5.1;
  const caret = t < 5.1 || Math.floor(t * 2) % 2 === 0;

  const gauge = (from: number, to: number) => Math.round(from + (to - from) * seg(t, 13.0, 17.0));
  const bars = [
    { k: "On time", v: gauge(40, kpis.onTimePct), on: false },
    { k: "Utilisation", v: gauge(38, kpis.utilisation), on: false },
    { k: "Turnaround", v: gauge(0, Math.min(100, Math.round(kpis.turnaroundH * 3))), on: true },
    { k: "Terminals", v: gauge(0, kpis.terminals * 25), on: false },
  ];

  const zoom = (() => {
    const push = seg(t, 9.5, 12.5);
    const pull = seg(t, 17.0, 20.5);
    return 22.6 - 4.7 * push + 4.7 * pull;
  })();

  const mapDraw = seg(t, 12.0, 14.2);
  const chat = 0; // the chat pill covered the container header; the reference has no floating bar in the final state

  return (
    <Stage>
      <div className={"win" + (shot ? " hideui" : "")} style={{ "--t": `${t}s` } as React.CSSProperties}>
        <Chrome active="overview" />

        <div className="body">
          <Rail active="overview" />

          <div className="col">
            <h1 className={"hero" + on(3.4)} style={st(3.4)}>
              {HEAD.map((h, i) => {
                if (h.ch === "\n") return <br key={i} />;
                if ((h as { cur?: boolean }).cur && t > 5.2) return null;
                const shown = i < typed;
                return (
                  <span
                    key={i}
                    className={h.c}
                    style={{ opacity: shown ? 1 : 0, transition: "none" }}
                  >
                    {h.ch}
                    {typing && i === typed - 1 ? <i className="caret" style={{ opacity: caret ? 1 : 0 }} /> : null}
                  </span>
                );
              })}
            </h1>

            <div className="stats">
              {stats.map((s, i) => (
                <div className={"stat" + on(3.8 + i * 0.08)} style={st(3.8 + i * 0.08)} key={s.label}>
                  <div className="top">
                    <span className="ico"><Icon d={s.icon} size={17} /></span>
                    <Icon d={I.out} size={15} />
                  </div>
                  <div className="label">{s.label}</div>
                  <div className="value" style={s.value.length > 6 ? { fontSize: 18 } : undefined}>{statVal(s.value)}</div>
                </div>
              ))}
            </div>

            <div className={"panel flat" + on(5.2)} style={st(5.2)}>
              <div className="panel__h">
                <span className="ico"><Icon d={I.flatcar} size={16} /></span>
                Container Record
                <span className="more"><Icon d={I.dots} size={18} /></span>
              </div>
              <div className="flat__id">Container ID</div>
              <div className="flat__code">#{lead ? lead.code.replace(/\s+/g, "") : "DFDU5182044"}</div>
              <div className="flat__photo" />
              <div className="flat__rows">
                {record.map((r) => (
                  <div className="frow" key={r.k}>
                    <span className="frow__k"><Icon d={r.icon} size={15} />{r.k}</span>
                    <span className="frow__v">{r.v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="col mid">
            <div className={"panel visual" + on(7.0)} style={st(7.0)}>
              <div className="panel__h">
                <span className="ico"><Icon d={I.box} size={16} /></span>
                Container Visual
                <span className="chip3d">3D View</span>
              </div>
              <div className="stagebox" id="stage3d">
                <Container3D zoom={zoom} />
              </div>
              <div className="visual__ctl">
                <span className="rbtn"><Icon d={I.minus} size={16} /></span>
                <span className="rbtn"><Icon d={I.plus} size={16} /></span>
                <span className="reset"><Icon d={I.reset} size={15} /> Reset View</span>
                <span className="nav"><Icon d={I.chev} size={16} /></span>
                <span className="nav"><Icon d={I.chev} size={16} /></span>
              </div>
            </div>

            <div className="lower">
              <div className={"panel perf" + on(12.6)} style={st(12.6)}>
                <div className="panel__h">
                  <span className="ico"><Icon d={I.gauge} size={16} /></span>
                  Performance Overview
                  <span className="more"><Icon d={I.dots} size={18} /></span>
                </div>
                <div className="bars">
                  {bars.map((b) => (
                    <div className={"bar" + (b.on ? " on" : "")} key={b.k}>
                      <span className="bar__k">{b.k}</span>
                      <span className="bar__fill" style={{ height: `${b.v}%` }} />
                      <span className="bar__v">{b.v}%</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className={"panel route" + on(12.8)} style={st(12.8)}>
                <div className="panel__h">
                  <span className="ico"><Icon d={I.pin} size={16} /></span>
                  Route map
                </div>
                <div className="map">
                  <Terrain3D draw={mapDraw} />
                  <span className="zoom"><Icon d={I.minus} size={14} /></span>
                  <span className="zoom plus"><Icon d={I.plus} size={14} /></span>
                </div>
              </div>
            </div>
          </div>

          <div className="col right">
            <div className={"panel rec" + on(12.9)} style={st(12.9)}>
              <div className="panel__h">
                <span className="ico"><Icon d={I.box} size={16} /></span>
                Recent Containers
                <span className="viewall">View All</span>
              </div>
              <div className="rec__list">
                {recent.map((r) => (
                  <div className="rcard" key={r.code}>
                    <div className="rcard__top">
                      <div>
                        <div className="rcard__code">{r.code}</div>
                        <div className="rcard__spec">{r.spec}</div>
                      </div>
                      {r.tag ? <span className={"tag" + (r.tag === "Delayed" ? " warn" : "")}>{r.tag}</span> : null}
                    </div>
                    <div className="rcard__img" />
                    <div className="rcard__bot">
                      <span>{r.yard}</span>
                      <span className={r.state.startsWith("Delayed") ? "late" : ""}>{r.state}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="chatbar" style={{ opacity: chat, transform: `translate(-50%, ${(1 - chat) * 18}px)` }}>
          <span className="chatbar__ic"><Icon d={I.chat} size={17} /></span>
          Ask Dockflow about this shipment
          <span className="chatbar__send">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h14M12 5l7 7-7 7" /></svg>
          </span>
        </div>

        <div className="scrub">
          <input
            type="range"
            min={0}
            max={DUR}
            step={0.05}
            value={t}
            onChange={(e) => { setPlaying(false); setT(parseFloat(e.target.value)); }}
          />
          <button className="playbtn" onClick={() => { if (t >= DUR) setT(0); setPlaying(!playing); }}>
            {playing ? "Pause" : "Play"}
          </button>
          <span className="tc">{t.toFixed(1)}s</span>
        </div>
      </div>

    </Stage>
  );
}
