"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

export default function PagarClient({ slug }: { slug: string }) {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const params = useSearchParams();
  const pago = params.get("pago");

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
      setError("Error de red");
    }
    setCargando(false);
  };

  return (
    <div className="mt-6">
      {pago === "ok" && (
        <p className="mb-4 rounded-lg bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-600 ring-1 ring-emerald-500/25">
          ✅ ¡Pago aprobado! Tu acceso ya se extendió 30 días. Volvé a ingresar
          al panel.
        </p>
      )}
      {pago === "fallo" && (
        <p className="mb-4 rounded-lg bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-600 ring-1 ring-rose-500/25">
          ⚠️ El pago no se completó. Probá de nuevo.
        </p>
      )}
      {pago === "pendiente" && (
        <p className="mb-4 rounded-lg bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-600 ring-1 ring-amber-500/25">
          ⏳ Pago pendiente de acreditación. Cuando MP lo confirme, tu acceso se
          extiende solo.
        </p>
      )}
      <button
        onClick={pagar}
        disabled={cargando}
        className="w-full rounded-full bg-gradient-to-r from-[#EC4899] to-[#A855F7] py-4 font-bold text-white shadow-lg shadow-[#EC4899]/30 transition hover:brightness-110 disabled:opacity-50"
      >
        {cargando ? "Abriendo MercadoPago…" : "💳 Pagar y activar 30 días"}
      </button>
      {error && (
        <p className="mt-3 text-center text-sm text-rose-600">{error}</p>
      )}
    </div>
  );
}
