import { NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const estudioId = searchParams.get("estudioId");
  const fecha = searchParams.get("fecha");
  const duracionMin = searchParams.get("duracionMin");

  if (!estudioId || !fecha || !duracionMin) {
    return NextResponse.json(
      { ok: false, mensaje: "Faltan parámetros" },
      { status: 400 },
    );
  }

  try {
    const [y, m, d] = fecha.split("-").map(Number);
    const diaSemana = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const fechaStr = fecha;

    // 1. Obtener horarios configurados
    const { data: horariosData } = await adminDb
      .from("horarios_trabajo")
      .select("*")
      .eq("estudio_id", estudioId)
      .eq("dia_semana", diaSemana)
      .eq("activo", true);

    // 2. Obtener excepciones para esta fecha
    const { data: excepcionesData } = await adminDb
      .from("horarios_excepciones")
      .select("*")
      .eq("estudio_id", estudioId)
      .eq("fecha", fechaStr);

    // 3. Determinar qué horarios usar
    let horariosUsar = horariosData || [];
    if (excepcionesData && excepcionesData.length > 0) {
      horariosUsar = excepcionesData.map((e) => ({
        hora_inicio: e.hora_inicio,
        hora_fin: e.hora_fin,
      }));
    }

    if (horariosUsar.length === 0) {
      return NextResponse.json({ ok: true, horarios: [] });
    }

    // 4. ✅ NUEVO: Traer TODOS los turnos de ese día para verificar disponibilidad
    const inicioDia = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
    const finDia = new Date(Date.UTC(y, m - 1, d + 1, 0, 0, 0));

    const { data: turnosDelDia } = await adminDb
      .from("turnos")
      .select("inicio, estado, bloqueo_hasta")
      .eq("estudio_id", estudioId)
      .gte("inicio", inicioDia.toISOString())
      .lt("inicio", finDia.toISOString());

    // Construir un Set con los inicios de slots que están REALMENTE libres
    const ahora = new Date();
    const slotsLibres = new Set<string>();

    for (const turno of turnosDelDia || []) {
      const estaLibre =
        turno.estado === "libre" ||
        (turno.estado === "bloqueado" &&
          turno.bloqueo_hasta &&
          new Date(turno.bloqueo_hasta) < ahora);

      if (estaLibre) {
        slotsLibres.add(new Date(turno.inicio).toISOString());
      }
    }

    // 5. Generar candidatos y FILTRAR los que no tienen todos los slots libres
    const duracion = parseInt(duracionMin);
    const slotsNecesarios = Math.ceil(duracion / 30);
    const slotsDisponibles: {
      inicio: string;
      fin: string;
      slots_necesarios: number;
    }[] = [];

    for (const horario of horariosUsar) {
      const [horaIni, minIni] = horario.hora_inicio.split(":").map(Number);
      const [horaFin, minFin] = horario.hora_fin.split(":").map(Number);

      const inicioMinutos = horaIni * 60 + minIni;
      const finMinutos = horaFin * 60 + minFin;

      for (
        let minutos = inicioMinutos;
        minutos + duracion <= finMinutos;
        minutos += 30
      ) {
        const horaInicio = Math.floor(minutos / 60);
        const minInicio = minutos % 60;
        const horaFinSlot = Math.floor((minutos + duracion) / 60);
        const minFinSlot = (minutos + duracion) % 60;

        const inicioISO = new Date(
          Date.UTC(y, m - 1, d, horaInicio, minInicio, 0),
        );
        const finISO = new Date(
          Date.UTC(y, m - 1, d, horaFinSlot, minFinSlot, 0),
        );

        // ✅ VERIFICAR: ¿todos los slots consecutivos están libres?
        let todosLibres = true;
        for (let s = 0; s < slotsNecesarios; s++) {
          const slotInicio = new Date(
            inicioISO.getTime() + s * 30 * 60 * 1000,
          );
          if (!slotsLibres.has(slotInicio.toISOString())) {
            todosLibres = false;
            break;
          }
        }

        if (todosLibres) {
          slotsDisponibles.push({
            inicio: inicioISO.toISOString(),
            fin: finISO.toISOString(),
            slots_necesarios: slotsNecesarios,
          });
        }
      }
    }

    return NextResponse.json({ ok: true, horarios: slotsDisponibles });
  } catch (e: unknown) {
    const mensaje =
      e instanceof Error ? e.message : "Error al obtener horarios";
    return NextResponse.json({ ok: false, mensaje }, { status: 500 });
  }
}