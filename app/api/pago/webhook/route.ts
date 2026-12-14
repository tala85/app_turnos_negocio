import { NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";
import { enviarNotificacionAEstudio } from "@/lib/webpush";
import crypto from "crypto";

/**
 * Valida la firma HMAC-SHA256 de MercadoPago.
 * Usa MP_WEBHOOK_SECRET (el secreto que MP muestra al configurar webhooks),
 * NO el access token de la app.
 */
function validarFirmaMP(req: Request, paymentId: string, ts: string): boolean {
  const signature = req.headers.get("x-signature");
  if (!signature) return false;

  const v1 = signature
    .split(";")
    .find((p) => p.startsWith("v1="))
    ?.split("=")[1];
  if (!v1) return false;

  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) {
    console.warn(
      "[webhook] Falta MP_WEBHOOK_SECRET, no se puede validar firma",
    );
    return false;
  }

  // Manifest oficial MP (topic=payment): id del pago + topic + timestamp
  const manifest = `id:${paymentId};request-topic:payment;ts:${ts}`;
  const calculado = crypto
    .createHmac("sha256", secret)
    .update(manifest)
    .digest("hex");

  // Comparación en tiempo constante para evitar timing attacks
  return crypto.timingSafeEqual(
    Buffer.from(calculado, "hex"),
    Buffer.from(v1, "hex"),
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // 1. Filtrar solo notificaciones de pago (topic=payment o type=payment)
    const topic = body.topic ?? body.type;
    if (topic !== "payment") {
      return NextResponse.json({ ok: true, mensaje: "Ignorado" });
    }

    const paymentId = body.data?.id ?? body.id;
    if (!paymentId) {
      return NextResponse.json(
        { ok: false, mensaje: "Sin paymentId" },
        { status: 400 },
      );
    }

    // 2. Validación de firma (defensa adicional; la doble verificación es la definitiva)
    const ts =
      req.headers
        .get("x-signature")
        ?.split(";")
        .find((p) => p.startsWith("ts="))
        ?.split("=")[1] ?? "";
    const firmaOk = validarFirmaMP(req, String(paymentId), ts);
    if (!firmaOk) {
      console.warn(
        `[webhook] Firma inválida para payment ${paymentId}. Procedo con doble verificación.`,
      );
    }

    // 3. DOBLE VERIFICACIÓN con el token de la APP (no del estudio):
    //    el token de la app puede consultar CUALQUIER pago autorizado,
    //    sin depender de qué estudio lo originó.
    const tokenApp = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!tokenApp) {
      console.error("[webhook] Falta MERCADOPAGO_ACCESS_TOKEN en variables");
      return NextResponse.json(
        { ok: false, mensaje: "Config incompleta" },
        { status: 500 },
      );
    }

    const response = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      { headers: { Authorization: `Bearer ${tokenApp}` } },
    );
    if (!response.ok) {
      console.error(
        `[webhook] GET /payments/${paymentId} → ${response.status}`,
      );
      return NextResponse.json(
        { ok: false, mensaje: "MP no respondió" },
        { status: 502 },
      );
    }
    const payment = await response.json();

    // 4. Solo procesamos approved (MP también envía pending/rejected, los ignoramos)
    if (payment.status !== "approved") {
      return NextResponse.json({
        ok: true,
        mensaje: `Estado ${payment.status} ignorado`,
      });
    }

    const reservaId = payment.external_reference;
    if (!reservaId) {
      console.warn(`[webhook] Pago ${paymentId} sin external_reference`);
      return NextResponse.json({ ok: true, mensaje: "Sin external_reference" });
    }

    // 🔒 BLINDAJE 3: reserva existe
    const { data: reserva, error: reservaError } = await adminDb
      .from("reservas")
      .select(
        "estudio_id, cliente_nombre, cliente_apellido, total, sena, estado",
      )
      .eq("id", reservaId)
      .single();

    if (reservaError || !reserva) {
      console.error(`[webhook] Reserva ${reservaId} no encontrada`);
      return NextResponse.json(
        { ok: false, mensaje: "Reserva no encontrada" },
        { status: 404 },
      );
    }

    // 🔒 BLINDAJE 4: idempotencia (MP a veces reenvía)
    if (reserva.estado === "pagada") {
      console.log(`[webhook] Reserva ${reservaId} ya estaba pagada. Ignoro.`);
      return NextResponse.json({ ok: true, mensaje: "Ya procesado" });
    }

    // 5. Actualizar turnos y reserva + registrar pago
    await adminDb
      .from("turnos")
      .update({ estado: "pagado" })
      .eq("reserva_id", reservaId);
    await adminDb
      .from("reservas")
      .update({ estado: "pagada" })
      .eq("id", reservaId);
    await adminDb.from("pagos").insert({
      estudio_id: reserva.estudio_id,
      reserva_id: reservaId,
      mp_payment_id: String(paymentId),
      monto: payment.transaction_amount,
      estado: "approved",
      raw: payment,
    });

    console.log(`✅ Pago aprobado y registrado: ${reservaId}`);

    // 6. Notificar al estudio
    if (reserva.estudio_id) {
      try {
        await enviarNotificacionAEstudio(reserva.estudio_id, {
          titulo: "💰 Nueva seña pagada",
          cuerpo: `${reserva.cliente_nombre} ${reserva.cliente_apellido} · Seña $${reserva.sena?.toLocaleString("es-AR")} · Total $${reserva.total?.toLocaleString("es-AR")}`,
          url: "/admin/reservas",
          tag: `pago-${reservaId}`,
        });
      } catch (e) {
        console.error("[webhook] fallo enviando notificación:", e);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    console.error("[pago/webhook] Error:", e);
    return NextResponse.json(
      { ok: false, mensaje: "Error interno" },
      { status: 500 },
    );
  }
}
