"use client";

import { useState } from "react";

export default function SeguridadBreakGlassPage() {
  const [key, setKey] = useState("");
  const [conf, setConf] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const ejecutar = async () => {
    setCargando(true);
    setMsg(null);
    try {
      const res = await fetch("/api/super-admin/mp/revocar-todo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-revocacion-key": key,
        },
        body: JSON.stringify({ confirmacion: conf }),
      });
      const data = await res.json();
      setMsg(
        data.ok
          ? `✅ Revocadas ${data.revocados} conexiones. Cada dueña debe reconectar desde 💳 Cobros.`
          : `⚠️ ${data.mensaje}`,
      );
    } catch {
      setMsg("⚠️ Error de red");
    }
    setCargando(false);
  };

  const listo = key.length > 0 && conf === "REVOCAR";

  return (
    <div className="adm-font min-h-screen bg-[#0F1115] px-4 py-10 text-[#F5F6F7]">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-extrabold tracking-tight">
          🚨 Break-glass: revocar todas las conexiones MP
        </h1>
        <p className="mt-2 text-sm text-[#9AA3AD]">
          Usar solo en incidente de seguridad (fuga de llaves o tokens). Borra
          los tokens de MercadoPago de{" "}
          <strong className="text-[#F5F6F7]">todos</strong> los estudios: cada
          dueña deberá reconectar su cuenta. Queda registrado en la auditoría.
        </p>

        <div className="mt-6 rounded-2xl border border-[#262B33] bg-[#1A1D23] p-6">
          <label className="block text-sm font-semibold">
            Llave break-glass (REVOCACION_KEY)
          </label>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            autoComplete="off"
            className="mt-2 w-full rounded-lg border border-[#2A303A] bg-[#12151B] px-4 py-2.5 text-sm outline-none focus:border-[#EC4899]"
            placeholder="pegá la llave desde tu gestor de contraseñas"
          />

          <label className="mt-4 block text-sm font-semibold">
            Confirmación: escribí <span className="text-rose-400">REVOCAR</span>
          </label>
          <input
            value={conf}
            onChange={(e) => setConf(e.target.value)}
            className="mt-2 w-full rounded-lg border border-[#2A303A] bg-[#12151B] px-4 py-2.5 text-sm outline-none focus:border-rose-500"
            placeholder="REVOCAR"
          />

          <button
            onClick={ejecutar}
            disabled={!listo || cargando}
            className="mt-5 h-11 w-full rounded-lg bg-rose-600 font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {cargando ? "Revocando…" : "Revocar todas las conexiones"}
          </button>

          {msg && (
            <p
              className={`mt-4 rounded-lg px-4 py-3 text-sm ring-1 ${msg.startsWith("✅") ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/25" : "bg-rose-500/10 text-rose-400 ring-rose-500/25"}`}
            >
              {msg}
            </p>
          )}
        </div>

        <p className="mt-4 text-xs text-[#9AA3AD]">
          Procedimiento completo: <code>docs/PLAYBOOK-INCIDENTES.md</code> en el
          repo. Después de revocar, rotá la llave afectada y avisá a las dueñas
          para que reconecten.
        </p>
      </div>
    </div>
  );
}
