import { redirect } from "next/navigation";
import { adminDb } from "@/lib/supabase/admin";
import { obtenerEstudioDeSesion } from "@/lib/auth";
import MercadoPagoClient from "./MercadoPagoClient";
import AvisoComisionesMP from "@/components/AvisoComisionesMP";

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
    .select("mp_access_token, mp_user_id, mp_token_expira, mp_alerta")
    .eq("id", estudioId)
    .single();

  const { data: historial } = await adminDb
    .from("mp_auditoria")
    .select("evento, creado_en")
    .eq("estudio_id", estudioId)
    .order("creado_en", { ascending: false })
    .limit(5);

  const aviso = params.ok
    ? "ok"
    : typeof params.error === "string"
      ? params.error
      : null;

  return (
    <>
      <div className="bg-zinc-950 px-4 pt-6">
        <div className="mx-auto w-full max-w-5xl">
          <AvisoComisionesMP />
        </div>
      </div>
      <MercadoPagoClient
        conectado={Boolean(data?.mp_access_token)}
        mpUserId={data?.mp_user_id ?? null}
        expira={data?.mp_token_expira ?? null}
        alerta={data?.mp_alerta ?? null}
        historial={(historial ?? []).map((h) => ({
          evento: h.evento,
          creado_en: h.creado_en,
        }))}
        aviso={aviso}
      />
    </>
  );
}
