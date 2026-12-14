import { notFound } from "next/navigation";
import { adminDb } from "@/lib/supabase/admin";
import PagarClient from "./PagarClient";
import { precioPlan } from "@/lib/precio";

export default async function PlanPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: estudio } = await adminDb
    .from("estudios")
    .select("id, nombre, estado, trial_fin, suscripcion_hasta")
    .eq("slug", slug)
    .single();
  if (!estudio || estudio.estado !== "aprobado") notFound();

  const ahora = new Date();
  const trial = estudio.trial_fin ? new Date(estudio.trial_fin) : null;
  const sus = estudio.suscripcion_hasta
    ? new Date(estudio.suscripcion_hasta)
    : null;
  const precio = await precioPlan();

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

  return (
    <main className="vt-font min-h-screen bg-[#FBF7F4] px-4 py-16 text-[#2A2126]">
      <div className="mx-auto max-w-xl">
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-[#EC4899]">
          TurnosPro · Plan Esencial
        </p>
        <h1 className="vt-display mt-3 text-center text-4xl font-black tracking-tight md:text-5xl">
          {estudio.nombre}
        </h1>

        <div className="mt-8 rounded-2xl border border-black/5 bg-white p-8 shadow-xl shadow-[#EC4899]/10">
          {estado === "activa" && (
            <p className="mb-4 rounded-lg bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-600 ring-1 ring-emerald-500/25">
              ✅ Suscripción activa hasta el{" "}
              {hasta!.toLocaleDateString("es-AR")}. Podés renovar por 30 días
              más.
            </p>
          )}
          {estado === "prueba" && (
            <p className="mb-4 rounded-lg bg-[#EC4899]/10 px-4 py-3 text-sm font-semibold text-[#EC4899] ring-1 ring-[#EC4899]/25">
              🎁 Estás en prueba gratis hasta el{" "}
              {hasta!.toLocaleDateString("es-AR")}. Suscribite ahora y no
              pierdas tu agenda.
            </p>
          )}
          {estado === "vencida" && (
            <p className="mb-4 rounded-lg bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-600 ring-1 ring-rose-500/25">
              🔒 Tu acceso venció. Pagá la suscripción para reactivar tu panel
              al instante.
            </p>
          )}
          {estado === "sin_plan" && (
            <p className="mb-4 rounded-lg bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-600 ring-1 ring-amber-500/25">
              🧾 Tu estudio es de la primera generación y todavía no tiene
              suscripción cargada. Activá tu plan para empezar a correr los 30
              días.
            </p>
          )}

          <div className="flex items-baseline justify-center gap-1">
            <span className="text-5xl font-extrabold">
              ${precio.toLocaleString("es-AR")}
            </span>
            <span className="font-medium text-[#6B5F66]">/ 30 días</span>
          </div>

          <ul className="mx-auto mt-6 max-w-sm space-y-3 text-sm text-[#3A3440]">
            {[
              "Reservas ilimitadas y agenda online 24/7",
              "Cobro de seña con MercadoPago en tu cuenta",
              "Tu vitrina con tu logo y tus fotos",
              "Recordatorios y notificaciones automáticas",
              "Soporte por WhatsApp",
            ].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EC4899]/10 text-xs text-[#EC4899]">
                  ✓
                </span>
                {t}
              </li>
            ))}
          </ul>

          <PagarClient slug={slug} />

          <p className="mt-4 text-center text-xs text-[#8A7D84]">
            Pago seguro con MercadoPago. Al aprobarse, tu acceso se extiende 30
            días automáticamente.
          </p>
        </div>
      </div>
    </main>
  );
}
