import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  const { reservaId } = await req.json();
  if (!reservaId)
    return NextResponse.json(
      { ok: false, mensaje: "Falta reservaId" },
      { status: 400 },
    );

  const { data: reserva } = await adminDb
    .from("reservas")
    .select("id, estudio_id, estado, turno_ids, codigo")
    .eq("id", reservaId)
    .single();
  if (!reserva)
    return NextResponse.json(
      { ok: false, mensaje: "Reserva no encontrada" },
      { status: 404 },
    );
  if (reserva.estado === "pagada" || reserva.estado === "cancelada")
    return NextResponse.json(
      { ok: false, mensaje: "Reserva ya procesada" },
      { status: 409 },
    );

  const turnoIds: string[] = Array.isArray(reserva.turno_ids)
    ? reserva.turno_ids
    : [];

  const { data: estudio } = await adminDb
    .from("estudios")
    .select("metodo_cobro")
    .eq("id", reserva.estudio_id)
    .single();
  const metodo = estudio?.metodo_cobro ?? "mp";

  // Guardar en la reserva QUÉ método se usó (para el badge del panel)
  await adminDb
    .from("reservas")
    .update({ metodo_cobro: metodo })
    .eq("id", reservaId);

  if (metodo === "sin_sena") {
    await adminDb
      .from("turnos")
      .update({ estado: "confirmado", bloqueo_hasta: null })
      .in("id", turnoIds);
  } else if (metodo === "transferencia" || metodo === "efectivo") {
    const hasta = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    await adminDb
      .from("turnos")
      .update({ bloqueo_hasta: hasta })
      .in("id", turnoIds)
      .eq("estado", "bloqueado");
  }

  return NextResponse.json({
    ok: true,
    metodo,
    codigo: reserva.codigo ?? reservaId,
  });
}
