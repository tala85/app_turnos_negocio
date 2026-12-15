import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { adminDb } from "@/lib/supabase/admin";
import { precioPlan } from "@/lib/precio";

export async function POST(req: NextRequest) {
  try {
    const { slug } = await req.json();
    if (!slug)
      return NextResponse.json(
        { ok: false, mensaje: "Falta slug" },
        { status: 400 },
      );

    const { data: estudio } = await adminDb
      .from("estudios")
      .select("id, nombre, estado")
      .eq("slug", slug)
      .single();
    if (!estudio)
      return NextResponse.json(
        { ok: false, mensaje: "Estudio no encontrado" },
        { status: 404 },
      );
    if (estudio.estado !== "aprobado")
      return NextResponse.json(
        { ok: false, mensaje: "El estudio no está activo" },
        { status: 403 },
      );

    // 💰 La suscripción la cobra la PLATAFORMA (tu cuenta), no el estudio.
    const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!token)
      return NextResponse.json(
        { ok: false, mensaje: "Configuración de pago incompleta" },
        { status: 500 },
      );

    const precio = Number(await precioPlan()).toFixed(2); // string con 2 decimales
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://turnopro.net.ar";

    // 🆕 Body de Orders API (Checkout Pro)
    const payload = {
      type: "online",
      processing_mode: "manual",
      capture_mode: "automatic_async",
      total_amount: precio,
      external_reference: `suscripcion_${estudio.id}`, // 🆕 guion bajo, no ":"
      description: `Suscripción TurnosPro · Plan Esencial (30 días) · ${estudio.nombre}`,
      items: [
        {
          title: `Suscripción TurnosPro · Plan Esencial (30 días) · ${estudio.nombre}`,
          quantity: 1,
          unit_price: precio,
        },
      ],
      config: {
        online: {
          success_url: `${appUrl}/plan/${slug}?pago=ok`,
          failure_url: `${appUrl}/plan/${slug}?pago=fallo`,
          pending_url: `${appUrl}/plan/${slug}?pago=pendiente`,
          auto_return: "approved",
          callback_url: `${appUrl}/api/pago/webhook`,
        },
      },
    };

    const res = await fetch("https://api.mercadopago.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": randomUUID(), // nueva por cada cobro (renovaciones mensuales)
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      console.error("[suscripcion/crear] MP:", res.status, data);
      return NextResponse.json(
        { ok: false, mensaje: data.message || "Error al crear el cobro" },
        { status: res.status },
      );
    }

    return NextResponse.json({
      ok: true,
      initPoint: data.checkout_url, // 🆕 antes init_point, ahora checkout_url
    });
  } catch (e) {
    console.error("[suscripcion/crear]", e);
    return NextResponse.json(
      { ok: false, mensaje: "Error interno" },
      { status: 500 },
    );
  }
}
