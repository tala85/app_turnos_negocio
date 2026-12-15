import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";
import { enviarNotificacionAEstudio } from "@/lib/webpush";
import { enviarEmail, plantillaRecordatorioVencimiento } from "@/lib/email";

// ── Helpers ─────────────────────────────────────────────
function aFechaISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function sumarDias(fecha: Date, dias: number): Date {
  const r = new Date(fecha);
  r.setDate(r.getDate() + dias);
  return r;
}

type EstudioConVencimiento = {
  id: string;
  nombre: string;
  slug: string;
  email: string;
  tipo: "trial" | "suscripcion";
  vence: Date;
};

async function buscarEstudiosPorVencimiento(
  fecha: Date,
): Promise<EstudioConVencimiento[]> {
  const fechaISO = aFechaISO(fecha);

  // Estudios con trial_fin = fecha
  const { data: trials } = await adminDb
    .from("estudios")
    .select("id, nombre, slug, email")
    .eq("trial_fin", fechaISO)
    .eq("estado", "aprobado");

  // Estudios con suscripcion_hasta = fecha
  const { data: suscripciones } = await adminDb
    .from("estudios")
    .select("id, nombre, slug, email")
    .eq("suscripcion_hasta", fechaISO)
    .eq("estado", "aprobado");

  const resultados: EstudioConVencimiento[] = [];

  for (const t of trials ?? []) {
    resultados.push({
      id: t.id,
      nombre: t.nombre,
      slug: t.slug,
      email: t.email,
      tipo: "trial",
      vence: fecha,
    });
  }

  for (const s of suscripciones ?? []) {
    resultados.push({
      id: s.id,
      nombre: s.nombre,
      slug: s.slug,
      email: s.email,
      tipo: "suscripcion",
      vence: fecha,
    });
  }

  return resultados;
}

async function yaEnviadoHoy(estudioId: string, tipo: string): Promise<boolean> {
  const hoy = aFechaISO(new Date());
  const { data } = await adminDb
    .from("recordatorios")
    .select("id")
    .eq("estudio_id", estudioId)
    .eq("tipo", tipo)
    .gte("enviado_en", `${hoy}T00:00:00`)
    .limit(1);
  return (data?.length ?? 0) > 0;
}

async function registrarEnvio(estudioId: string, tipo: string) {
  await adminDb.from("recordatorios").insert({ estudio_id: estudioId, tipo });
}

// ── Cron ────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const secretUrl = new URL(req.url).searchParams.get("secret");
  const esperado = `Bearer ${process.env.CRON_SECRET}`;
  if (auth !== esperado && secretUrl !== process.env.CRON_SECRET) {
    return NextResponse.json(
      { ok: false, mensaje: "No autorizado" },
      { status: 401 },
    );
  }

  try {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const resumen = {
      cinco_dias: { enviados: 0, fallidos: 0 },
      un_dia: { enviados: 0, fallidos: 0 },
      vencido: { enviados: 0, fallidos: 0 },
    };

    // ── FASE 1: 5 días antes ────────────────────────────
    const en5Dias = sumarDias(hoy, 5);
    const estudios5 = await buscarEstudiosPorVencimiento(en5Dias);

    for (const est of estudios5) {
      if (await yaEnviadoHoy(est.id, "5_dias")) continue;

      try {
        const plantilla = plantillaRecordatorioVencimiento({
          nombre: est.nombre,
          slug: est.slug,
          fechaVencimiento: en5Dias.toLocaleDateString("es-AR"),
          diasRestantes: 5,
          tipo: "5_dias",
        });

        // Push
        await enviarNotificacionAEstudio(est.id, {
          titulo: "⏰ Tu suscripción vence en 5 días",
          cuerpo: `Hola ${est.nombre}, tu acceso vence el ${en5Dias.toLocaleDateString("es-AR")}. Renová ahora.`,
          url: "/admin/plan",
          tag: `recordatorio-5d-${est.id}`,
        });

        // Email
        if (est.email) {
          await enviarEmail({
            to: est.email,
            ...plantilla,
          });
        }

        await registrarEnvio(est.id, "5_dias");
        resumen.cinco_dias.enviados++;
      } catch (e) {
        console.error(`[recordatorios] error 5 días ${est.id}:`, e);
        resumen.cinco_dias.fallidos++;
      }
    }

    // ── FASE 2: 1 día antes ─────────────────────────────
    const en1Dia = sumarDias(hoy, 1);
    const estudios1 = await buscarEstudiosPorVencimiento(en1Dia);

    for (const est of estudios1) {
      if (await yaEnviadoHoy(est.id, "1_dia")) continue;

      try {
        const plantilla = plantillaRecordatorioVencimiento({
          nombre: est.nombre,
          slug: est.slug,
          fechaVencimiento: en1Dia.toLocaleDateString("es-AR"),
          diasRestantes: 1,
          tipo: "1_dia",
        });

        await enviarNotificacionAEstudio(est.id, {
          titulo: "⚠️ Tu suscripción vence mañana",
          cuerpo: `Hola ${est.nombre}, mañana vence tu acceso. Renová hoy para no perder tu agenda.`,
          url: "/admin/plan",
          tag: `recordatorio-1d-${est.id}`,
        });

        if (est.email) {
          await enviarEmail({ to: est.email, ...plantilla });
        }

        await registrarEnvio(est.id, "1_dia");
        resumen.un_dia.enviados++;
      } catch (e) {
        console.error(`[recordatorios] error 1 día ${est.id}:`, e);
        resumen.un_dia.fallidos++;
      }
    }

    // ── FASE 3: vencido hoy ─────────────────────────────
    const estudiosVencidos = await buscarEstudiosPorVencimiento(hoy);

    for (const est of estudiosVencidos) {
      if (await yaEnviadoHoy(est.id, "vencido")) continue;

      try {
        const plantilla = plantillaRecordatorioVencimiento({
          nombre: est.nombre,
          slug: est.slug,
          fechaVencimiento: hoy.toLocaleDateString("es-AR"),
          diasRestantes: 0,
          tipo: "vencido",
        });

        await enviarNotificacionAEstudio(est.id, {
          titulo: "🔒 Tu suscripción venció",
          cuerpo: `Hola ${est.nombre}, tu acceso venció hoy. Reactivalo para recuperar tu panel.`,
          url: "/admin/plan",
          tag: `recordatorio-vencido-${est.id}`,
        });

        if (est.email) {
          await enviarEmail({ to: est.email, ...plantilla });
        }

        await registrarEnvio(est.id, "vencido");
        resumen.vencido.enviados++;
      } catch (e) {
        console.error(`[recordatorios] error vencido ${est.id}:`, e);
        resumen.vencido.fallidos++;
      }
    }

    return NextResponse.json({ ok: true, resumen });
  } catch (e: unknown) {
    const err = e as {
      message?: string;
      code?: string;
      details?: string;
    } | null;
    const mensaje =
      err?.message ?? (e instanceof Error ? e.message : "Error interno");
    console.error("[cron recordatorios]", JSON.stringify(err ?? String(e)));
    return NextResponse.json(
      { ok: false, mensaje, code: err?.code ?? null },
      { status: 500 },
    );
  }
}
