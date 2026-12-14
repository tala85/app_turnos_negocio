import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";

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
    if (estudio.estado !== "aprobado") {
      return NextResponse.json(
        { ok: false, mensaje: "El estudio no está activo" },
        { status: 403 },
      );
    }

    // 💰 La suscripción la cobra la PLATAFORMA (tu cuenta), no el estudio.
    const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!token)
      return NextResponse.json(
        { ok: false, mensaje: "Configuración de pago incompleta" },
        { status: 500 },
      );

    const precio = Number(
      process.env.NEXT_PUBLIC_PRECIO_PLAN_MENSUAL ||
        process.env.PRECIO_PLAN_MENSUAL ||
        15000,
    );
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://turnopro.net.ar";

    const payload = {
      items: [
        {
          title: `Suscripción TurnosPro · Plan Esencial (30 días) · ${estudio.nombre}`,
          quantity: 1,
          unit_price: precio,
          currency_id: "ARS",
        },
      ],
      external_reference: `suscripcion:${estudio.id}`,
      back_urls: {
        success: `${appUrl}/plan/${slug}?pago=ok`,
        failure: `${appUrl}/plan/${slug}?pago=fallo`,
        pending: `${appUrl}/plan/${slug}?pago=pendiente`,
      },
      notification_url: `${appUrl}/api/pago/webhook`,
    };

    const res = await fetch(
      "https://api.mercadopago.com/checkout/preferences",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
    );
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
      initPoint: data.init_point || data.sandbox_init_point,
    });
  } catch (e) {
    console.error("[suscripcion/crear]", e);
    return NextResponse.json(
      { ok: false, mensaje: "Error interno" },
      { status: 500 },
    );
  }
}
