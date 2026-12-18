"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { CalendarIcon, ChartIcon, DumbbellIcon } from "@/components/ui/Icons";

type Tab = { href: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>>; match: (path: string) => boolean };

const TABS: Tab[] = [
  { href: "/", label: "Rutinas", icon: DumbbellIcon, match: (p) => p === "/" || p.startsWith("/nivel") },
  { href: "/calendario", label: "Calendario", icon: CalendarIcon, match: (p) => p.startsWith("/calendario") || p.startsWith("/sesion") },
  { href: "/progreso", label: "Progreso", icon: ChartIcon, match: (p) => p.startsWith("/progreso") },
];

/** Barra de navegación: abajo en el celular (al alcance del pulgar), arriba en pantallas grandes. */
export default function NavBar() {
  const pathname = usePathname();
  return (
    <nav className="tabbar" aria-label="Secciones">
      {TABS.map(({ href, label, icon: Icon, match }) => (
        <Link key={href} href={href} className="tab" aria-current={match(pathname) ? "page" : undefined}>
          <Icon />
          {label}
        </Link>
      ))}
    </nav>
  );
}
