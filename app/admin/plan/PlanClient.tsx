"use client";

import { useState } from "react";
import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";
import { useTema } from "@/lib/admin/tema";

type Props = {
  slug: string;
  nombre: string;
  estado: "activa" | "prueba" | "vencida" | "sin_plan";
  hasta: string | null;
  precio: number;
  aviso: string | null;
};

export default function PlanClient({
  slug,
  nombre,
  estado,
  hasta,
  precio,
  aviso,
}: Props) {
  const tema = useTema();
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
      setError("Error de red");
    }
    setCargando(false);
  };

  const fecha = hasta ? new Date(hasta).toLocaleDateString("es-AR") : null;

  return (
    <div className={`adm-font min-h-screen ${tema.bg} ${tema.texto}`}>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <AdminHeader
          tema={tema}
          icono="💎"
          titulo="Tu plan"
          subtitulo="Suscripción mensual de tu estudio en TurnosPro"
          links={[
            {
              href: "/admin/reservas",
              label: "Reservas",
              icono: "📋",
              color: "blue",
            },
            {
              href: "/admin/mercado-pago",
              label: "Cobros",
              icono: "💳",
              color: "blue",
            },
          ]}
        />

        <div
          className={`${tema.tarjeta} mt-6 rounded-2xl border ${tema.borde} p-6`}
        >
          {aviso === "ok" && (
            <p className="mb-4 rounded-lg bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400 ring-1 ring-emerald-500/25">
              ✅ ¡Pago aprobado! Tu acceso se extendió 30 días.
            </p>
          )}
          {aviso === "fallo" && (
            <p className="mb-4 rounded-lg bg-rose-500/10 px-4 py-3 text-sm text-rose-400 ring-1 ring-rose-500/25">
              ⚠️ El pago no se completó. Probá de nuevo.
            </p>
          )}
          {aviso === "pendiente" && (
            <p className="mb-4 rounded-lg bg-amber-500/10 px-4 py-3 text-sm text-amber-400 ring-1 ring-amber-500/25">
              ⏳ Pago pendiente. Cuando MP lo confirme, tu acceso se extiende
              solo.
            </p>
          )}

          {estado === "activa" && (
            <p className="mb-4 rounded-lg bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-400 ring-1 ring-emerald-500/25">
              ✅ Suscripción activa hasta el {fecha}. Renovar suma 30 días más
              desde esa fecha.
            </p>
          )}
          {estado === "prueba" && (
            <p className="mb-4 rounded-lg bg-[#EC4899]/10 px-4 py-3 text-sm font-semibold text-[#F9A8D4] ring-1 ring-[#EC4899]/25">
              🎁 Prueba gratis hasta el {fecha}. Suscribite ahora y no pierdas
              tu agenda.
            </p>
          )}
          {estado === "vencida" && (
            <p className="mb-4 rounded-lg bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-400 ring-1 ring-rose-500/25">
              🔒 Tu acceso venció. Pagá para reactivar el panel al instante.
            </p>
          )}
          {estado === "sin_plan" && (
            <p className="mb-4 rounded-lg bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-400 ring-1 ring-amber-500/25">
              🧾 Tu estudio es de la primera generación y todavía no tiene
              suscripción cargada. Activá tu plan para empezar a correr los 30
              días.
            </p>
          )}

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p
                className={`text-xs font-semibold uppercase tracking-wider ${tema.texto2}`}
              >
                Plan Esencial · {nombre}
              </p>
              <p className="mt-1 text-4xl font-extrabold">
                ${precio.toLocaleString("es-AR")}
                <span className={`ml-1 text-base font-medium ${tema.texto2}`}>
                  / 30 días
                </span>
              </p>
            </div>
            <button
              onClick={pagar}
              disabled={cargando}
              className={`${tema.btnPrimario} !h-12 !px-8 !text-base`}
            >
              {cargando
                ? "Abriendo MercadoPago…"
                : estado === "activa"
                  ? "💳 Renovar 30 días"
                  : "💳 Pagar y activar 30 días"}
            </button>
          </div>

          <ul
            className={`mt-6 grid gap-2 text-sm sm:grid-cols-2 ${tema.texto2}`}
          >
            {[
              "Reservas ilimitadas y agenda 24/7",
              "Seña con MercadoPago en tu cuenta",
              "Vitrina con tu logo y tus fotos",
              "Recordatorios y push automáticos",
              "Campañas y combos",
              "Soporte por WhatsApp",
            ].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="text-emerald-400">✓</span> {t}
              </li>
            ))}
          </ul>

          {error && <p className="mt-4 text-sm text-rose-400">{error}</p>}

          <p className={`mt-6 text-xs ${tema.texto2}`}>
            Este pago es tu mensualidad por usar TurnosPro: va a la cuenta de la
            plataforma, no a tu cuenta de MP. Las señas de tus clientas siguen
            entrando directo a tu cuenta.{" "}
            <Link
              href={`/plan/${slug}`}
              className="font-semibold text-[#EC4899] hover:underline"
            >
              Ver página pública de tu plan →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
