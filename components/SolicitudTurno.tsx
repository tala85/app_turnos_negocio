"use client";

import { useState } from "react";

type Franja = "manana" | "tarde" | "noche";
type Opcion = { fecha: string; franja: Franja };

type Props = {
  estudioId: string;
  servicioIds: string[];
  comboIds: string[];
  cliente: { nombre: string; apellido: string; telefono: string; dni: string };
  colores: { primario: string; secundario: string };
  onExito: () => void;
};

const FRANJAS: { valor: Franja; label: string; emoji: string }[] = [
  { valor: "manana", label: "Mañana (8-12)", emoji: "🌅" },
  { valor: "tarde", label: "Tarde (12-17)", emoji: "☀️" },
  { valor: "noche", label: "Tarde-noche (17-21)", emoji: "🌆" },
];

export default function SolicitudTurno({
  estudioId,
  servicioIds,
  comboIds,
  cliente,
  colores,
  onExito,
}: Props) {
  const [opciones, setOpciones] = useState<Opcion[]>([
    { fecha: "", franja: "manana" },
  ]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);

  const agregarOpcion = () => {
    if (opciones.length < 3) {
      setOpciones([...opciones, { fecha: "", franja: "manana" }]);
    }
  };

  const quitarOpcion = (idx: number) => {
    setOpciones(opciones.filter((_, i) => i !== idx));
  };

  const cambiarOpcion = (idx: number, campo: keyof Opcion, valor: string) => {
    setOpciones(
      opciones.map((o, i) => (i === idx ? { ...o, [campo]: valor } : o))
    );
  };

  const enviar = async () => {
    // Validar que todas las opciones tengan fecha
    if (opciones.some((o) => !o.fecha)) {
      setError("Completá la fecha de todas las opciones.");
      return;
    }
    if (!cliente.nombre || !cliente.apellido || !cliente.telefono) {
      setError("Completá tus datos (nombre, apellido, teléfono) en el paso 3.");
      return;
    }

    setEnviando(true);
    setError("");
    try {
      const res = await fetch("/api/solicitudes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estudioId,
          cliente,
          servicioIds,
          comboIds,
          opciones,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setExito(true);
        onExito();
      } else {
        setError(data.mensaje || "Error al enviar.");
      }
    } catch {
      setError("Error de conexión.");
    } finally {
      setEnviando(false);
    }
  };

  if (exito) {
    return (
      <div
        className="rounded-xl p-6 text-center border"
        style={{
          backgroundColor: `${colores.primario}10`,
          borderColor: `${colores.primario}30`,
        }}
      >
        <p className="text-3xl mb-2">✅</p>
        <p className="font-semibold text-gray-800 mb-1">
          ¡Solicitud enviada!
        </p>
        <p className="text-sm text-gray-600">
          El estudio va a revisar tus opciones y te contacta por WhatsApp para
          confirmar un día.
        </p>
      </div>
    );
  }

  return (
    <div
      className="rounded-xl p-5 border space-y-4"
      style={{
        backgroundColor: `${colores.secundario}08`,
        borderColor: `${colores.secundario}30`,
      }}
    >
      <div>
        <p className="font-semibold text-gray-800 mb-1">
          📋 ¿No te sirve este día? Pedí otro
        </p>
        <p className="text-sm text-gray-600">
          Dejanos 2-3 opciones de día y horario. Si varias clientas coinciden,
          el estudio abre ese día especial para vos.
        </p>
      </div>

      {opciones.map((op, idx) => (
        <div
          key={idx}
          className="flex flex-col sm:flex-row gap-2 items-start sm:items-center bg-white rounded-lg p-3 border border-gray-200"
        >
          <span className="text-xs font-semibold text-gray-500 w-16">
            Opción {idx + 1}
          </span>
          <input
            type="date"
            value={op.fecha}
            onChange={(e) => cambiarOpcion(idx, "fecha", e.target.value)}
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            min={new Date().toISOString().split("T")[0]}
          />
          <select
            value={op.franja}
            onChange={(e) => cambiarOpcion(idx, "franja", e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            {FRANJAS.map((f) => (
              <option key={f.valor} value={f.valor}>
                {f.emoji} {f.label}
              </option>
            ))}
          </select>
          {opciones.length > 1 && (
            <button
              type="button"
              onClick={() => quitarOpcion(idx)}
              className="text-red-500 text-xs hover:text-red-700"
            >
              ✕
            </button>
          )}
        </div>
      ))}

      {opciones.length < 3 && (
        <button
          type="button"
          onClick={agregarOpcion}
          className="text-sm font-medium hover:underline"
          style={{ color: colores.primario }}
        >
          + Agregar otra opción
        </button>
      )}

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={enviar}
        disabled={enviando}
        className="w-full py-3 rounded-full text-white font-semibold transition-all hover:opacity-90 disabled:opacity-50"
        style={{ backgroundColor: colores.primario }}
      >
        {enviando ? "Enviando..." : "📩 Enviar solicitud"}
      </button>
    </div>
  );
}