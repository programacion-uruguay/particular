"use client";

import { useState } from "react";
import { CalendarDays, CalendarPlus } from "lucide-react";
import type { DisponibilidadPayload } from "@/lib/almanaque";
import type { PortalContextoAgendamiento } from "@/lib/agenda-server";
import {
  AlmanaqueAgenda,
  type SeleccionInicialAgenda,
} from "./AlmanaqueAgenda";
import {
  AgendaSemanalGoogle,
  type MiClaseSemanaItem,
} from "./AgendaSemanalGoogle";

interface AgendarConMenuLateralProps {
  initialVista?: "reservar" | "semana";
  initialData: DisponibilidadPayload;
  initialSemanaData: DisponibilidadPayload;
  initialAnio: number;
  initialMes: number;
  initialNowMs: number;
  initialSelection?: SeleccionInicialAgenda;
  portalContext: PortalContextoAgendamiento;
  initialMisClases: MiClaseSemanaItem[];
  usuarioRol: "admin" | "docente" | "alumno" | "tutor" | "pendiente";
}

export function AgendarConMenuLateral({
  initialVista = "reservar",
  initialData,
  initialSemanaData,
  initialAnio,
  initialMes,
  initialNowMs,
  initialSelection,
  portalContext,
  initialMisClases,
  usuarioRol,
}: AgendarConMenuLateralProps) {
  const [vista, setVista] = useState<"reservar" | "semana">(initialVista);

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      {/* Menú lateral con las dos posibilidades */}
      <aside
        aria-label="Vistas para agendar"
        className="w-full shrink-0 lg:w-56"
      >
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-border/80 bg-surface/90 p-2 shadow-xs lg:sticky lg:top-20 lg:grid-cols-1 lg:gap-1.5 lg:p-2.5">
          <p className="hidden px-2.5 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted lg:block">
            Opciones de agenda
          </p>

          <button
            type="button"
            onClick={() => setVista("reservar")}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
              vista === "reservar"
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs shadow-blue-600/20"
                : "text-foreground hover:bg-surface-muted"
            }`}
          >
            <CalendarPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold leading-tight">Reservar clase</p>
              <p
                className={`mt-0.5 text-[10px] leading-tight ${
                  vista === "reservar" ? "text-white/80" : "text-muted"
                }`}
              >
                Por turnos y bloques
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setVista("semana")}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
              vista === "semana"
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs shadow-blue-600/20"
                : "text-foreground hover:bg-surface-muted"
            }`}
          >
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold leading-tight">Agenda semanal</p>
              <p
                className={`mt-0.5 text-[10px] leading-tight ${
                  vista === "semana" ? "text-white/80" : "text-muted"
                }`}
              >
                Semana estilo Google
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Contenido de la vista seleccionada */}
      <div className="min-w-0 flex-1">
        {vista === "reservar" ? (
          <AlmanaqueAgenda
            mode="portal"
            initialData={initialData}
            initialAnio={initialAnio}
            initialMes={initialMes}
            initialNowMs={initialNowMs}
            initialSelection={initialSelection}
            portalContext={portalContext}
          />
        ) : (
          <AgendaSemanalGoogle
            initialData={initialSemanaData}
            initialPortalContext={portalContext}
            initialMisClases={initialMisClases}
            initialNowMs={initialNowMs}
            usuarioRol={usuarioRol}
          />
        )}
      </div>
    </div>
  );
}
