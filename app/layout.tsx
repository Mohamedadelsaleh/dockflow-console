import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const pjs = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400","500","600","700","800"], variable: "--font-pjs", display: "swap" });

export const metadata: Metadata = {
  title: "Dockflow — Port Operations Hub",
  description: "Dockflow is a port and container terminal operations console: box records, live vessel views, yard performance and route status in one screen.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={pjs.variable}>
      <body>{children}</body>
    </html>
  );
}
