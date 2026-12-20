import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import NavBar from "@/components/NavBar";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Gym en casa", template: "%s · Gym en casa" },
  description: "Rutinas de gimnasio casero por nivel, con video, repeticiones y peso.",
  applicationName: "Gym en casa",
  appleWebApp: { capable: true, title: "Gym en casa", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#171a20" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden>💪</span>
            Gym en casa
          </Link>
          <NavBar />
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
