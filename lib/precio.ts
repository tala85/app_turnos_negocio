import { adminDb } from "@/lib/supabase/admin";

/** Precio del plan mensual: primero la BD (editable sin redeploy), después env, después default. */
export async function precioPlan(): Promise<number> {
  try {
    const { data } = await adminDb
      .from("config_plataforma")
      .select("valor")
      .eq("clave", "precio_plan_mensual")
      .single();
    if (data?.valor) return Number(data.valor);
  } catch {
    // sin fila todavía: cae a env
  }
  return Number(
    process.env.NEXT_PUBLIC_PRECIO_PLAN_MENSUAL ||
      process.env.PRECIO_PLAN_MENSUAL ||
      15000,
  );
}
