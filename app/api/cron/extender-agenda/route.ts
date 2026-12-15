import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";

const DIAS_VENTANA = 45;

// ── Helpers ─────────────────────────────────────────────
function aFechaISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function aISOMedianoche(d: Date): string {
  return new Date(
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0),
  ).toISOString();
}

type SlotNuevo = {
  estudio_id: string;
  inicio: string;
  fin: string;
  estado: string;
};

function agregarSlots(
  destino: SlotNuevo[],
  estudioId: string,
  fecha: Date,
  horaInicio: string,
  horaFin: string,
  paso: number,
  existentes: Set<string>,
) {
  const [hI, mI] = horaInicio.split(":").map(Number);
  const [hF, mF] = horaFin.split(":").map(Number);
  const inicioMin = hI * 60 + mI;
  const finMin = hF * 60 + mF;

  for (let m = inicioMin; m + paso <= finMin; m += paso) {
    const ini = new Date(
      Date.UTC(
        fecha.getFullYear(),
        fecha.getMonth(),
        fecha.getDate(),
        Math.floor(m / 60),
        m % 60,
        0,
      ),
    );
    const fin = new Date(
      Date.UTC(
        fecha.getFullYear(),
        fecha.getMonth(),
        fecha.getDate(),
        Math.floor((m + paso) / 60),
        (m + paso) % 60,
        0,
      ),
    );
    const isoIni = ini.toISOString();
    if (!existentes.has(isoIni)) {
      existentes.add(isoIni);
      destino.push({
        estudio_id: estudioId,
        inicio: isoIni,
        fin: fin.toISOString(),
        estado: "libre",
      });
    }
  }
}

const LIBRE_LIMPIO = {
  estado: "libre",
  reserva_id: null,
  bloqueo_hasta: null,
  cliente_dni: null,
  servicios: "[]",
  monto_total: 0,
  monto_sena: 0,
};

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
    // 🧹 FASE 0: higiene diaria de la agenda
    const ahoraIso = new Date().toISOString();
    const limpieza = { bloqueos: 0, huerfanos: 0, zombis: 0 };

    // a) Bloqueos expirados → libres
    const { data: bloqueosViejos } = await adminDb
      .from("turnos")
      .select("id")
      .eq("estado", "bloqueado")
      .not("bloqueo_hasta", "is", null)
      .lt("bloqueo_hasta", ahoraIso);
    if (bloqueosViejos && bloqueosViejos.length > 0) {
      await adminDb
        .from("turnos")
        .update(LIBRE_LIMPIO)
        .in(
          "id",
          bloqueosViejos.map((t) => t.id),
        );
      limpieza.bloqueos = bloqueosViejos.length;
    }

    // b) Huérfanos: confirmados/bloqueados sin reserva → libres
    const { data: huerfanos } = await adminDb
      .from("turnos")
      .select("id")
      .in("estado", ["confirmado", "bloqueado"])
      .is("reserva_id", null);
    if (huerfanos && huerfanos.length > 0) {
      await adminDb
        .from("turnos")
        .update(LIBRE_LIMPIO)
        .in(
          "id",
          huerfanos.map((t) => t.id),
        );
      limpieza.huerfanos = huerfanos.length;
    }

    // c) Reservas "bloqueadas" zombis (>24 h sin pagar) → canceladas y turnos libres
    const hace24h = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data: zombis } = await adminDb
      .from("reservas")
      .select("id, turno_ids")
      .eq("estado", "bloqueada")
      .lt("created_at", hace24h);
    for (const z of zombis ?? []) {
      if (z.turno_ids && z.turno_ids.length > 0) {
        await adminDb.from("turnos").update(LIBRE_LIMPIO).in("id", z.turno_ids);
      }
      await adminDb
        .from("reservas")
        .update({ estado: "cancelada" })
        .eq("id", z.id);
      limpieza.zombis += 1;
    }

    // 🌱 FASE 1: extender agenda (comportamiento original)
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const { data: estudios, error: errEstudios } = await adminDb
      .from("estudios")
      .select(
        "id, paso_minutos, horarios_trabajo(dia_semana, hora_inicio, hora_fin, activo)",
      );

    if (errEstudios) throw errEstudios;

    let totalInsertados = 0;
    const detalle: string[] = [];

    for (const estudio of estudios || []) {
      const paso = Number(estudio.paso_minutos) || 30;
      const horarios = (estudio.horarios_trabajo || []).filter((h) => h.activo);

      const { data: maxRow } = await adminDb
        .from("turnos")
        .select("inicio")
        .eq("estudio_id", estudio.id)
        .order("inicio", { ascending: false })
        .limit(1);

      const ultimoDia = maxRow?.[0]?.inicio ? new Date(maxRow[0].inicio) : null;
      if (ultimoDia) ultimoDia.setHours(0, 0, 0, 0);

      const desde = ultimoDia
        ? new Date(
            ultimoDia.getFullYear(),
            ultimoDia.getMonth(),
            ultimoDia.getDate() + 1,
          )
        : new Date(hoy);
      const hasta = new Date(hoy);
      hasta.setDate(hoy.getDate() + DIAS_VENTANA);

      const { data: existentes } = await adminDb
        .from("turnos")
        .select("inicio")
        .eq("estudio_id", estudio.id)
        .gte("inicio", aISOMedianoche(desde));
      const iniciosExistentes = new Set<string>(
        (existentes || []).map((t) => t.inicio),
      );

      const nuevos: SlotNuevo[] = [];

      if (desde <= hasta) {
        for (let d = new Date(desde); d <= hasta; d.setDate(d.getDate() + 1)) {
          const franjas = horarios.filter((h) => h.dia_semana === d.getDay());
          for (const f of franjas) {
            agregarSlots(
              nuevos,
              estudio.id,
              d,
              f.hora_inicio,
              f.hora_fin,
              paso,
              iniciosExistentes,
            );
          }
        }
      }

      const { data: excepciones } = await adminDb
        .from("horarios_excepciones")
        .select("fecha, hora_inicio, hora_fin")
        .eq("estudio_id", estudio.id)
        .gte("fecha", aFechaISO(hoy));

      for (const ex of excepciones || []) {
        const fecha = new Date(ex.fecha + "T00:00:00");
        agregarSlots(
          nuevos,
          estudio.id,
          fecha,
          ex.hora_inicio,
          ex.hora_fin,
          paso,
          iniciosExistentes,
        );
      }

      if (nuevos.length > 0) {
        const { data, error: errInsert } = await adminDb
          .from("turnos")
          .upsert(nuevos, {
            onConflict: "estudio_id,inicio",
            ignoreDuplicates: true,
          })
          .select("id");

        if (errInsert) throw errInsert;

        const realmenteInsertados = (data || []).length;
        if (realmenteInsertados > 0) {
          totalInsertados += realmenteInsertados;
          detalle.push(
            `estudio ${estudio.id.slice(0, 8)}: +${realmenteInsertados} turnos (${nuevos.length - realmenteInsertados} ya existían)`,
          );
        }
      }
    }

    return NextResponse.json({
      ok: true,
      insertados: totalInsertados,
      limpieza,
      detalle,
    });
  } catch (e: unknown) {
    const err = e as {
      message?: string;
      code?: string;
      details?: string;
      hint?: string;
    } | null;
    const mensaje =
      err?.message ?? (e instanceof Error ? e.message : "Error interno");

    console.error("[cron extender-agenda]", JSON.stringify(err ?? String(e)));

    return NextResponse.json(
      {
        ok: false,
        mensaje,
        code: err?.code ?? null,
        details: err?.details ?? null,
      },
      { status: 500 },
    );
  }
}
