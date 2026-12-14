import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { generarToken } from "@/lib/auth-token";
import { obtenerEstudioPorSlug, verificarPassword } from "@/lib/estudios";
import {
  bloqueoActivo,
  registrarFallos,
  limpiarIntentos,
} from "@/lib/login-rate-limit";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ estudio: string }> },
) {
  const { estudio: slug } = await params;

  try {
    // 🚦 PORTERO: IP del cliente (Vercel la manda en x-forwarded-for)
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

    // ✅ Compara contra el hash bcrypt. Sin console.log de contraseñas.
    if (!verificarPassword(estudio.admin_password_hash, password)) {
      // 🚦 Fallo: cuenta para la IP (8 → 10 min) y para el estudio (30 → 15 min)
      await registrarFallos([
        { clave: claveIp, max: 8, minutos: 10 },
        { clave: claveSlug, max: 30, minutos: 15 },
      ]);
      return NextResponse.json(
        { ok: false, mensaje: "Contraseña incorrecta" },
        { status: 401 },
      );
    }

    // 🔒 Bloquear estudios no aprobados
    if (estudio.estado !== "aprobado") {
      const msg =
        estudio.estado === "suspendido"
          ? "Tu cuenta fue suspendida. Contactá a soporte."
          : "Tu cuenta está en revisión. Te avisamos cuando esté activa.";
      return NextResponse.json({ ok: false, mensaje: msg }, { status: 403 });
    }

    // 🎁 Bloquear trial vencido (NULL = sin trial, no se bloquea)
    if (estudio.trial_fin && new Date(estudio.trial_fin) < new Date()) {
      return NextResponse.json(
        {
          ok: false,
          mensaje:
            "Tu período de prueba terminó. Suscribite para seguir usando TurnosPro.",
        },
        { status: 403 },
      );
    }

    // ✅ Login correcto: reset de contadores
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
