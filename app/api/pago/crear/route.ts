import { NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";
import { accessTokenDe } from "@/lib/mercadopago-oauth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { reservaId } = body;

    if (!reservaId) {
      return NextResponse.json(
        { ok: false, mensaje: "Falta reservaId" },
        { status: 400 },
      );
    }

    // 🔒 BLINDAJE 1: reserva legítima y no procesada
    const { data: reserva, error: dbError } = await adminDb
      .from("reservas")
      .select(
        "id, estado, sena, total, cliente_nombre, cliente_apellido, estudio_id",
      )
      .eq("id", reservaId)
      .single();

    if (dbError || !reserva) {
      return NextResponse.json(
        { ok: false, mensaje: "Reserva no encontrada o inválida" },
        { status: 404 },
      );
    }

    if (reserva.estado === "pagada" || reserva.estado === "cancelada") {
      return NextResponse.json(
        { ok: false, mensaje: "Esta reserva ya fue procesada" },
        { status: 409 },
      );
    }

    // 🔑 Token OAuth del ESTUDIO (multi-tenant: cada dueña cobra en su cuenta)
    const accessToken = await accessTokenDe(reserva.estudio_id);
    if (!accessToken) {
      return NextResponse.json(
        {
          ok: false,
          mensaje:
            "El estudio todavía no conectó su cuenta de MercadoPago. Entrá a 💳 Cobros en el panel.",
        },
        { status: 400 },
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;

    const payload = {
      items: [
        {
          title: `Seña para reserva - ${reserva.cliente_nombre} ${reserva.cliente_apellido}`,
          description: `Reserva ID: ${reservaId}`,
          quantity: 1,
          // 🔒 BLINDAJE 2: monto REAL de la BD, nunca el del frontend
          unit_price: Number(reserva.sena),
          currency_id: "ARS",
        },
      ],
      payer: {
        name: reserva.cliente_nombre,
        surname: reserva.cliente_apellido,
      },
      external_reference: reservaId,
      back_urls: {
        success: `${appUrl}/pago/exito?reservaId=${reservaId}`,
        failure: `${appUrl}/pago/fallo?reservaId=${reservaId}`,
        pending: `${appUrl}/pago/pendiente?reservaId=${reservaId}`,
      },
      notification_url: `${appUrl}/api/pago/webhook`,
    };

    const response = await fetch(
      "https://api.mercadopago.com/checkout/preferences",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("[pago/crear] MP error:", response.status, data);
      return NextResponse.json(
        { ok: false, mensaje: data.message || "Error al crear preferencia" },
        { status: response.status },
      );
    }

    // Guardamos el preference_id para reconciliar webhook ↔ reserva
    await adminDb
      .from("reservas")
      .update({ mp_preference_id: data.id })
      .eq("id", reservaId);

    return NextResponse.json({
      ok: true,
      // ⚠️ En producción SIEMPRE init_point (no sandbox_init_point),
      // porque el estudio conecta su cuenta real, no una de test.
      initPoint: data.init_point || data.sandbox_init_point,
      preferenceId: data.id,
    });
  } catch (e: unknown) {
    const mensaje =
      e instanceof Error ? e.message : "Error al crear preferencia";
    console.error("[pago/crear] Error:", e);
    return NextResponse.json({ ok: false, mensaje }, { status: 500 });
  }
}
