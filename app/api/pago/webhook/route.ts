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

const mpGet = async (path: string, token: string) => {
  const res = await fetch(`https://api.mercadopago.com${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return res.json();
};

// 🔁 Lógica de negocio (suscripción + seña), igual que antes pero reutilizable
type PagoMP = {
  id: string | number;
  status: string;
  external_reference?: string | null;
  transaction_amount?: number;
};

async function procesarPago(payment: PagoMP) {
  const paymentId = String(payment.id);
  const ref = String(payment.external_reference ?? "");

  // 💰 RAMA SUSCRIPCIÓN
  if (ref.startsWith("suscripcion:") || ref.startsWith("suscripcion_")) {
    const pref = ref.startsWith("suscripcion:")
      ? "suscripcion:"
      : "suscripcion_";
    const estudioId = ref.slice(pref.length);

    const { data: ya } = await adminDb
      .from("pagos")
      .select("id")
      .eq("mp_payment_id", paymentId)
      .single();
    if (ya) return { ok: true, mensaje: "Ya procesado" };

    const { data: est } = await adminDb
      .from("estudios")
      .select("nombre, suscripcion_hasta")
      .eq("id", estudioId)
      .single();
    if (!est) return { ok: false, mensaje: "Estudio no encontrado" };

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
      mp_payment_id: paymentId,
      monto: Number(payment.transaction_amount ?? 0),
      estado: "approved",
      tipo: "suscripcion",
      raw: JSON.parse(JSON.stringify(payment)),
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
    return { ok: true };
  }

  // 💅 RAMA SEÑA
  const reservaId = ref;
  if (!reservaId) return { ok: true, mensaje: "Sin external_reference" };

  const { data: reserva } = await adminDb
    .from("reservas")
    .select("estudio_id, cliente_nombre, cliente_apellido, total, sena, estado")
    .eq("id", reservaId)
    .single();
  if (!reserva) return { ok: false, mensaje: "Reserva no encontrada" };
  if (reserva.estado === "pagada") return { ok: true, mensaje: "Ya procesado" };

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
    mp_payment_id: paymentId,
    monto: Number(payment.transaction_amount ?? 0),
    estado: "approved",
    tipo: "sena",
    raw: JSON.parse(JSON.stringify(payment)),
  });
  try {
    await enviarNotificacionAEstudio(reserva.estudio_id, {
      titulo: "💰 Nueva seña pagada",
      cuerpo: `${reserva.cliente_nombre} ${reserva.cliente_apellido} · Seña $${reserva.sena?.toLocaleString("es-AR")} · Total $${reserva.total?.toLocaleString("es-AR")}`,
      url: "/admin/reservas",
      tag: `pago-${reservaId}`,
    });
  } catch (e) {
    console.error("[webhook] push sena:", e);
  }
  return { ok: true };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const topic = body.topic ?? body.type;
    const tokenApp = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!tokenApp)
      return NextResponse.json(
        { ok: false, mensaje: "Config incompleta" },
        { status: 500 },
      );

    // 🆕 Orders (Checkout Pro moderno) notifica con topic "orders"
    if (topic === "orders" || topic === "order") {
      const orderId = body.data?.id ?? body.id;
      if (!orderId)
        return NextResponse.json(
          { ok: false, mensaje: "Sin orderId" },
          { status: 400 },
        );
      const order = await mpGet(`/v1/orders/${orderId}`, tokenApp);
      const ref = order?.external_reference;
      if (!ref)
        return NextResponse.json({ ok: true, mensaje: "Orden sin referencia" });
      const search = await mpGet(
        `/v1/payments/search?external_reference=${encodeURIComponent(ref)}&sort=date_created&criteria=desc`,
        tokenApp,
      );
      for (const p of search?.results ?? []) {
        if (p.status === "approved") await procesarPago(p);
      }
      return NextResponse.json({ ok: true });
    }

    // Topic clásico "payment"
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
    const payment = await mpGet(`/v1/payments/${paymentId}`, tokenApp);
    if (!payment)
      return NextResponse.json(
        { ok: false, mensaje: "MP no respondió" },
        { status: 502 },
      );
    if (payment.status !== "approved")
      return NextResponse.json({
        ok: true,
        mensaje: `Estado ${payment.status} ignorado`,
      });

    const r = await procesarPago(payment);
    return NextResponse.json(r);
  } catch (e) {
    console.error("[pago/webhook] Error:", e);
    return NextResponse.json(
      { ok: false, mensaje: "Error interno" },
      { status: 500 },
    );
  }
}
