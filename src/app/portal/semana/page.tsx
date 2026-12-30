import { redirect } from "next/navigation";
import {
  necesitaCompletarRegistroAlumno,
  requirePortal,
} from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { diaSemanaIsoDeFecha, hoyMontevideoISO } from "@/lib/almanaque";
import { cargarDatosAgendaPortal, obtenerAhoraMs } from "@/lib/agenda-server";
import {
  AgendaSemanalGoogle,
  type MiClaseSemanaItem,
} from "@/components/agenda/AgendaSemanalGoogle";

function sumarDiasISO(fecha: string, dias: number): string {
  const [y, m, d] = fecha.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, (d ?? 1) + dias));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

export default async function PortalSemanaPage() {
  const perfil = await requirePortal();
  if (necesitaCompletarRegistroAlumno(perfil)) {
    redirect("/portal/completar-perfil");
  }

  const ahoraMs = obtenerAhoraMs();
  const hoyISO = hoyMontevideoISO(ahoraMs);
  const dow = diaSemanaIsoDeFecha(hoyISO);
  const lunes =
    dow === 7 ? sumarDiasISO(hoyISO, 1) : sumarDiasISO(hoyISO, -(dow - 1));
  const sabado = sumarDiasISO(lunes, 5);

  const supabase = await createClient();
  const [datosAgenda, proximasRes] = await Promise.all([
    cargarDatosAgendaPortal(lunes, sabado),
    supabase.rpc("portal_proximas_clases"),
  ]);

  const misClases: MiClaseSemanaItem[] = (proximasRes.data ?? []).map((c) => ({
    clase_id: c.clase_id,
    inicio_at: c.inicio_at,
    fin_at: c.fin_at,
    modalidad: c.modalidad,
    ubicacion_o_url: c.ubicacion_o_url,
    docente_nombre: c.docente_nombre,
    alumno_nombre: c.alumno_nombre,
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Agenda semanal
        </h1>
        <p className="mt-0.5 text-xs text-muted sm:text-sm">
          Vista semanal estilo Google Calendar (lunes a sábado, 07:00 a 23:00). Hacé
          clic en cualquier espacio libre para completar tu reserva.
        </p>
      </div>

      <AgendaSemanalGoogle
        initialData={datosAgenda.disponibilidad}
        initialPortalContext={datosAgenda.contexto}
        initialMisClases={misClases}
        initialNowMs={ahoraMs}
        usuarioRol={perfil.rol}
      />
    </div>
  );
}
