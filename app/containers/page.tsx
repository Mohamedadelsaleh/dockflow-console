import { InnerPage } from "@/components/inner";
import { Icon, I } from "@/components/icons";
import { getBoxes, getKpis } from "@/lib/data";
import { setBoxState } from "@/lib/actions";

export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = {
  in_transit: "In transit",
  in_yard: "In the yard",
  cleared: "Cleared",
  delayed: "Delayed",
  on_hold: "On hold",
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "in_yard", label: "In the yard" },
  { key: "in_transit", label: "In transit" },
  { key: "cleared", label: "Cleared" },
  { key: "delayed", label: "Delayed" },
  { key: "on_hold", label: "On hold" },
];

export default async function ContainersPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const { state = "all" } = await searchParams;
  const [boxes, kpis] = await Promise.all([getBoxes(state), getKpis()]);

  return (
    <InnerPage
      active="containers"
      eyebrow="Containers"
      title="Every box in the yard and on the water"
      sub="The full list for the four terminals, with the state each box is in and where it is sitting right now. Change a state here and it is written to the database."
    >
      <div className="kpi">
        <div className="panel"><div className="kpi__k">Boxes tracked</div><div className="kpi__v">{kpis.boxes.toLocaleString("en-US")}</div></div>
        <div className="panel"><div className="kpi__k">In transit</div><div className="kpi__v">{kpis.inTransit}</div></div>
        <div className="panel"><div className="kpi__k">In the yard</div><div className="kpi__v">{kpis.inYard}</div></div>
        <div className="panel"><div className="kpi__k">Delayed</div><div className="kpi__v">{kpis.delayed}</div></div>
      </div>

      <div className="panel">
        <div className="panel__h">
          <span className="ico"><Icon d={I.box} size={16} /></span>
          Box list
          <span className="viewall">{boxes.length} shown</span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0 4px" }}>
          {FILTERS.map((f) => (
            <a
              key={f.key}
              href={f.key === "all" ? "/containers" : `/containers?state=${f.key}`}
              style={{
                fontSize: 12,
                fontWeight: 600,
                padding: "5px 10px",
                borderRadius: 999,
                textDecoration: "none",
                border: "1px solid rgba(20,18,14,.12)",
                background: state === f.key ? "var(--accent, #e8622a)" : "transparent",
                color: state === f.key ? "#fff" : "var(--ink-2)",
              }}
            >
              {f.label}
            </a>
          ))}
        </div>

        <div className="tablehead" style={{ marginTop: 12 }}>
          <span>Box</span><span>Terminal</span><span>State</span>
        </div>
        {boxes.map((b) => (
          <div className="listrow" key={b.code}>
            <div>
              <div className="listrow__code">{b.code}</div>
              <div className="listrow__meta">{b.spec}</div>
            </div>
            <div className="listrow__meta">{b.terminal}</div>
            <div className={b.state === "delayed" ? "late" : ""} style={{ fontSize: 12.5, fontWeight: 600 }}>
              {LABEL[b.state] ?? b.state}
              <form action={setBoxState} style={{ display: "flex", gap: 6, marginTop: 6 }}>
                <input type="hidden" name="code" value={b.code} />
                <select
                  name="state"
                  defaultValue={b.state}
                  style={{ fontSize: 11.5, padding: "3px 6px", borderRadius: 7, border: "1px solid rgba(20,18,14,.15)", background: "#fff", color: "var(--ink)" }}
                >
                  <option value="in_transit">In transit</option>
                  <option value="in_yard">In the yard</option>
                  <option value="cleared">Cleared</option>
                  <option value="on_hold">On hold</option>
                  <option value="delayed">Delayed</option>
                </select>
                <button
                  type="submit"
                  style={{ fontSize: 11.5, fontWeight: 600, padding: "3px 9px", borderRadius: 7, border: 0, background: "var(--ink, #14120e)", color: "#fff", cursor: "pointer" }}
                >
                  Save
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </InnerPage>
  );
}
