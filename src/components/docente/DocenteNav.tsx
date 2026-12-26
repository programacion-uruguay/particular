"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Layers, Users } from "lucide-react";

export function DocenteNavDesktop() {
  const pathname = usePathname();
  const enAgenda = pathname === "/docente";
  const enApps = pathname.startsWith("/docente/apps");

  return (
    <nav
      aria-label="Navegación docente"
      className="hidden items-center gap-1 sm:flex"
    >
      <Link
        href="/docente"
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
          enAgenda
            ? "bg-surface-muted text-foreground"
            : "text-muted hover:bg-surface-muted/60 hover:text-foreground"
        }`}
      >
        <CalendarDays className="h-4 w-4" aria-hidden="true" />
        Agenda
      </Link>
      <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted/70">
        <Users className="h-4 w-4" aria-hidden="true" />
        Alumnos
        <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium">
          F2
        </span>
      </span>
      <Link
        href="/docente/apps"
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
          enApps
            ? "bg-surface-muted text-foreground"
            : "text-muted hover:bg-surface-muted/60 hover:text-foreground"
        }`}
      >
        <Layers className="h-4 w-4" aria-hidden="true" />
        Recursos
      </Link>
    </nav>
  );
}

export function DocenteNavMobile() {
  const pathname = usePathname();
  const enAgenda = pathname === "/docente";
  const enApps = pathname.startsWith("/docente/apps");

  return (
    <nav
      aria-label="Navegación móvil docente"
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-surface sm:hidden"
    >
      <Link
        href="/docente"
        className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium ${
          enAgenda ? "text-accent" : "text-muted"
        }`}
      >
        <CalendarDays className="h-4 w-4" aria-hidden="true" />
        Agenda
      </Link>
      <span className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs text-muted/60">
        <Users className="h-4 w-4" aria-hidden="true" />
        Alumnos
      </span>
      <Link
        href="/docente/apps"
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
