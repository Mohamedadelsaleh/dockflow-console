"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, I } from "./icons";

export const ROUTES = [
  { href: "/", key: "overview", label: "Overview", blurb: "Live box, yard and voyage figures" },
  { href: "/containers", key: "containers", label: "Containers", blurb: "Every box in the yard and on the water" },
  { href: "/performance", key: "performance", label: "Performance", blurb: "On time, utilisation, turnaround, dwell" },
  { href: "/route", key: "route", label: "Route", blurb: "The vessel's leg and its port calls" },
];

function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Dockflow home">
      <span className="brandmark">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#111113" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.4 6.6h17.2" />
          <path d="M3.4 12h11.4" />
          <path d="M3.4 17.4h6.2" />
          <circle cx="18.2" cy="17.4" r="2.4" />
        </svg>
      </span>
      Dockflow
    </Link>
  );
}

export function Chrome({ active }: { active: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = ROUTES.find((r) => r.key === active) ?? ROUTES[0];

  useEffect(() => { setOpen(false); }, [pathname]);

  return (
    <>
      <header className="top">
        <Brand />

        <div className="search">
          <span className="chip">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m9 6 6 6-6 6" /></svg>
          </span>
          <span className="field">
            Track container <b>#PSDU 518204</b>
          </span>
          <span className="tool" style={{ width: 34, height: 34, background: "transparent" }}>
            <Icon d={I.chev} size={16} />
          </span>
          <span className="tool" style={{ width: 34, height: 34, background: "transparent" }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3Z" /></svg>
          </span>
        </div>

        <div className="tools">
          <span className="tool"><Icon d={I.moon} /></span>
          <span className="tool"><Icon d={I.sun} /></span>
          <span className="tool"><Icon d={I.bell} /></span>
          <span className="tool"><Icon d={I.chat} /></span>
          <span className="avatar" />
        </div>
      </header>

      <nav className="tabs" aria-label="Pages">
        {ROUTES.map((r) => (
          <Link
            key={r.href}
            href={r.href}
            aria-current={r.key === active ? "page" : undefined}
            className={"tab" + (r.key === active ? " on" : "")}
          >
            {r.label}
          </Link>
        ))}
      </nav>

      <div className="minitab">
        <button
          type="button"
          className="minitab__btn"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h10" /></svg>
          {current.label}
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" style={{ transform: open ? "rotate(180deg)" : "none" }}><path d="m6 9 6 6 6-6" /></svg>
        </button>

        {open && (
          <div className="sheet" role="menu" aria-label="All pages">
            {ROUTES.map((r) => (
              <Link key={r.href} href={r.href} role="menuitem" className={"sheet__row" + (r.key === active ? " on" : "")}>
                <span className="sheet__label">{r.label}</span>
                <span className="sheet__blurb">{r.blurb}</span>
                {r.key === active && <span className="sheet__dot" aria-hidden />}
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function Rail({ active }: { active: string }) {
  const icons: Record<string, React.ReactNode> = {
    overview: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8Z" />,
    containers: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M7 6v12M12 6v12M17 6v12" /></>,
    performance: <><path d="M4 19V9M10 19V5M16 19v-7M22 19H2" /></>,
    route: <><path d="M5 19c4 0 4-14 8-14s4 8 6 8" /><circle cx="5" cy="19" r="2" /><circle cx="19" cy="13" r="2" /></>,
  };
  return (
    <nav className="rail" aria-label="Sections">
      {ROUTES.map((r) => (
        <Link key={r.href} href={r.href} className={"ic" + (r.key === active ? " on" : "")} aria-label={r.label} title={r.label}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[r.key]}</svg>
        </Link>
      ))}
    </nav>
  );
}
