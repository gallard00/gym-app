import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gym en casa",
  description: "Rutinas de gimnasio casero por nivel, con repeticiones y peso.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">Gym en casa</Link>
          <nav className="nav">
            <Link href="/calendario">Calendario</Link>
            <Link href="/progreso">Progreso</Link>
          </nav>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
