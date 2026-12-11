import { InnerPage } from "@/components/inner";
import { Icon, I } from "@/components/icons";
import { Terrain3D } from "@/components/terrain3d";
import { getVoyage } from "@/lib/data";
import { advanceCall } from "@/lib/actions";

export const dynamic = "force-dynamic";

const STATE_LABEL: Record<string, string> = { done: "Sailed", now: "Alongside", next: "Due" };

export default async function RoutePage() {
  const voyage = await getVoyage();
  const calls = voyage?.calls ?? [];
  const nowCall = calls.find((c) => c.state === "now");

  return (
    <InnerPage
      active="route"
      eyebrow="Route"
      title="The leg, port by port"
      sub="Where the vessel is on its rotation, what it has already called at and what is still ahead. Confirming a call writes to the database."
    >
      <div className="duo">
        <div className="panel">
          <div className="panel__h">
            <span className="ico"><Icon d={I.pin} size={16} /></span>
            Port calls
            <span className="viewall">{voyage ? `${voyage.code} · ${voyage.progress}%` : "no voyage"}</span>
          </div>
          {voyage ? (
            <p style={{ fontSize: 12.5, color: "var(--ink-2)", margin: "6px 0 2px" }}>
              {voyage.vessel} on the {voyage.service} service
            </p>
          ) : null}
          <div className="calls" style={{ marginTop: 8 }}>
            {calls.map((c) => (
              <div className="call" key={c.port}>
                <span className={"call__dot " + (c.state === "next" ? "" : c.state)} />
                <span className="call__port">{c.port}</span>
                <span className="call__time">
                  {STATE_LABEL[c.state] ?? c.state} · {c.state === "done" ? `sailed ${c.depart}` : `due ${c.arrive}`}
                </span>
              </div>
            ))}
          </div>

          {voyage && nowCall ? (
            <form action={advanceCall} style={{ marginTop: 14 }}>
              <input type="hidden" name="voyage" value={voyage.code} />
              <button
                type="submit"
                style={{ fontSize: 12.5, fontWeight: 600, padding: "7px 12px", borderRadius: 9, border: 0, background: "var(--ink, #14120e)", color: "#fff", cursor: "pointer" }}
              >
                Confirm arrival at {nowCall.port}
              </button>
            </form>
          ) : null}
        </div>
        <div className="panel route">
          <div className="panel__h"><span className="ico"><Icon d={I.pin} size={16} /></span>Route map</div>
          <div className="map" style={{ minHeight: 260 }}>
            <Terrain3D draw={1} />
          </div>
        </div>
      </div>
    </InnerPage>
  );
}
