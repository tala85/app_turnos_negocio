"use client";

import { useState } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import { useTema } from "@/lib/admin/tema";
import Link from "next/link";

type Props = {
  conectado: boolean;
  mpUserId: string | null;
  expira: string | null;
  aviso: string | null;
};

export default function MercadoPagoClient({
  conectado,
  mpUserId,
  expira,
  aviso,
}: Props) {
  const tema = useTema();
  const [cargando, setCargando] = useState(false);

  const desconectar = async () => {
    if (
      !confirm(
        "¿Desconectar tu cuenta de MercadoPago? Las señas dejarán de cobrarse online hasta que reconectes.",
      )
    )
      return;
    setCargando(true);
    await fetch("/api/mp/desconectar", { method: "POST" });
    setCargando(false);
    window.location.reload();
  };

  return (
    <div className={`adm-font min-h-screen ${tema.bg} ${tema.texto}`}>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <AdminHeader
          tema={tema}
          icono="💳"
          titulo="Cobros con MercadoPago"
          subtitulo="Conectá tu propia cuenta: las señas entran directo a tu dinero"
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

        <div
          className={`${tema.tarjeta} mt-6 rounded-2xl border ${tema.borde} p-6`}
        >
          {aviso === "ok" && (
            <p className="mb-4 rounded-lg bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400 ring-1 ring-emerald-500/25">
              ✅ Cuenta conectada. Las señas de tus clientas ahora entran a tu
              cuenta de MercadoPago.
            </p>
          )}
          {aviso === "config" && (
            <p className="mb-4 rounded-lg bg-amber-500/10 px-4 py-3 text-sm text-amber-400 ring-1 ring-amber-500/25">
              ⚠️ Falta configurar MP_CLIENT_ID / MP_CLIENT_SECRET en el
              servidor.
            </p>
          )}
          {(aviso === "oauth" || aviso === "token") && (
            <p className="mb-4 rounded-lg bg-rose-500/10 px-4 py-3 text-sm text-rose-400 ring-1 ring-rose-500/25">
              ⚠️ No se pudo completar la conexión con MercadoPago. Probá de
              nuevo.
            </p>
          )}

          {conectado ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-2xl ring-1 ring-emerald-500/25">
                  ✅
                </span>
                <div>
                  <p className={`font-semibold ${tema.texto}`}>
                    Cuenta conectada
                  </p>
                  <p className={`text-sm ${tema.texto2}`}>
                    ID de vendedor: {mpUserId}
                    {expira &&
                      ` · token vigente hasta ${new Date(expira).toLocaleDateString("es-AR")}`}
                  </p>
                </div>
              </div>
              <p className={`text-sm ${tema.texto2}`}>
                El token se renueva solo antes de vencer. Si querés cambiar de
                cuenta, desconectá y volvé a conectar.
              </p>
              <button
                onClick={desconectar}
                disabled={cargando}
                className="h-10 rounded-lg bg-rose-500/10 px-4 text-sm font-semibold text-rose-400 ring-1 ring-rose-500/25 transition hover:bg-rose-500/20 disabled:opacity-50"
              >
                Desconectar cuenta
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EC4899]/10 text-2xl ring-1 ring-[#EC4899]/25">
                  💳
                </span>
                <div>
                  <p className={`font-semibold ${tema.texto}`}>
                    Todavía no conectaste tu cuenta
                  </p>
                  <p className={`text-sm ${tema.texto2}`}>
                    Un clic, iniciás sesión en MercadoPago y autorizás. Sin
                    tokens ni configuración técnica.
                  </p>
                </div>
              </div>
              <ul className={`space-y-2 text-sm ${tema.texto2}`}>
                <li>
                  • El dinero de cada seña entra{" "}
                  <strong className={tema.texto}>directo a tu cuenta</strong> de
                  MercadoPago.
                </li>
                <li>
                  • TurnosPro nunca ve ni toca tu plata: solo crea el cobro en
                  tu nombre.
                </li>
                <li>
                  • Podés desconectarte cuando quieras desde esta misma
                  pantalla.
                </li>
              </ul>
              <Link
                href="/api/mp/conectar"
                className={`${tema.btnPrimario} inline-flex items-center gap-2`}
              >
                🔵 Conectar con MercadoPago
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
