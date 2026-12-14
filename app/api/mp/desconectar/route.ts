import { NextResponse } from "next/server";
import { obtenerEstudioDeSesion } from "@/lib/auth";
import { desconectar } from "@/lib/mercadopago-oauth";

export async function POST() {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId)
    return NextResponse.json(
      { ok: false, mensaje: "No autorizado" },
      { status: 401 },
    );
  await desconectar(estudioId);
  return NextResponse.json({ ok: true });
}
