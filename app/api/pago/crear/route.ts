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

    // 🔑 Token OAuth del ESTUDIO (multi-tenant)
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
    const monto = Number(reserva.sena).toFixed(2); // 🔒 monto REAL de la BD, como string

    // 🆕 Body de Orders API (Checkout Pro)
    const payload = {
      type: "online",
      processing_mode: "manual",
      capture_mode: "automatic_async",
      total_amount: monto,
      external_reference: reservaId, // UUID: solo letras/números/guiones → válido
      description: `Seña - ${reserva.cliente_nombre} ${reserva.cliente_apellido}`,
      items: [
        {
          title: `Seña para reserva - ${reserva.cliente_nombre} ${reserva.cliente_apellido}`,
          quantity: 1,
          unit_price: monto,
        },
      ],
      config: {
        online: {
          success_url: `${appUrl}/pago/exito?reservaId=${reservaId}`,
          failure_url: `${appUrl}/pago/fallo?reservaId=${reservaId}`,
          pending_url: `${appUrl}/pago/pendiente?reservaId=${reservaId}`,
          auto_return: "approved",
          callback_url: `${appUrl}/api/pago/webhook`,
        },
      },
    };

    const response = await fetch("https://api.mercadopago.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": reservaId, // evita órdenes duplicadas por reintento
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[pago/crear] MP error:", response.status, data);
      return NextResponse.json(
        { ok: false, mensaje: data.message || "Error al crear orden" },
        { status: response.status },
      );
    }

    // Guardamos el order_id (reusamos la columna mp_preference_id para no migrar schema)
    await adminDb
      .from("reservas")
      .update({ mp_preference_id: data.id })
      .eq("id", reservaId);

    return NextResponse.json({
      ok: true,
      initPoint: data.checkout_url, // 🆕 antes init_point, ahora checkout_url
      preferenceId: data.id,
    });
  } catch (e: unknown) {
    const mensaje = e instanceof Error ? e.message : "Error al crear orden";
    console.error("[pago/crear] Error:", e);
    return NextResponse.json({ ok: false, mensaje }, { status: 500 });
  }
}
