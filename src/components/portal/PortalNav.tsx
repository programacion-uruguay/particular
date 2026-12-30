"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarPlus, History, Home, Layers } from "lucide-react";

export function PortalNavDesktop() {
  const pathname = usePathname();
  const enInicio = pathname === "/portal";
  const enAgendar =
    pathname === "/portal/agendar" || pathname === "/portal/semana";
  const enApps = pathname.startsWith("/portal/apps");

  return (
    <nav
      aria-label="Navegación del portal"
      className="hidden items-center gap-1 sm:flex"
    >
      <Link
        href="/portal"
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
          enInicio
            ? "bg-surface-muted text-foreground"
            : "text-muted hover:bg-surface-muted/60 hover:text-foreground"
        }`}
      >
        <Home className="h-4 w-4" aria-hidden="true" />
        Inicio
      </Link>
      <Link
        href="/portal/agendar"
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
          enAgendar
            ? "bg-surface-muted text-foreground"
            : "text-muted hover:bg-surface-muted/60 hover:text-foreground"
        }`}
      >
        <CalendarPlus className="h-4 w-4" aria-hidden="true" />
        Agendar
      </Link>
      <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted/70">
        <History className="h-4 w-4" aria-hidden="true" />
        Historial
        <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium">
          F3
        </span>
      </span>
      <Link
        href="/portal/apps"
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
          enApps
            ? "bg-surface-muted text-foreground"
            : "text-muted hover:bg-surface-muted/60 hover:text-foreground"
        }`}
      >
        <Layers className="h-4 w-4" aria-hidden="true" />
        Mini-apps
      </Link>
    </nav>
  );
}

export function PortalNavMobile() {
  const pathname = usePathname();
  const enInicio = pathname === "/portal";
  const enAgendar =
    pathname === "/portal/agendar" || pathname === "/portal/semana";
  const enApps = pathname.startsWith("/portal/apps");

  return (
    <nav
      aria-label="Navegación móvil del portal"
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-surface sm:hidden"
    >
      <Link
        href="/portal"
        className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium ${
          enInicio ? "text-accent" : "text-muted"
        }`}
      >
        <Home className="h-4 w-4" aria-hidden="true" />
        Inicio
      </Link>
      <Link
        href="/portal/agendar"
        className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium ${
          enAgendar ? "text-accent" : "text-muted"
        }`}
      >
        <CalendarPlus className="h-4 w-4" aria-hidden="true" />
        Agendar
      </Link>
      <span className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs text-muted/60">
        <History className="h-4 w-4" aria-hidden="true" />
        Historial
      </span>
      <Link
        href="/portal/apps"
        className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium ${
          enApps ? "text-accent" : "text-muted"
        }`}
      >
        <Layers className="h-4 w-4" aria-hidden="true" />
        Apps
      </Link>
    </nav>
  );
}
