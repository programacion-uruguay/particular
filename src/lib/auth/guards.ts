import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export type RolApp = "admin" | "docente" | "alumno" | "tutor" | "pendiente";

export interface MiPerfil {
  id: string;
  rol: RolApp;
  activo: boolean;
  nombre_completo: string;
  email: string;
  tenant_id: string | null;
  tenant_nombre: string | null;
  instituto?: string | null;
  carrera?: string | null;
  curso?: string | null;
}

function isMiPerfil(value: unknown): value is MiPerfil {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.rol === "string" &&
    typeof v.activo === "boolean" &&
    typeof v.email === "string"
  );
}

export async function getMiPerfil(): Promise<MiPerfil | null> {
  await cookies();
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase.rpc("mi_perfil");
  if (error || !isMiPerfil(data)) return null;
  return data;
}

export function necesitaCompletarRegistroAlumno(perfil: MiPerfil): boolean {
  return (
    perfil.rol === "alumno" &&
    (!perfil.instituto?.trim() || !perfil.carrera?.trim() || !perfil.curso?.trim())
  );
}

export function rutaInicioPorRol(perfil: MiPerfil | null): string {
  if (!perfil || !perfil.activo || perfil.rol === "pendiente") {
    return "/pendiente";
  }
  if (perfil.rol === "admin" || perfil.rol === "docente") {
    return "/docente";
  }
  if (necesitaCompletarRegistroAlumno(perfil)) {
    return "/portal/completar-perfil";
  }
  return "/portal";
}

export function esRutaPermitidaParaRol(
  perfil: MiPerfil | null,
  nextPath: string | null | undefined,
): boolean {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return false;
  }
  if (perfil && necesitaCompletarRegistroAlumno(perfil)) {
    return false;
  }
  const destino = rutaInicioPorRol(perfil);
  return (
    nextPath === destino ||
    nextPath.startsWith(`${destino}/`) ||
    nextPath.startsWith(`${destino}?`)
  );
}

export async function requireStaff(): Promise<MiPerfil> {
  const perfil = await getMiPerfil();
  if (!perfil) redirect("/login");
  if (!perfil.activo || perfil.rol === "pendiente") redirect("/pendiente");
  if (perfil.rol !== "admin" && perfil.rol !== "docente") redirect("/portal");
  return perfil;
}

export async function requirePortal(): Promise<MiPerfil> {
  const perfil = await getMiPerfil();
  if (!perfil) redirect("/login");
  if (!perfil.activo || perfil.rol === "pendiente") redirect("/pendiente");
  if (perfil.rol !== "alumno" && perfil.rol !== "tutor") redirect("/docente");
  return perfil;
}

export async function requireAuthenticated(): Promise<MiPerfil | null> {
  await cookies();
  if (!isSupabaseConfigured()) redirect("/login");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return getMiPerfil();
}
