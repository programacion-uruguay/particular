import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { esFechaISO } from "@/lib/almanaque";
import {
  cargarDatosAgendaPortal,
  cargarDisponibilidadPublica,
} from "@/lib/agenda-server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const querySchema = z.object({
  desde: z.string().refine(esFechaISO, "Fecha inicial inválida."),
  hasta: z.string().refine(esFechaISO, "Fecha final inválida."),
  scope: z.enum(["public", "portal"]).default("public"),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    desde: searchParams.get("desde") ?? "",
    hasta: searchParams.get("hasta") ?? "",
    scope: searchParams.get("scope") ?? "public",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parámetros de fecha inválidos." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { desde, hasta, scope } = parsed.data;
  if (hasta < desde) {
    return NextResponse.json(
      { error: "El rango de fechas es inválido." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (scope === "portal") {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase no configurado." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "No autenticado." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    const datos = await cargarDatosAgendaPortal(desde, hasta);
    return NextResponse.json(datos, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const disponibilidad = await cargarDisponibilidadPublica(desde, hasta);
  return NextResponse.json(
    { disponibilidad },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
