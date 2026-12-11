"use client";
import { useEffect, useRef, useState } from "react";

export function Stage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => {
      if (window.innerWidth <= 900) { setScale(1); return; }
      const s = Math.min(window.innerWidth / 1440, window.innerHeight / 1080);
      setScale(s);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return (
    <div className="stage">
      <div ref={ref} className="canvas" style={{ transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
