"use client";

import { useState } from "react";

type Props = {
  slug: string;
  estado: "activa" | "prueba" | "vencida" | "sin_plan";
  aviso: string | null;
};

export default function PagarClient({ slug, estado, aviso }: Props) {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pagar = async () => {
    setCargando(true);
    setError(null);
    try {
      const res = await fetch("/api/suscripcion/crear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const data = await res.json();
      if (data.ok && data.initPoint) window.location.href = data.initPoint;
      else setError(data.mensaje || "No se pudo iniciar el pago");
    } catch {
      setError("Error de red. Revisá tu conexión y probá de nuevo.");
    }
    setCargando(false);
  };

  const etiqueta =
    estado === "activa"
      ? "💳 Renovar 30 días más"
      : "💳 Pagar y activar 30 días";

  return (
    <div>
      {aviso === "fallo" && (
        <p className="mb-4 rounded-xl bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-700 ring-1 ring-rose-500/25">
          ⚠️ El pago no se completó. No se cobró nada: probá de nuevo cuando
          quieras.
        </p>
      )}
      {aviso === "pendiente" && (
        <p className="mb-4 rounded-xl bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-700 ring-1 ring-amber-500/25">
          ⏳ Pago pendiente de acreditación. Cuando MercadoPago lo confirme, tu
          acceso se extiende solo: no pagues dos veces.
        </p>
      )}

      <button
        onClick={pagar}
        disabled={cargando}
        className="vt-cta w-full rounded-full bg-gradient-to-r from-[#EC4899] via-[#A855F7] to-[#EC4899] py-4 text-base font-bold text-white shadow-lg shadow-[#EC4899]/30 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
      >
        {cargando ? "Abriendo MercadoPago…" : etiqueta}
      </button>

      {error && (
        <p className="mt-3 text-center text-sm font-semibold text-rose-600">
          {error}
        </p>
      )}

      <p className="mt-4 text-center text-xs text-[#8A7D84]">
        Al aprobarse el pago, tu acceso se extiende 30 días automáticamente y
        volvés a esta página con la confirmación.
      </p>
    </div>
  );
}
