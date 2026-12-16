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
    .select("id, estudio_id, estado")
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

  const { data: estudio } = await adminDb
    .from("estudios")
    .select("metodo_cobro")
    .eq("id", reserva.estudio_id)
    .single();
  const metodo = estudio?.metodo_cobro ?? "mp";

  if (metodo === "sin_sena") {
    // Turno fijo al instante: ocupa el slot sin pago.
    await adminDb
      .from("turnos")
      .update({ estado: "confirmado", bloqueo_hasta: null })
      .eq("reserva_id", reservaId);
  } else if (metodo === "transferencia" || metodo === "efectivo") {
    // Mantiene el slot reservado 24 h esperando confirmación manual de la dueña.
    const hasta = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    await adminDb
      .from("turnos")
      .update({ bloqueo_hasta: hasta })
      .eq("reserva_id", reservaId)
      .eq("estado", "bloqueado");
  }

  return NextResponse.json({ ok: true, metodo });
}
