"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface PortalCancelState {
  ok: boolean;
  error: string | null;
  message: string | null;
}

export async function cancelarClasePortalAction(
  _prev: PortalCancelState,
  formData: FormData,
): Promise<PortalCancelState> {
  const claseId = String(formData.get("clase_id") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim();

  if (!claseId) {
    return { ok: false, error: "Clase no encontrada.", message: null };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancelar_clase", {
    p_clase_id: claseId,
    p_motivo: motivo || undefined,
  });

  if (error) {
    return {
      ok: false,
      error: "No se pudo cancelar la clase. Verificá que no haya comenzado.",
      message: null,
    };
  }

  const res = data as { estado?: string; horas_descontadas?: number } | null;
  revalidatePath("/portal");
  revalidatePath("/docente");

  if (res?.estado === "cancelada_fuera_termino") {
    return {
      ok: true,
      error: null,
      message: `Cancelada fuera de término (< 60 min). Se descontaron ${res.horas_descontadas ?? 1} h.`,
    };
  }

  return {
    ok: true,
    error: null,
    message: "Clase cancelada en término (sin descuento de horas).",
  };
}
