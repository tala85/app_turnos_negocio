"use client";

import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useTema } from "@/lib/admin/tema";
import { useState } from "react";

export default function ActivarNotificaciones({
  estudioId,
}: {
  estudioId: string;
}) {
  const { estado, error, solicitarPermiso } = usePushNotifications(estudioId);
  const tema = useTema();
  const [pruebaError, setPruebaError] = useState<string | null>(null);

  // ✅ Placeholder neutro (idéntico en server y cliente) → cero hydration mismatch
  if (!tema.listo || estado === "inicializando") {
    return (
      <div className="rounded-xl p-4 text-sm opacity-60">
        ⏳ Verificando notificaciones...
      </div>
    );
  }

  if (estado === "no-soportado") {
    return (
      <div
        className={`${tema.tarjeta} rounded-xl border ${tema.borde} p-4 text-sm ${tema.texto2}`}
      >
        🔕 Notificaciones push no disponibles en este entorno. En producción
        (Vercel) sí funcionan.
      </div>
    );
  }

  if (estado === "suscrito") {
    const enviarPrueba = async () => {
      setPruebaError(null);
      try {
        const res = await fetch("/api/admin/push/prueba", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ estudioId }),
        });

        if (!res.ok) {
          const texto = await res.text();
          console.error(
            "[push] prueba falló:",
            res.status,
            texto.slice(0, 200),
          );
          setPruebaError(
            `Error ${res.status}: la API no respondió correctamente. ¿Existe app/api/admin/push/prueba/route.ts?`,
          );
          return;
        }

        const data = await res.json();
        if (!data.ok) {
          setPruebaError(data.mensaje || "Error al enviar la prueba");
        } else {
          setPruebaError(`✅ Enviada a ${data.enviado} dispositivo(s).`);
        }
      } catch (e: unknown) {
        setPruebaError(e instanceof Error ? e.message : "Error de red");
      }
    };

    return (
      <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 ring-1 ring-emerald-500/15 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <span className="text-sm font-medium text-emerald-500">
            ✅ Notificaciones activadas. Vas a recibir alertas cuando un cliente
            reserve.
          </span>
          {pruebaError && (
            <p
              className={`mt-1 text-xs ${
                pruebaError.startsWith("✅")
                  ? "text-emerald-500"
                  : "text-rose-500"
              }`}
            >
              {pruebaError}
            </p>
          )}
        </div>
        <button
          onClick={enviarPrueba}
          className="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
        >
          📤 Enviar prueba
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 ring-1 ring-amber-500/15">
      <div className="flex items-start gap-3">
        <div className="text-2xl">🔔</div>
        <div className="flex-1">
          <h3 className={`mb-1 font-semibold ${tema.texto}`}>
            Activá las notificaciones
          </h3>
          <p className={`mb-3 text-sm ${tema.texto2}`}>
            Recibí una alerta cuando un cliente reserve y pague la seña.
          </p>
          <button
            onClick={solicitarPermiso}
            disabled={estado === "solicitando"}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-400 disabled:opacity-50"
          >
            {estado === "solicitando"
              ? "Activando..."
              : "Activar notificaciones"}
          </button>
          {error && <p className="mt-2 text-xs text-rose-500">{error}</p>}
        </div>
      </div>
    </div>
  );
}
