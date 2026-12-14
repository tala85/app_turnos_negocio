import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { adminDb } from "@/lib/supabase/admin";

function keyOk(req: NextRequest): boolean {
  const esperada = process.env.REVOCACION_KEY;
  const recibida = req.headers.get("x-revocacion-key") ?? "";
  if (!esperada || recibida.length !== esperada.length) return false;
  return crypto.timingSafeEqual(Buffer.from(recibida), Buffer.from(esperada));
}

export async function POST(req: NextRequest) {
  if (!keyOk(req)) {
    return NextResponse.json(
      { ok: false, mensaje: "No autorizado" },
      { status: 401 },
    );
  }

  const body = await req.json().catch(() => ({}));
  if (body?.confirmacion !== "REVOCAR") {
    return NextResponse.json(
      {
        ok: false,
        mensaje: "Para ejecutar, escribí REVOCAR en el campo de confirmación",
      },
      { status: 400 },
    );
  }

  const { data: afectados } = await adminDb
    .from("estudios")
    .select("id")
    .not("mp_access_token", "is", null);
  const ids = (afectados ?? []).map((e) => e.id);
  if (ids.length === 0) return NextResponse.json({ ok: true, revocados: 0 });

  await adminDb
    .from("estudios")
    .update({
      mp_access_token: null,
      mp_refresh_token: null,
      mp_user_id: null,
      mp_token_expira: null,
      mp_alerta: null,
    })
    .in("id", ids);

  await adminDb
    .from("mp_auditoria")
    .insert(
      ids.map((id) => ({
        estudio_id: id,
        evento: "revocacion_masiva",
        detalle: "break-glass playbook",
      })),
    );

  return NextResponse.json({ ok: true, revocados: ids.length });
}
