import { adminDb } from "@/lib/supabase/admin";

export type Politica = { clave: string; max: number; minutos: number };

/** Devuelve el bloqueo vigente más próximo entre las claves, o null si no hay. */
export async function bloqueoActivo(
  claves: string[],
): Promise<{ hasta: string } | null> {
  const { data } = await adminDb
    .from("login_intentos")
    .select("clave, bloqueado_hasta")
    .in("clave", claves);
  const ahora = Date.now();
  for (const r of data ?? []) {
    if (r.bloqueado_hasta && new Date(r.bloqueado_hasta).getTime() > ahora) {
      return { hasta: r.bloqueado_hasta };
    }
  }
  return null;
}

/** Suma un fallo a cada clave y bloquea si alcanza su límite. */
export async function registrarFallos(politicas: Politica[]) {
  for (const p of politicas) {
    const { data } = await adminDb
      .from("login_intentos")
      .select("fallos")
      .eq("clave", p.clave)
      .single();
    const fallos = (data?.fallos ?? 0) + 1;
    const bloqueado_hasta =
      fallos >= p.max
        ? new Date(Date.now() + p.minutos * 60_000).toISOString()
        : null;
    await adminDb
      .from("login_intentos")
      .upsert(
        {
          clave: p.clave,
          fallos,
          bloqueado_hasta,
          actualizado_en: new Date().toISOString(),
        },
        { onConflict: "clave" },
      );
  }
}

/** Login correcto: borrón y cuenta nueva para esas claves. */
export async function limpiarIntentos(claves: string[]) {
  await adminDb.from("login_intentos").delete().in("clave", claves);
}
