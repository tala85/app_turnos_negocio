import { NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { estado } = await req.json();

  if (!["atendida", "descartada", "pendiente"].includes(estado)) {
    return NextResponse.json({ ok: false, mensaje: "Estado inválido" }, { status: 400 });
  }

  const { error } = await adminDb
    .from("solicitudes_turno")
    .update({ estado })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ ok: false, mensaje: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}