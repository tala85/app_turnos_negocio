import { redirect } from "next/navigation";
import { adminDb } from "@/lib/supabase/admin";
import { obtenerEstudioDeSesion } from "@/lib/auth";
import MercadoPagoClient from "./MercadoPagoClient";

export default async function MercadoPagoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId) redirect("/login");
  const params = await searchParams;
  const { data } = await adminDb
    .from("estudios")
    .select("mp_access_token, mp_user_id, mp_token_expira")
    .eq("id", estudioId)
    .single();
  const aviso = params.ok
    ? "ok"
    : typeof params.error === "string"
      ? params.error
      : null;
  return (
    <MercadoPagoClient
      conectado={Boolean(data?.mp_access_token)}
      mpUserId={data?.mp_user_id ?? null}
      expira={data?.mp_token_expira ?? null}
      aviso={aviso}
    />
  );
}
