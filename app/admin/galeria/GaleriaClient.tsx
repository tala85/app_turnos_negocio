"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import AdminHeader from "@/components/admin/AdminHeader";
import { useTema } from "@/lib/admin/tema";

export default function GaleriaClient({ inicial }: { inicial: string[] }) {
  const tema = useTema();
  const [urls, setUrls] = useState<string[]>(inicial);
  const [subiendo, setSubiendo] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const subir = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setSubiendo(true);
    setMsg(null);
    let actuales = urls;
    for (const file of Array.from(files).slice(0, 6 - actuales.length)) {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/galeria", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (data.ok) actuales = data.urls;
      else setMsg(data.mensaje || "Error al subir");
    }
    setUrls(actuales);
    setSubiendo(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const borrar = async (url: string) => {
    if (!confirm("¿Eliminar esta foto de tu vitrina?")) return;
    const res = await fetch("/api/admin/galeria", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    const data = await res.json();
    if (data.ok) setUrls(data.urls);
    else setMsg(data.mensaje || "Error al eliminar");
  };

  const mover = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= urls.length) return;
    const nuevo = [...urls];
    [nuevo[i], nuevo[j]] = [nuevo[j], nuevo[i]];
    setUrls(nuevo);
    const res = await fetch("/api/admin/galeria", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ urls: nuevo }),
    });
    const data = await res.json();
    if (!data.ok) {
      setUrls(urls);
      setMsg(data.mensaje || "Error al reordenar");
    }
  };

  return (
    <div className={`adm-font min-h-screen ${tema.bg} ${tema.texto}`}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <AdminHeader
          tema={tema}
          icono="🖼️"
          titulo="Galería de tu vitrina"
          subtitulo="Fotos reales de tu estudio: local, camilla, trabajos"
          links={[
            {
              href: "/admin/reservas",
              label: "Reservas",
              icono: "📋",
              color: "blue",
            },
            {
              href: "/admin/configuracion",
              label: "Personalización",
              icono: "🎨",
              color: "fuchsia",
            },
          ]}
        />

        <p className={`mb-6 mt-6 text-sm ${tema.texto2}`}>
          Hasta <strong>6 fotos</strong> · JPG, PNG o WebP · máx 5 MB cada una.
          El orden de acá es el orden en tu vitrina. Si no subís ninguna, usamos
          ilustraciones de respaldo.
        </p>

        {msg && (
          <p className="mb-4 rounded-lg bg-rose-500/10 px-4 py-3 text-sm text-rose-400 ring-1 ring-rose-500/25">
            {msg}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {urls.map((u, i) => (
            <div
              key={u}
              className={`${tema.tarjeta} overflow-hidden rounded-xl border ${tema.borde}`}
            >
              <div className="relative h-44">
                <Image
                  src={u}
                  alt={`Foto ${i + 1} de la vitrina`}
                  fill
                  className="object-cover"
                  unoptimized
                />
                <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-bold text-white">
                  {i + 1}
                </span>
              </div>
              <div className="flex items-center justify-between p-3">
                <div className="flex gap-2">
                  <button
                    onClick={() => mover(i, -1)}
                    disabled={i === 0}
                    className={`${tema.btnNeutro} !h-8 !px-3 disabled:opacity-40`}
                    title="Subir en el orden"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => mover(i, 1)}
                    disabled={i === urls.length - 1}
                    className={`${tema.btnNeutro} !h-8 !px-3 disabled:opacity-40`}
                    title="Bajar en el orden"
                  >
                    ↓
                  </button>
                </div>
                <button
                  onClick={() => borrar(u)}
                  className="h-8 rounded-lg bg-rose-500/10 px-3 text-sm text-rose-400 ring-1 ring-rose-500/25 transition hover:bg-rose-500/20"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}

          {urls.length < 6 && (
            <button
              onClick={() => inputRef.current?.click()}
              disabled={subiendo}
              className={`${tema.tarjeta} flex h-56 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed ${tema.borde} ${tema.texto2} transition hover:border-[#EC4899] hover:text-[#EC4899] disabled:opacity-50`}
            >
              <span className="text-3xl">{subiendo ? "⏳" : "📷"}</span>
              <span className="text-sm font-semibold">
                {subiendo ? "Subiendo…" : "Agregar fotos"}
              </span>
              <span className="text-xs">o arrastrá desde tu carpeta</span>
            </button>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          className="hidden"
          onChange={(e) => subir(e.target.files)}
        />
      </div>
    </div>
  );
}
