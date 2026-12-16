import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  const estudioId = req.nextUrl.searchParams.get("estudioId");
  if (!estudioId)
    return NextResponse.json(
      { ok: false, mensaje: "Falta estudioId" },
      { status: 400 },
    );

  const { data, error } = await adminDb
    .from("estudios")
    .select("metodo_cobro, alias_transferencia, cbu_cvu, titular_transferencia")
    .eq("id", estudioId)
    .single();

  if (error || !data)
    return NextResponse.json(
      { ok: false, mensaje: "Estudio no encontrado" },
      { status: 404 },
    );
  return NextResponse.json({ ok: true, data });
}
