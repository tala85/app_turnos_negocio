import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";
import { obtenerEstudioDeSesion } from "@/lib/auth";

const METODOS = ["mp", "transferencia", "efectivo", "sin_sena"] as const;
type Metodo = (typeof METODOS)[number];

const noAutorizado = () =>
  NextResponse.json({ ok: false, mensaje: "No autorizado" }, { status: 401 });

export async function GET() {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId) return noAutorizado();

  const { data, error } = await adminDb
    .from("estudios")
    .select("metodo_cobro, alias_transferencia, cbu_cvu, titular_transferencia")
    .eq("id", estudioId)
    .single();

  if (error)
    return NextResponse.json(
      { ok: false, mensaje: error.message },
      { status: 500 },
    );
  return NextResponse.json({ ok: true, data });
}

export async function PUT(req: NextRequest) {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId) return noAutorizado();

  const body = await req.json();
  const metodo = body.metodo_cobro as Metodo;
  if (!METODOS.includes(metodo))
    return NextResponse.json(
      { ok: false, mensaje: "Método inválido" },
      { status: 400 },
    );

  const alias = String(body.alias_transferencia ?? "").trim();
  const cbu = String(body.cbu_cvu ?? "").trim();
  const titular = String(body.titular_transferencia ?? "").trim();

  if (metodo === "transferencia" && !alias && !cbu)
    return NextResponse.json(
      {
        ok: false,
        mensaje: "Para transferencia cargá al menos un alias o un CBU/CVU",
      },
      { status: 400 },
    );

  const { error } = await adminDb
    .from("estudios")
    .update({
      metodo_cobro: metodo,
      alias_transferencia: alias || null,
      cbu_cvu: cbu || null,
      titular_transferencia: titular || null,
    })
    .eq("id", estudioId);

  if (error)
    return NextResponse.json(
      { ok: false, mensaje: error.message },
      { status: 500 },
    );
  return NextResponse.json({ ok: true });
}
