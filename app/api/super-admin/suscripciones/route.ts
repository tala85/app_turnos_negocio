import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { adminDb } from "@/lib/supabase/admin";

function autorizado(req: NextRequest): boolean {
  const esperada = process.env.SUPER_ADMIN_PASSWORD;
  const recibida = req.headers.get("x-super-password") ?? "";
  if (!esperada || recibida.length !== esperada.length) return false;
  return crypto.timingSafeEqual(Buffer.from(recibida), Buffer.from(esperada));
}

export async function GET(req: NextRequest) {
  if (!autorizado(req)) {
    return NextResponse.json(
      { ok: false, mensaje: "Contraseña de super-admin incorrecta" },
      { status: 401 },
    );
  }

  const { data: estudios, error } = await adminDb
    .from("estudios")
    .select("id, nombre, slug, estado, trial_fin, suscripcion_hasta")
    .order("nombre");
  if (error)
    return NextResponse.json(
      { ok: false, mensaje: error.message },
      { status: 500 },
    );

  const { data: cfg } = await adminDb
    .from("config_plataforma")
    .select("valor")
    .eq("clave", "precio_plan_mensual")
    .single();
  const precio = Number(
    cfg?.valor ??
      process.env.NEXT_PUBLIC_PRECIO_PLAN_MENSUAL ??
      process.env.PRECIO_PLAN_MENSUAL ??
      15000,
  );

  const ahora = Date.now();
  const filas = (estudios ?? []).map((e) => {
    const trial = e.trial_fin ? new Date(e.trial_fin).getTime() : null;
    const sus = e.suscripcion_hasta
      ? new Date(e.suscripcion_hasta).getTime()
      : null;
    const acceso: "plan" | "prueba" | "vencido" | "sin_plan" =
      sus && sus > ahora
        ? "plan"
        : trial && trial > ahora
          ? "prueba"
          : sus || trial
            ? "vencido"
            : "sin_plan";
    const hasta =
      sus && sus > ahora ? sus : trial && trial > ahora ? trial : null;
    const dias = hasta
      ? Math.max(0, Math.ceil((hasta - ahora) / 86_400_000))
      : 0;
    return {
      id: e.id,
      nombre: e.nombre,
      slug: e.slug,
      estado: e.estado,
      acceso,
      hasta: hasta ? new Date(hasta).toISOString() : null,
      dias,
    };
  });

  const conPlan = filas.filter((f) => f.acceso === "plan").length;
  return NextResponse.json({
    ok: true,
    precio,
    mrr: conPlan * precio,
    filas,
  });
}

export async function POST(req: NextRequest) {
  if (!autorizado(req)) {
    return NextResponse.json(
      { ok: false, mensaje: "Contraseña de super-admin incorrecta" },
      { status: 401 },
    );
  }
  const body = await req.json().catch(() => ({}));
  const n = Number(body?.precio);
  if (!Number.isFinite(n) || n <= 0 || n > 10_000_000) {
    return NextResponse.json(
      { ok: false, mensaje: "Precio inválido" },
      { status: 400 },
    );
  }
  const valor = String(Math.round(n));
  const { error } = await adminDb
    .from("config_plataforma")
    .upsert(
      {
        clave: "precio_plan_mensual",
        valor,
        actualizado_en: new Date().toISOString(),
      },
      { onConflict: "clave" },
    );
  if (error)
    return NextResponse.json(
      { ok: false, mensaje: error.message },
      { status: 500 },
    );
  return NextResponse.json({ ok: true, precio: Math.round(n) });
}
