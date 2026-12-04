import { NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      estudioId,
      cliente,
      servicioIds,
      comboIds,
      opciones,
    } = body;

    // Validaciones
    if (!estudioId || !cliente?.nombre || !cliente?.apellido || !cliente?.telefono) {
      return NextResponse.json(
        { ok: false, mensaje: "Faltan datos del cliente." },
        { status: 400 }
      );
    }
    if (!opciones || opciones.length < 1 || opciones.length > 3) {
      return NextResponse.json(
        { ok: false, mensaje: "Elegí entre 1 y 3 opciones de día/horario." },
        { status: 400 }
      );
    }

    const { data, error } = await adminDb
      .from("solicitudes_turno")
      .insert({
        estudio_id: estudioId,
        cliente_nombre: cliente.nombre,
        cliente_apellido: cliente.apellido,
        cliente_telefono: cliente.telefono,
        cliente_dni: cliente.dni || null,
        servicio_ids: servicioIds || [],
        combo_ids: comboIds || [],
        opciones,
        estado: "pendiente",
      })
      .select("id")
      .single();

    if (error) {
      console.error("[solicitudes] Error:", error);
      return NextResponse.json(
        { ok: false, mensaje: "Error al guardar la solicitud." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, solicitudId: data.id });
  } catch (e) {
    console.error("[solicitudes]", e);
    return NextResponse.json(
      { ok: false, mensaje: "Error interno." },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const estudioId = searchParams.get("estudioId");

  if (!estudioId) {
    return NextResponse.json(
      { ok: false, mensaje: "Falta estudioId" },
      { status: 400 }
    );
  }

  const { data, error } = await adminDb
    .from("solicitudes_turno")
    .select("*")
    .eq("estudio_id", estudioId)
    .order("creado_en", { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, mensaje: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, solicitudes: data || [] });
}
