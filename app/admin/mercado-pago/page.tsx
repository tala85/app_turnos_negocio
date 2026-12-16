import { redirect } from "next/navigation";
import { adminDb } from "@/lib/supabase/admin";
import { obtenerEstudioDeSesion } from "@/lib/auth";
import MercadoPagoClient from "./MercadoPagoClient";
import MetodoCobroClient from "./MetodoCobroClient";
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
    .select(
      "mp_access_token, mp_user_id, mp_token_expira, mp_alerta, metodo_cobro, alias_transferencia, cbu_cvu, titular_transferencia",
    )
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
        <div className="mx-auto w-full max-w-4xl">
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
      <div className="bg-zinc-950 px-4 pb-10">
        <div className="mx-auto w-full max-w-4xl">
          <MetodoCobroClient
            inicial={{
              metodo_cobro: (data?.metodo_cobro ?? "mp") as
                | "mp"
                | "transferencia"
                | "efectivo"
                | "sin_sena",
              alias_transferencia: data?.alias_transferencia ?? null,
              cbu_cvu: data?.cbu_cvu ?? null,
              titular_transferencia: data?.titular_transferencia ?? null,
            }}
          />
        </div>
      </div>
    </>
  );
}
