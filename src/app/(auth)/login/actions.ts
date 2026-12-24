"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  esRutaPermitidaParaRol,
  getMiPerfil,
  rutaInicioPorRol,
} from "@/lib/auth/guards";

export interface AuthActionState {
  error: string | null;
}

const loginSchema = z.object({
  email: z.string().trim().email("Ingresá un correo electrónico válido."),
  password: z.string().min(1, "Ingresá tu contraseña."),
  next: z.string().optional(),
});

export async function iniciarSesionEmail(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Revisá los datos ingresados.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      error: "Correo o contraseña incorrectos. Si todavía no tenés cuenta, pedí una invitación o entrá con Google.",
    };
  }

  const perfil = await getMiPerfil();
  const destino = esRutaPermitidaParaRol(perfil, parsed.data.next)
    ? parsed.data.next!
    : rutaInicioPorRol(perfil);

  redirect(destino);
}

export async function iniciarSesionGoogle(): Promise<AuthActionState> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteUrl}/auth/callback`,
    },
  });

  if (error || !data?.url) {
    const esProveedorDeshabilitado =
      error?.message?.toLowerCase().includes("not enabled") ||
      error?.message?.toLowerCase().includes("unsupported provider");

    return {
      error: esProveedorDeshabilitado
        ? "El acceso con Google no está habilitado en este entorno local. Usá tu correo y contraseña o configuralo en Supabase Cloud."
        : "No pudimos iniciar sesión con Google en este momento. Probá nuevamente.",
    };
  }

  redirect(data.url);
}
