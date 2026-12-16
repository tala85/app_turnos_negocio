import { NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";
import { enviarNotificacionAEstudio } from "@/lib/webpush";
import crypto from "crypto";

function validarFirmaMP(req: Request, paymentId: string, ts: string): boolean {
  const signature = req.headers.get("x-signature");
  if (!signature) return false;
  const v1 = signature
    .split(";")
    .find((p) => p.startsWith("v1="))
    ?.split("=")[1];
  if (!v1) return false;
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return false;
  const manifest = `id:${paymentId};request-topic:payment;ts:${ts}`;
  const calculado = crypto
    .createHmac("sha256", secret)
    .update(manifest)
    .digest("hex");
  try {
    return crypto.timingSafeEqual(
      Buffer.from(calculado, "hex"),
      Buffer.from(v1, "hex"),
    );
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const topic = body.topic ?? body.type;
    if (topic !== "payment")
      return NextResponse.json({ ok: true, mensaje: "Ignorado" });

    const paymentId = body.data?.id ?? body.id;
    if (!paymentId)
      return NextResponse.json(
        { ok: false, mensaje: "Sin paymentId" },
        { status: 400 },
      );

    const ts =
      req.headers
        .get("x-signature")
        ?.split(";")
        .find((p) => p.startsWith("ts="))
        ?.split("=")[1] ?? "";
    if (!validarFirmaMP(req, String(paymentId), ts)) {
      console.warn(
        `[webhook] Firma inválida para payment ${paymentId}. Procedo con doble verificación.`,
      );
    }

    const tokenApp = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!tokenApp)
      return NextResponse.json(
        { ok: false, mensaje: "Config incompleta" },
        { status: 500 },
      );

    const response = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      {
        headers: { Authorization: `Bearer ${tokenApp}` },
      },
    );
    if (!response.ok)
      return NextResponse.json(
        { ok: false, mensaje: "MP no respondió" },
        { status: 502 },
      );
    const payment = await response.json();
    if (payment.status !== "approved") {
      return NextResponse.json({
        ok: true,
        mensaje: `Estado ${payment.status} ignorado`,
      });
    }

    const ref = String(payment.external_reference ?? "");

    // 💰 RAMA SUSCRIPCIÓN: la dueña le pagó a la plataforma
    const prefSus = ref.startsWith("suscripcion:")
      ? "suscripcion:"
      : ref.startsWith("suscripcion_")
        ? "suscripcion_"
        : null;
    if (prefSus) {
      const estudioId = ref.slice(prefSus.length);

      const { data: ya } = await adminDb
        .from("pagos")
        .select("id")
        .eq("mp_payment_id", String(paymentId))
        .single();
      if (ya) return NextResponse.json({ ok: true, mensaje: "Ya procesado" });

      const { data: est } = await adminDb
        .from("estudios")
        .select("nombre, suscripcion_hasta")
        .eq("id", estudioId)
        .single();
      if (!est)
        return NextResponse.json(
          { ok: false, mensaje: "Estudio no encontrado" },
          { status: 404 },
        );

      const ahora = new Date();
      const base =
        est.suscripcion_hasta && new Date(est.suscripcion_hasta) > ahora
          ? new Date(est.suscripcion_hasta)
          : ahora;
      const nueva = new Date(base.getTime() + 30 * 24 * 3600 * 1000);

      await adminDb
        .from("estudios")
        .update({ suscripcion_hasta: nueva.toISOString() })
        .eq("id", estudioId);
      await adminDb.from("pagos").insert({
        estudio_id: estudioId,
        reserva_id: null,
        mp_payment_id: String(paymentId),
        monto: payment.transaction_amount,
        estado: "approved",
        tipo: "suscripcion",
        raw: payment,
      });

      try {
        await enviarNotificacionAEstudio(estudioId, {
          titulo: "✅ Suscripción activa",
          cuerpo: `Tu plan Esencial está pago hasta el ${nueva.toLocaleDateString("es-AR")}.`,
          url: "/admin/reservas",
          tag: `suscripcion-${estudioId}`,
        });
      } catch (e) {
        console.error("[webhook] push suscripcion:", e);
      }

      console.log(
        `✅ Suscripción extendida: ${estudioId} hasta ${nueva.toISOString()}`,
      );
      return NextResponse.json({ ok: true });
    }

    // 💅 RAMA SEÑA (lógica original intacta)
    const reservaId = ref;
    if (!reservaId)
      return NextResponse.json({ ok: true, mensaje: "Sin external_reference" });

    const { data: reserva, error: reservaError } = await adminDb
      .from("reservas")
      .select(
        "estudio_id, cliente_nombre, cliente_apellido, total, sena, estado",
      )
      .eq("id", reservaId)
      .single();
    if (reservaError || !reserva) {
      return NextResponse.json(
        { ok: false, mensaje: "Reserva no encontrada" },
        { status: 404 },
      );
    }
    if (reserva.estado === "pagada")
      return NextResponse.json({ ok: true, mensaje: "Ya procesado" });

    await adminDb
      .from("turnos")
      .update({ estado: "pagado" })
      .eq("reserva_id", reservaId);
    await adminDb
      .from("reservas")
      .update({ estado: "pagada", metodo_cobro: "mp" })
      .eq("id", reservaId);
    await adminDb.from("pagos").insert({
      estudio_id: reserva.estudio_id,
      reserva_id: reservaId,
      mp_payment_id: String(paymentId),
      monto: payment.transaction_amount,
      estado: "approved",
      tipo: "sena",
      raw: payment,
    });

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
  } catch (e) {
    console.error("[pago/webhook] Error:", e);
    return NextResponse.json(
      { ok: false, mensaje: "Error interno" },
      { status: 500 },
    );
  }
}
