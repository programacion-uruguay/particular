"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CalendarPlus,
  GraduationCap,
  Home,
  Layers,
} from "lucide-react";

const ITEMS = [
  { href: "/portal", label: "Inicio", mobileLabel: "Inicio", icon: Home, exact: true },
  {
    href: "/portal/agendar",
    label: "Reservar clase",
    mobileLabel: "Reservar",
    icon: CalendarPlus,
    exact: true,
  },
  {
    href: "/portal/semana",
    label: "Agenda semanal",
    mobileLabel: "Semana",
    icon: CalendarDays,
    exact: true,
  },
  {
    href: "/portal/apps",
    label: "Mini-apps",
    mobileLabel: "Apps",
    icon: Layers,
    exact: false,
  },
  {
    href: "/portal/perfil-academico",
    label: "Perfil académico",
    mobileLabel: "Perfil",
    icon: GraduationCap,
    exact: true,
  },
];

function esActivo(pathname: string, href: string, exact: boolean) {
  return exact ? pathname === href : pathname.startsWith(href);
}

export function PortalSidebar() {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Menú lateral del portal"
      className="hidden w-56 shrink-0 lg:block"
    >
      <div className="sticky top-20 rounded-2xl border border-border/80 bg-surface/90 p-2.5 shadow-xs backdrop-blur-xs">
        <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
          Navegación
        </p>
        <nav className="space-y-1">
          {ITEMS.map((item) => {
            const Icon = item.icon;
            const activo = esActivo(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                  activo
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs shadow-blue-600/20"
                    : "text-muted hover:bg-surface-muted/80 hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

export function PortalNavDesktop() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación del portal"
      className="hidden items-center gap-1 sm:flex lg:hidden"
    >
      {ITEMS.slice(0, 4).map((item) => {
        const Icon = item.icon;
        const activo = esActivo(pathname, item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              activo
                ? "bg-surface-muted text-foreground"
                : "text-muted hover:bg-surface-muted/60 hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {item.mobileLabel}
          </Link>
        );
      })}
    </nav>
  );
}

export function PortalNavMobile() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación móvil del portal"
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-surface/95 backdrop-blur-md sm:hidden"
    >
      {ITEMS.slice(0, 4).map((item) => {
        const Icon = item.icon;
        const activo = esActivo(pathname, item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium ${
              activo ? "text-accent" : "text-muted"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {item.mobileLabel}
          </Link>
        );
      })}
    </nav>
  );
}
