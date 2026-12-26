"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  esRutaPermitidaParaRol,
  getMiPerfil,
  rutaInicioPorRol,
} from "@/lib/auth/guards";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/env";

export interface AuthActionState {
  error: string | null;
}

const MISSING_ENV_MESSAGE =
  "Faltan configurar las variables de Supabase en Vercel (Settings → Environment Variables).";

const loginSchema = z.object({
  email: z.string().trim().email("Ingresá un correo electrónico válido."),
  password: z.string().min(1, "Ingresá tu contraseña."),
  next: z.string().optional(),
});

export async function iniciarSesionEmail(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: MISSING_ENV_MESSAGE };
  }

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
  if (!isSupabaseConfigured()) {
    return { error: MISSING_ENV_MESSAGE };
  }

  const reqHeaders = await headers();
  const originHeader = reqHeaders.get("origin");
  const forwardedHost = reqHeaders.get("x-forwarded-host") ?? reqHeaders.get("host");
  const forwardedProto = reqHeaders.get("x-forwarded-proto") ?? "https";
  const siteUrl = (
    originHeader ||
    (forwardedHost ? `${forwardedProto}://${forwardedHost}` : getSiteUrl())
  ).replace(/\/+$/, "");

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
        ? "El acceso con Google no está habilitado todavía. Usá tu correo y contraseña o activalo en Supabase → Authentication → Providers."
        : "No pudimos iniciar sesión con Google en este momento. Probá nuevamente.",
    };
  }

  redirect(data.url);
}
