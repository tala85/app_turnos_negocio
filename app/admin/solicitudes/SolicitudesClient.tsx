"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AdminHeader from "@/components/admin/AdminHeader";
import { useTema } from "@/lib/admin/tema";

type Opcion = { fecha: string; franja: string };

type Solicitud = {
  id: string;
  cliente_nombre: string;
  cliente_apellido: string;
  cliente_telefono: string;
  cliente_dni: string | null;
  opciones: Opcion[];
  estado: string;
  creado_en: string;
};

const FRANJAS: Record<string, string> = {
  manana: "🌅 Mañana (8-12)",
  tarde: "☀️ Tarde (12-17)",
  noche: "🌆 Tarde-noche (17-21)",
};

export default function SolicitudesClient({
  solicitudes,
}: {
  solicitudes: Solicitud[];
}) {
  const tema = useTema();
  const router = useRouter();
  const [filtro, setFiltro] = useState<"pendiente" | "todas">("pendiente");

  const mostrar =
    filtro === "pendiente"
      ? solicitudes.filter((s) => s.estado === "pendiente")
      : solicitudes;

  const cambiarEstado = async (id: string, estado: string) => {
    await fetch(`/api/solicitudes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado }),
    });
    router.refresh();
  };

  return (
    <div className={`min-h-screen ${tema.bg} ${tema.texto}`}>
      <div className="mx-auto max-w-7xl px-3 pb-28 pt-4 sm:px-6 sm:pb-10 sm:pt-8">
        <AdminHeader
          tema={tema}
          icono="📋"
          titulo="Solicitudes de turno"
          subtitulo="Clientas que pidieron otro día"
          links={[
            {
              href: "/admin/reservas",
              label: "Reservas",
              icono: "📋",
              color: "blue",
            },
            {
              href: "/admin/horarios",
              label: "Horarios",
              icono: "🕒",
              color: "blue",
            },
          ]}
        />

        {/* Filtro */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setFiltro("pendiente")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              filtro === "pendiente"
                ? "bg-indigo-600 text-white"
                : `${tema.tarjeta} ${tema.texto2} border ${tema.borde}`
            }`}
          >
            ⏳ Pendientes (
            {solicitudes.filter((s) => s.estado === "pendiente").length})
          </button>
          <button
            onClick={() => setFiltro("todas")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              filtro === "todas"
                ? "bg-indigo-600 text-white"
                : `${tema.tarjeta} ${tema.texto2} border ${tema.borde}`
            }`}
          >
            📂 Todas ({solicitudes.length})
          </button>
        </div>

        {/* Lista */}
        {mostrar.length === 0 ? (
          <div
            className={`${tema.tarjeta} rounded-2xl p-8 text-center border ${tema.borde}`}
          >
            <p className={`${tema.texto2} text-lg`}>
              {filtro === "pendiente"
                ? "No hay solicitudes pendientes 🎉"
                : "No hay solicitudes todavía"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {mostrar.map((s) => (
              <div
                key={s.id}
                className={`${tema.tarjeta} rounded-xl border ${tema.borde} p-5 shadow-sm`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className={`font-semibold ${tema.texto}`}>
                      {s.cliente_nombre} {s.cliente_apellido}
                    </p>
                    <p className={`text-sm ${tema.texto2}`}>
                      📱 {s.cliente_telefono}
                      {s.cliente_dni && ` | DNI: ${s.cliente_dni}`}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      s.estado === "pendiente"
                        ? "bg-amber-500/15 text-amber-600"
                        : s.estado === "atendida"
                          ? "bg-emerald-500/15 text-emerald-600"
                          : "bg-gray-500/15 text-gray-500"
                    }`}
                  >
                    {s.estado === "pendiente"
                      ? "⏳ Pendiente"
                      : s.estado === "atendida"
                        ? "✅ Atendida"
                        : "❌ Descartada"}
                  </span>
                </div>

                {/* Opciones de día/horario */}
                <div className="space-y-1 mb-4">
                  {s.opciones.map((op, i) => (
                    <div
                      key={i}
                      className={`flex items-center gap-2 text-sm ${tema.texto2} ${tema.suave} rounded-lg px-3 py-2`}
                    >
                      <span className="font-medium">Opción {i + 1}:</span>
                      <span>📅 {op.fecha}</span>
                      <span>{FRANJAS[op.franja] || op.franja}</span>
                    </div>
                  ))}
                </div>

                {/* Acciones */}
                {s.estado === "pendiente" && (
                  <div className="flex gap-2">
                    <a
                      href={`https://wa.me/54${s.cliente_telefono}?text=Hola%20${s.cliente_nombre}!%20Vi%20tu%20solicitud%20de%20turno.%20`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-green-500/15 text-green-600 px-4 py-2 rounded-lg text-sm font-medium text-center hover:bg-green-500/25"
                    >
                      📱 WhatsApp
                    </a>
                    <button
                      onClick={() => cambiarEstado(s.id, "atendida")}
                      className="flex-1 bg-emerald-500/15 text-emerald-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-500/25"
                    >
                      ✅ Atendida
                    </button>
                    <button
                      onClick={() => cambiarEstado(s.id, "descartada")}
                      className="bg-red-500/15 text-red-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-500/25"
                    >
                      ❌
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
