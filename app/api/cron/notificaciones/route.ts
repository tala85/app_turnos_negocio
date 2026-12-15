import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";
import { enviarNotificacionAEstudio } from "@/lib/webpush";
import { enviarEmail } from "@/lib/email";

// ── Tipos ───────────────────────────────────────────────
type ClienteInfo = {
  dni: string;
  nombre: string | null;
  telefono: string | null;
};

type TurnoRaw = {
  id: string;
  inicio: string;
  estado: string;
  estudio_id: string;
  cliente_dni: string | null;
  notificado_5d: boolean;
  notificado_1d: boolean;
  notificado_vencido: boolean;
};

type EstudioInfo = {
  id: string;
  nombre: string;
  slug: string;
  email: string | null;
};

// ── Helpers ─────────────────────────────────────────────
const formatearFecha = (iso: string) =>
  new Date(iso).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const aMedianocheUTC = (d: Date) =>
  new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0),
  );

type TipoNotif = "5d" | "1d" | "vencido";
type ResumenKey = "cinco_dias" | "un_dia" | "vencido";

// ── Autorización (igual que los otros crons) ────────────
function autorizado(req: NextRequest): boolean {
  const esperado = process.env.CRON_SECRET;
  if (!esperado) return false;
  const headerAuth = req.headers.get("authorization");
  const querySecret = new URL(req.url).searchParams.get("secret");
  return headerAuth === `Bearer ${esperado}` || querySecret === esperado;
}

// ── Core: obtener turnos + clientes + estudios ──────────
async function obtenerTurnos(
  desde: Date,
  hasta: Date,
  tipo: TipoNotif,
  campoFlag: string,
) {
  const query = adminDb
    .from("turnos")
    .select(
      "id, inicio, estado, estudio_id, cliente_dni, notificado_5d, notificado_1d, notificado_vencido",
    )
    .in("estado", ["confirmado", "pagado"])
    .eq(campoFlag, false);

  if (tipo === "vencido") query.lt("inicio", desde.toISOString());
  else
    query.gte("inicio", desde.toISOString()).lt("inicio", hasta.toISOString());

  const { data: turnos, error } = await query;
  if (error || !turnos?.length) return [];

  // Clientes
  const dnies = [...new Set(turnos.map((t) => t.cliente_dni).filter(Boolean))];
  const clientesMap = new Map<string, ClienteInfo>();
  if (dnies.length) {
    const { data: clientes } = await adminDb
      .from("clientes")
      .select("dni, nombre, telefono")
      .in("dni", dnies);
    for (const c of clientes ?? []) clientesMap.set(c.dni, c as ClienteInfo);
  }

  // Estudios
  const estudioIds = [...new Set(turnos.map((t) => t.estudio_id))];
  const estudiosMap = new Map<string, EstudioInfo>();
  const { data: estudios } = await adminDb
    .from("estudios")
    .select("id, nombre, slug, email")
    .in("id", estudioIds);
  for (const e of estudios ?? []) estudiosMap.set(e.id, e as EstudioInfo);

  return turnos.map((t) => ({
    turno: t as TurnoRaw,
    cliente: clientesMap.get(t.cliente_dni ?? "") ?? null,
    estudio: estudiosMap.get(t.estudio_id) ?? null,
  }));
}

// ── Core: enviar push + email a la dueña ────────────────
async function notificar(
  item: {
    turno: TurnoRaw;
    cliente: ClienteInfo | null;
    estudio: EstudioInfo | null;
  },
  tipo: TipoNotif,
  key: ResumenKey,
  resumen: Record<string, { enviados: number; fallidos: number }>,
) {
  const { turno, cliente, estudio } = item;
  const nombreCliente = cliente?.nombre ?? "una clienta";
  const nombreEstudio = estudio?.nombre ?? "tu estudio";
  const fecha = formatearFecha(turno.inicio);

  const titulos: Record<TipoNotif, string> = {
    "5d": `Turno en 5 días: ${nombreCliente}`,
    "1d": `Turno mañana: ${nombreCliente}`,
    vencido: `Turno no asistido: ${nombreCliente}`,
  };
  const cuerpos: Record<TipoNotif, string> = {
    "5d": `${nombreCliente} tiene turno el ${fecha}.`,
    "1d": `⚠️ ${nombreCliente} tiene turno MAÑANA a las ${fecha}.`,
    vencido: `${nombreCliente} no asistió al turno del ${fecha}.`,
  };

  const flag =
    tipo === "5d"
      ? "notificado_5d"
      : tipo === "1d"
        ? "notificado_1d"
        : "notificado_vencido";

  try {
    // 1. Push a la dueña
    await enviarNotificacionAEstudio(turno.estudio_id, {
      titulo: titulos[tipo],
      cuerpo: cuerpos[tipo],
      url: "/admin/reservas",
      tag: `notif-${tipo}-${turno.id}`,
    });

    // 2. Email a la dueña (si tiene email registrado)
    if (estudio?.email) {
      await enviarEmail({
        to: estudio.email,
        subject: `[TurnosPro] ${titulos[tipo]} - ${nombreEstudio}`,
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;">
            <h2 style="color:#EC4899;">${titulos[tipo]}</h2>
            <p><strong>Estudio:</strong> ${nombreEstudio}</p>
            <p><strong>Clienta:</strong> ${nombreCliente}${cliente?.telefono ? ` (${cliente.telefono})` : ""}</p>
            <p><strong>Fecha:</strong> ${fecha}</p>
            <hr/>
            <p style="color:#666;font-size:13px;">Este es un recordatorio automático de TurnosPro.</p>
          </div>
        `,
      });
    }

    // 3. Marcar como notificado
    await adminDb
      .from("turnos")
      .update({ [flag]: true })
      .eq("id", turno.id);
    resumen[key].enviados++;
  } catch (err) {
    console.error(`[notificaciones] error en ${turno.id}:`, err);
    resumen[key].fallidos++;
  }
}

// ── Endpoint ────────────────────────────────────────────
export async function GET(req: NextRequest) {
  if (!autorizado(req)) {
    return NextResponse.json(
      { ok: false, mensaje: "No autorizado" },
      { status: 401 },
    );
  }

  const resumen = {
    cinco_dias: { enviados: 0, fallidos: 0 },
    un_dia: { enviados: 0, fallidos: 0 },
    vencido: { enviados: 0, fallidos: 0 },
  };

  const ahora = new Date();
  const hoy = aMedianocheUTC(ahora);

  // 1. En 5 días
  const desde5 = new Date(hoy.getTime() + 5 * 86_400_000);
  const hasta5 = new Date(hoy.getTime() + 6 * 86_400_000);
  for (const item of await obtenerTurnos(
    desde5,
    hasta5,
    "5d",
    "notificado_5d",
  )) {
    await notificar(item, "5d", "cinco_dias", resumen);
  }

  // 2. Mañana
  const desde1 = new Date(hoy.getTime() + 86_400_000);
  const hasta1 = new Date(hoy.getTime() + 2 * 86_400_000);
  for (const item of await obtenerTurnos(
    desde1,
    hasta1,
    "1d",
    "notificado_1d",
  )) {
    await notificar(item, "1d", "un_dia", resumen);
  }

  // 3. Vencidos (hoy hacia atrás)
  for (const item of await obtenerTurnos(
    hoy,
    ahora,
    "vencido",
    "notificado_vencido",
  )) {
    await notificar(item, "vencido", "vencido", resumen);
  }

  return NextResponse.json({ ok: true, resumen });
}
