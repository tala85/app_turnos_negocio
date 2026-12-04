import { redirect } from "next/navigation";
import { adminDb } from "@/lib/supabase/admin";
import { obtenerEstudioDeSesion } from "@/lib/auth";
import SolicitudesClient from "./SolicitudesClient";

export default async function SolicitudesPage() {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId) redirect("/admin/login");

  const { data: solicitudes } = await adminDb
    .from("solicitudes_turno")
    .select("*")
    .eq("estudio_id", estudioId)
    .order("creado_en", { ascending: false });

  return <SolicitudesClient solicitudes={solicitudes || []} />;
}