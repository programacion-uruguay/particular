"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, GraduationCap, Pencil, User } from "lucide-react";

interface PortalUserMenuProps {
  nombre: string;
  email: string;
  rolLabel: string;
  esAlumno: boolean;
}

export function PortalUserMenu({
  nombre,
  email,
  rolLabel,
  esAlumno,
}: PortalUserMenuProps) {
  const [abierto, setAbierto] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (!abierto) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setAbierto(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAbierto(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [abierto]);

  const enPerfilAcademico = pathname === "/portal/perfil-academico";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((prev) => !prev)}
        aria-expanded={abierto}
        aria-haspopup="menu"
        aria-label="Menú de usuario"
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
          enPerfilAcademico || abierto
            ? "border-accent/40 bg-accent/10 text-foreground"
            : "border-border bg-surface text-foreground hover:bg-surface-muted"
        }`}
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-surface-muted text-foreground">
          <User className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-muted transition-transform ${
            abierto ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {abierto ? (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 origin-top-right rounded-xl border border-border bg-surface p-1.5 shadow-lg z-30"
        >
          <div className="border-b border-border px-3 py-2">
            <p className="truncate text-xs font-semibold text-foreground">
              {nombre}
            </p>
            <p className="truncate text-[11px] text-muted">{email}</p>
            <span className="mt-1 inline-block rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-muted">
              {rolLabel}
            </span>
          </div>

          <div className="py-1">
            <Link
              href="/portal/perfil-academico"
              role="menuitem"
              onClick={() => setAbierto(false)}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                enPerfilAcademico
                  ? "bg-surface-muted text-foreground"
                  : "text-foreground hover:bg-surface-muted"
              }`}
            >
              <GraduationCap
                className="h-4 w-4 text-accent"
                aria-hidden="true"
              />
              Perfil académico
            </Link>

            {esAlumno ? (
              <Link
                href="/portal/completar-perfil"
                role="menuitem"
                onClick={() => setAbierto(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted transition hover:bg-surface-muted hover:text-foreground"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Editar instituto / cursos
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
