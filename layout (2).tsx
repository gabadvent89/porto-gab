import "./globals.css";
import type { Metadata, Viewport } from "next";
import { getProfile } from "@/lib/data";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  return { title: `${p.name} — Fullstack Developer & UI/UX Designer`, description: `Portofolio ${p.name}: Fullstack Developer dan UI/UX Designer.` };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
