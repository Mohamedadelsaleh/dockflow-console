import { InnerPage } from "@/components/inner";
import { Icon, I } from "@/components/icons";
import { getKpis, getShifts } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function PerformancePage() {
  const [kpis, shifts] = await Promise.all([getKpis(), getShifts()]);
  const bars = [
    { k: "On time", v: kpis.onTimePct, on: false },
    { k: "Utilisation", v: kpis.utilisation, on: false },
    { k: "Turnaround", v: Math.min(100, Math.round(kpis.turnaroundH * 3)), on: true },
    { k: "Terminals", v: kpis.terminals * 25, on: false },
  ];
  const thisWeek = shifts[0];

  return (
    <InnerPage
      active="performance"
      eyebrow="Performance"
      title="How the terminals are running"
      sub="Four numbers the operations desk watches every shift, measured across Rotterdam, Antwerp, Hamburg and Le Havre."
    >
      <div className="duo">
        <div className="panel perf">
          <div className="panel__h">
            <span className="ico"><Icon d={I.gauge} size={16} /></span>
            Performance overview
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

        <div className="stack">
          <div className="panel">
            <div className="panel__h"><span className="ico"><Icon d={I.cal} size={16} /></span>This week</div>
            <div className="frow"><span className="frow__k">Vessel calls</span><span className="frow__v">{thisWeek?.calls ?? 0}</span></div>
            <div className="frow"><span className="frow__k">Boxes handled</span><span className="frow__v">{(thisWeek?.boxes ?? 0).toLocaleString("en-US")}</span></div>
            <div className="frow"><span className="frow__k">Average turnaround</span><span className="frow__v">{thisWeek ? `${thisWeek.turnaroundH} h` : "—"}</span></div>
            <div className="frow"><span className="frow__k">Berth windows kept</span><span className="frow__v">{thisWeek?.berthKeptPct ?? 0}%</span></div>
          </div>
          <div className="panel">
            <div className="panel__h"><span className="ico"><Icon d={I.bolt} size={16} /></span>Note</div>
            <p style={{ fontSize: 13, color: "var(--ink-2)", marginTop: 8, lineHeight: 1.5 }}>
              Turnaround carries the accent because it is the one figure the shift is judged on. Everything else stays quiet.
            </p>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 14 }}>
        <div className="panel__h"><span className="ico"><Icon d={I.cal} size={16} /></span>Last shifts</div>
        <div className="tablehead" style={{ marginTop: 12 }}>
          <span>Week</span><span>Calls</span><span>Boxes</span>
        </div>
        {shifts.map((s) => (
          <div className="listrow" key={s.week}>
            <div className="listrow__code">{s.week}</div>
            <div className="listrow__meta">{s.calls} calls · {s.turnaroundH} h turnaround</div>
            <div className="listrow__meta">{s.boxes.toLocaleString("en-US")} boxes · {s.berthKeptPct}% kept</div>
          </div>
        ))}
      </div>
    </InnerPage>
  );
}
