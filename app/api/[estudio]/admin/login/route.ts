import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { generarToken } from "@/lib/auth-token";
import { obtenerEstudioPorSlug, verificarPassword } from "@/lib/estudios";
import {
  bloqueoActivo,
  registrarFallos,
  limpiarIntentos,
} from "@/lib/login-rate-limit";
import { adminDb } from "@/lib/supabase/admin";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ estudio: string }> },
) {
  const { estudio: slug } = await params;

  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "sin-ip";
    const claveIp = `ip:${ip}`;
    const claveSlug = `slug:${slug}`;

    const bloqueo = await bloqueoActivo([claveIp, claveSlug]);
    if (bloqueo) {
      const mins = Math.max(
        1,
        Math.ceil((new Date(bloqueo.hasta).getTime() - Date.now()) / 60_000),
      );
      return NextResponse.json(
        {
          ok: false,
          mensaje: `Demasiados intentos. Probá de nuevo en ${mins} minuto(s).`,
        },
        { status: 429 },
      );
    }

    const body = await req.json();
    const { password } = body;

    const estudio = await obtenerEstudioPorSlug(slug);
    if (!estudio) {
      return NextResponse.json(
        { ok: false, mensaje: "Estudio no encontrado" },
        { status: 404 },
      );
    }

    if (!verificarPassword(estudio.admin_password_hash, password)) {
      await registrarFallos([
        { clave: claveIp, max: 8, minutos: 10 },
        { clave: claveSlug, max: 30, minutos: 15 },
      ]);
      return NextResponse.json(
        { ok: false, mensaje: "Contraseña incorrecta" },
        { status: 401 },
      );
    }

    if (estudio.estado !== "aprobado") {
      const msg =
        estudio.estado === "suspendido"
          ? "Tu cuenta fue suspendida. Contactá a soporte."
          : "Tu cuenta está en revisión. Te avisamos cuando esté activa.";
      return NextResponse.json({ ok: false, mensaje: msg }, { status: 403 });
    }

    // 🎁 Ventana de acceso = el mayor entre trial y suscripción
    const { data: ventana } = await adminDb
      .from("estudios")
      .select("trial_fin, suscripcion_hasta")
      .eq("id", estudio.id)
      .single();
    const ahora = new Date();
    const fechas = [ventana?.trial_fin, ventana?.suscripcion_hasta]
      .filter(Boolean)
      .map((f) => new Date(f as string));
    const accesoHasta = fechas.length
      ? new Date(Math.max(...fechas.map((f) => f.getTime())))
      : null;

    if (accesoHasta && accesoHasta < ahora) {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL || "https://turnopro.net.ar";
      return NextResponse.json(
        {
          ok: false,
          codigo: "acceso_vencido",
          mensaje: `Tu acceso venció el ${accesoHasta.toLocaleDateString("es-AR")}. Reactivalo en ${appUrl}/plan/${slug}`,
        },
        { status: 403 },
      );
    }

    await limpiarIntentos([claveIp, claveSlug]);

    const token = await generarToken(estudio.id);
    const cookieStore = await cookies();
    cookieStore.set("admin_auth", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return NextResponse.json({ ok: true, estudioId: estudio.id });
  } catch (e: unknown) {
    const mensaje = e instanceof Error ? e.message : "Error interno";
    return NextResponse.json({ ok: false, mensaje }, { status: 500 });
  }
}
