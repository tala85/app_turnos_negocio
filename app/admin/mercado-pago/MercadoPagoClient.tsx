"use client";

import { useState, type ReactNode } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import { useTema } from "@/lib/admin/tema";
import Link from "next/link";

type Props = {
  conectado: boolean;
  mpUserId: string | null;
  expira: string | null;
  alerta: string | null;
  historial: { evento: string; creado_en: string }[];
  aviso: string | null;
  children?: ReactNode;
};

const ICONO_EVENTO: Record<string, string> = {
  conectada: "✅",
  desconectada: "🚪",
  token_refrescado: "🔄",
  refresh_fallido: "⚠️",
};

const TEXTO_EVENTO: Record<string, string> = {
  conectada: "Cuenta conectada",
  desconectada: "Cuenta desconectada",
  token_refrescado: "Permiso renovado automáticamente",
  refresh_fallido: "No se pudo renovar el permiso",
};

export default function MercadoPagoClient({
  conectado,
  mpUserId,
  expira,
  alerta,
  historial,
  aviso,
  children,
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

        {children}

        {/* 🚨 HARDENING 4: alerta de reconexión */}
        {alerta === "reconectar" && (
          <div className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5">
            <p className="font-semibold text-rose-400">
              ⚠️ No pudimos renovar el permiso con MercadoPago
            </p>
            <p className={`mt-1 text-sm ${tema.texto2}`}>
              Puede que hayas revocado el acceso desde tu cuenta de MP. Hasta
              que reconectes, las señas no se pueden cobrar online.
            </p>
            <Link
              href="/api/mp/conectar"
              className={`${tema.btnPrimario} mt-4 inline-flex items-center gap-2`}
            >
              🔁 Reconectar ahora
            </Link>
          </div>
        )}

        {/* Estado de la conexión */}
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

        {/* 📜 HARDENING 3: últimos movimientos de la conexión */}
        {historial.length > 0 && (
          <section
            className={`${tema.tarjeta} mt-6 rounded-2xl border ${tema.borde} p-6`}
          >
            <h2 className={`mb-4 font-semibold ${tema.texto}`}>
              📜 Últimos movimientos de tu conexión
            </h2>
            <ul className="space-y-2">
              {historial.map((h, i) => (
                <li
                  key={i}
                  className={`flex items-center justify-between rounded-xl ${tema.suave} px-4 py-3 text-sm`}
                >
                  <span className={tema.texto}>
                    {ICONO_EVENTO[h.evento] ?? "•"}{" "}
                    {TEXTO_EVENTO[h.evento] ?? h.evento}
                  </span>
                  <span className={`text-xs ${tema.texto2}`}>
                    {new Date(h.creado_en).toLocaleString("es-AR", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              ))}
            </ul>
            <p className={`mt-3 text-xs ${tema.texto2}`}>
              Registro de seguridad: quién conectó, cuándo se renovó el permiso
              y si algo falló. Si ves un movimiento que no reconocés, desconectá
              y avisale a soporte.
            </p>
          </section>
        )}

        {/* 🔐 HARDENING 1: cartel de seguridad para la dueña */}
        <section
          aria-labelledby="seguridad-mp"
          className={`${tema.tarjeta} mt-6 rounded-2xl border ${tema.borde} p-6`}
        >
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#38BDF8]/10 text-2xl ring-1 ring-[#38BDF8]/25">
              🔐
            </span>
            <div>
              <h2 id="seguridad-mp" className={`font-semibold ${tema.texto}`}>
                Protegé tu cuenta de MercadoPago
              </h2>
              <p className={`text-sm ${tema.texto2}`}>
                El paso que más evita robos, y se hace en MP, no en TurnosPro.
              </p>
            </div>
          </div>

          <ol className="space-y-3">
            {[
              {
                t: "Entrá a tu cuenta de MP escribiendo la dirección vos misma",
                d: "Nunca por links que te lleguen por mail, WhatsApp o SMS, aunque parezcan reales.",
              },
              {
                t: "Andá a Configuración → Seguridad y activá la verificación en dos pasos",
                d: "Te va a pedir un código de tu celular cada vez que entres desde un dispositivo nuevo.",
              },
              {
                t: "Listo: tu cuenta queda blindada",
                d: "Aunque alguien consiga tu contraseña, no puede entrar sin tu celular.",
              },
            ].map((p, i) => (
              <li
                key={p.t}
                className={`flex gap-3 rounded-xl ${tema.suave} p-4`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#38BDF8] to-[#8B5CF6] text-sm font-bold text-white">
                  {i + 1}
                </span>
                <span>
                  <span className={`block text-sm font-semibold ${tema.texto}`}>
                    {p.t}
                  </span>
                  <span className={`block text-sm ${tema.texto2}`}>{p.d}</span>
                </span>
              </li>
            ))}
          </ol>

          <div
            className={`mt-4 rounded-xl border border-[#38BDF8]/25 bg-[#38BDF8]/10 p-4 text-sm ${tema.texto2}`}
          >
            <p>
              <strong className={tema.texto}>Por qué importa:</strong> el ataque
              más común no es a TurnosPro, es un mensaje falso que te pide tu
              clave de MP. Con el 2FA activado, ese ataque queda bloqueado.
            </p>
            <p className="mt-2">
              <strong className={tema.texto}>Regla de oro:</strong> TurnosPro{" "}
              <strong>nunca</strong> te va a pedir tu clave de MercadoPago por
              chat, mail ni teléfono. Si alguien lo hace en nuestro nombre, es
              una estafa: ignorala y avisale a tus clientas también.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a
              href="https://www.mercadopago.com.ar/"
              target="_blank"
              rel="noopener noreferrer"
              className={`${tema.btnNeutro} inline-flex items-center gap-2`}
            >
              🔗 Abrir mi cuenta de MP
            </a>
            <p className={`text-xs ${tema.texto2}`}>
              Y acá mismo: no compartas tu password del panel. Si sospechás, usá
              &ldquo;¿Olvidaste tu clave?&rdquo; para entrar por magic link y
              cambiala.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
