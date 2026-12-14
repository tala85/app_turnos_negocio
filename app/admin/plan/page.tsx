import { redirect } from "next/navigation";
import { adminDb } from "@/lib/supabase/admin";
import { obtenerEstudioDeSesion } from "@/lib/auth";
import PlanClient from "./PlanClient";

export default async function AdminPlanPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId) redirect("/login");
  const params = await searchParams;

  const { data: estudio } = await adminDb
    .from("estudios")
    .select("slug, nombre, trial_fin, suscripcion_hasta")
    .eq("id", estudioId)
    .single();
  if (!estudio) redirect("/login");

  const ahora = new Date();
  const trial = estudio.trial_fin ? new Date(estudio.trial_fin) : null;
  const sus = estudio.suscripcion_hasta
    ? new Date(estudio.suscripcion_hasta)
    : null;
  const estado =
    sus && sus > ahora
      ? "activa"
      : trial && trial > ahora
        ? "prueba"
        : "vencida";
  const hasta = sus && sus > ahora ? sus : trial;

  const aviso = typeof params.pago === "string" ? params.pago : null;

  return (
    <PlanClient
      slug={estudio.slug}
      nombre={estudio.nombre}
      estado={estado}
      hasta={hasta ? hasta.toISOString() : null}
      precio={Number(
        process.env.NEXT_PUBLIC_PRECIO_PLAN_MENSUAL ||
          process.env.PRECIO_PLAN_MENSUAL ||
          15000,
      )}
      aviso={aviso}
    />
  );
}
