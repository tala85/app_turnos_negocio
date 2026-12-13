import { redirect } from "next/navigation";
import { adminDb } from "@/lib/supabase/admin";
import { obtenerEstudioDeSesion } from "@/lib/auth";
import ReservasClient from "./ReservasClient";

// ✅ Helper FUERA del render: calcula los días de trial sin ensuciar el componente
function calcularDiasTrial(trialFin: string | null): number | null {
  if (!trialFin) return null;
  return Math.ceil((new Date(trialFin).getTime() - Date.now()) / 86400000);
}

export default async function AdminReservasPage() {
  // 1. Verificar sesión: si no hay, redirigir al login del estudio
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId) {
    redirect("/login"); // ← puerta genérica, no un estudio hardcodeado
  }

  // 2. Cargar SOLO las reservas de ese estudio (aislamiento real)
  const { data: reservas, error } = await adminDb
    .from("reservas")
    .select("*")
    .eq("estudio_id", estudioId) // ← FILTRO DE TENANT
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-red-600 mb-4">
            Error al cargar reservas
          </h1>
          <p className="text-gray-600">{error.message}</p>
        </div>
      </div>
    );
  }

  const { data: estudioRow } = await adminDb
    .from("estudios")
    .select("trial_fin")
    .eq("id", estudioId)
    .single();

  // ✅ El SERVIDOR calcula los días (el cliente no puede leer el reloj)
  const diasTrial = calcularDiasTrial(estudioRow?.trial_fin ?? null);

  return (
    <ReservasClient
      reservas={reservas || []}
      estudioId={estudioId}
      diasTrial={diasTrial}
    />
  );
}
