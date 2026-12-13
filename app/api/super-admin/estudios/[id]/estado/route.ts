import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";
import { verificarSuperAdmin } from "@/lib/super-admin-auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await verificarSuperAdmin())) {
    return NextResponse.json(
      { ok: false, mensaje: "No autorizado" },
      { status: 401 },
    );
  }

  const { id } = await params;
  const { estado } = await req.json();

  if (!["pendiente", "aprobado", "suspendido"].includes(estado)) {
    return NextResponse.json(
      { ok: false, mensaje: "Estado inválido" },
      { status: 400 },
    );
  }

  const { error } = await adminDb
    .from("estudios")
    .update({ estado })
    .eq("id", id);
  if (error) {
    return NextResponse.json(
      { ok: false, mensaje: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
