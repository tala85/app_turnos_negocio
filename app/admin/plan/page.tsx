import { redirect } from "next/navigation";
import { adminDb } from "@/lib/supabase/admin";
import { obtenerEstudioDeSesion } from "@/lib/auth";
import { precioPlan } from "@/lib/precio";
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

  const estado: "activa" | "prueba" | "vencida" | "sin_plan" =
    sus && sus > ahora
      ? "activa"
      : trial && trial > ahora
        ? "prueba"
        : sus || trial
          ? "vencida"
          : "sin_plan";
  const hasta =
    sus && sus > ahora ? sus : trial && trial > ahora ? trial : null;
  const aviso = typeof params.pago === "string" ? params.pago : null;

  return (
    <PlanClient
      slug={estudio.slug}
      nombre={estudio.nombre}
      estado={estado}
      hasta={hasta ? hasta.toISOString() : null}
      precio={await precioPlan()}
      aviso={aviso}
    />
  );
}
