import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { adminDb } from "@/lib/supabase/admin";
import { obtenerEstudioDeSesion } from "@/lib/auth";

const MAX = 6;

async function leer(estudioId: string): Promise<string[]> {
  const { data } = await adminDb
    .from("estudios")
    .select("galeria")
    .eq("id", estudioId)
    .single();
  return Array.isArray(data?.galeria) ? (data.galeria as string[]) : [];
}

export async function GET() {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId)
    return NextResponse.json(
      { ok: false, mensaje: "No autorizado" },
      { status: 401 },
    );
  return NextResponse.json({ ok: true, urls: await leer(estudioId) });
}

export async function POST(req: NextRequest) {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId)
    return NextResponse.json(
      { ok: false, mensaje: "No autorizado" },
      { status: 401 },
    );

  const fd = await req.formData();
  const file = fd.get("file");
  if (!(file instanceof File))
    return NextResponse.json(
      { ok: false, mensaje: "Falta el archivo" },
      { status: 400 },
    );
  if (!file.type.startsWith("image/"))
    return NextResponse.json(
      { ok: false, mensaje: "Solo imágenes" },
      { status: 400 },
    );
  if (file.size > 5 * 1024 * 1024)
    return NextResponse.json(
      { ok: false, mensaje: "Máximo 5 MB por foto" },
      { status: 400 },
    );

  const actuales = await leer(estudioId);
  if (actuales.length >= MAX)
    return NextResponse.json(
      { ok: false, mensaje: `Máximo ${MAX} fotos` },
      { status: 400 },
    );

  const ext = (file.name.split(".").pop() || "jpg")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const path = `${estudioId}/${randomUUID()}.${ext}`;
  const { error: upErr } = await adminDb.storage
    .from("vitrina")
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
    });
  if (upErr)
    return NextResponse.json(
      { ok: false, mensaje: upErr.message },
      { status: 500 },
    );

  const { data: pub } = adminDb.storage.from("vitrina").getPublicUrl(path);
  const urls = [...actuales, pub.publicUrl];
  const { error } = await adminDb
    .from("estudios")
    .update({ galeria: urls })
    .eq("id", estudioId);
  if (error)
    return NextResponse.json(
      { ok: false, mensaje: error.message },
      { status: 500 },
    );
  return NextResponse.json({ ok: true, urls });
}

export async function PATCH(req: NextRequest) {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId)
    return NextResponse.json(
      { ok: false, mensaje: "No autorizado" },
      { status: 401 },
    );
  const { urls } = await req.json();
  const actuales = await leer(estudioId);
  if (
    !Array.isArray(urls) ||
    urls.length > MAX ||
    urls.some(
      (u: unknown) => typeof u !== "string" || !actuales.includes(u as string),
    )
  ) {
    return NextResponse.json(
      { ok: false, mensaje: "Lista inválida" },
      { status: 400 },
    );
  }
  const { error } = await adminDb
    .from("estudios")
    .update({ galeria: urls })
    .eq("id", estudioId);
  if (error)
    return NextResponse.json(
      { ok: false, mensaje: error.message },
      { status: 500 },
    );
  return NextResponse.json({ ok: true, urls });
}

export async function DELETE(req: NextRequest) {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId)
    return NextResponse.json(
      { ok: false, mensaje: "No autorizado" },
      { status: 401 },
    );
  const { url } = await req.json();
  const actuales = await leer(estudioId);
  if (typeof url !== "string" || !actuales.includes(url))
    return NextResponse.json(
      { ok: false, mensaje: "Foto inválida" },
      { status: 400 },
    );

  const path = decodeURIComponent(url.split("/vitrina/")[1] ?? "");
  if (path) await adminDb.storage.from("vitrina").remove([path]);
  const urls = actuales.filter((u) => u !== url);
  const { error } = await adminDb
    .from("estudios")
    .update({ galeria: urls })
    .eq("id", estudioId);
  if (error)
    return NextResponse.json(
      { ok: false, mensaje: error.message },
      { status: 500 },
    );
  return NextResponse.json({ ok: true, urls });
}
