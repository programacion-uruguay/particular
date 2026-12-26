"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export interface OnboardingState {
  error: string | null;
}

const onboardingSchema = z.object({
  nombre_completo: z
    .string()
    .trim()
    .min(2, "Ingresá tu nombre completo.")
    .max(120),
  instituto: z
    .string()
    .trim()
    .min(2, "Indicá tu instituto o centro educativo (ej. FING, ORT, Liceo).")
    .max(120),
  carrera: z
    .string()
    .trim()
    .min(2, "Indicá tu carrera o nivel (ej. Ingeniería, Bachillerato).")
    .max(120),
  curso: z
    .string()
    .trim()
    .min(2, "Seleccioná al menos un curso o materia.")
    .max(500, "Seleccionaste demasiados cursos."),
});

export async function guardarRegistroAlumno(
  _prevState: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const parsed = onboardingSchema.safeParse({
    nombre_completo: formData.get("nombre_completo"),
    instituto: formData.get("instituto"),
    carrera: formData.get("carrera"),
    curso: formData.get("curso"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Revisá los campos ingresados.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("completar_registro_alumno", {
    p_instituto: parsed.data.instituto,
    p_carrera: parsed.data.carrera,
    p_curso: parsed.data.curso,
    p_nombre_completo: parsed.data.nombre_completo,
  });

  if (error) {
    return {
      error: "No pudimos guardar tus datos en este momento. Probá nuevamente.",
    };
  }

  redirect("/portal");
}
