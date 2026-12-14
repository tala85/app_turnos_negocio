import { redirect } from "next/navigation";
import { adminDb } from "@/lib/supabase/admin";
import { obtenerEstudioDeSesion } from "@/lib/auth";
import GaleriaClient from "./GaleriaClient";

export default async function GaleriaPage() {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId) redirect("/login");
  const { data } = await adminDb.from("estudios").select("galeria").eq("id", estudioId).single();
  const urls = Array.isArray(data?.galeria) ? (data.galeria as string[]) : [];
  return <GaleriaClient inicial={urls} />;
}