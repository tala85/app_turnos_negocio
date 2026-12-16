"use client";

import { useState } from "react";

type Metodo = "mp" | "transferencia" | "efectivo" | "sin_sena";

type Props = {
  inicial: {
    metodo_cobro: Metodo;
    alias_transferencia: string | null;
    cbu_cvu: string | null;
    titular_transferencia: string | null;
  };
};

const OPCIONES: {
  id: Metodo;
  icono: string;
  titulo: string;
  desc: string;
  badge: string;
  badgeClass: string;
}[] = [
  {
    id: "mp",
    icono: "💳",
    titulo: "MercadoPago",
    desc: "La clienta paga la seña online y el turno queda confirmado solo.",
    badge: "~11,6% comisión",
    badgeClass: "bg-amber-400/15 text-amber-300 border-amber-400/30",
  },
  {
    id: "transferencia",
    icono: "🏦",
    titulo: "Transferencia",
    desc: "Muestra tu alias/CBU y la clienta transfiere. Vos confirmás al ver el dinero.",
    badge: "0% comisión",
    badgeClass: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
  },
  {
    id: "efectivo",
    icono: "💵",
    titulo: "Efectivo en el local",
    desc: "Reserva sin pagar online y abona al llegar. Vos confirmás al cobrar.",
    badge: "0% comisión · riesgo no-show",
    badgeClass: "bg-sky-400/15 text-sky-300 border-sky-400/30",
  },
  {
    id: "sin_sena",
    icono: "🤝",
    titulo: "Sin seña",
    desc: "El turno queda fijo al instante. Vos podés desaprobar y liberarlo.",
    badge: "0% comisión · riesgo no-show",
    badgeClass: "bg-fuchsia-400/15 text-fuchsia-300 border-fuchsia-400/30",
  },
];

export default function MetodoCobroClient({ inicial }: Props) {
  const [metodo, setMetodo] = useState<Metodo>(inicial.metodo_cobro ?? "mp");
  const [alias, setAlias] = useState(inicial.alias_transferencia ?? "");
  const [cbu, setCbu] = useState(inicial.cbu_cvu ?? "");
  const [titular, setTitular] = useState(inicial.titular_transferencia ?? "");
  const [guardando, setGuardando] = useState(false);
  const [msg, setMsg] = useState<{
    tipo: "ok" | "error";
    texto: string;
  } | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);

  const transferenciaIncompleta =
    metodo === "transferencia" && !alias.trim() && !cbu.trim();

  async function guardar() {
    setGuardando(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/metodo-cobro", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metodo_cobro: metodo,
          alias_transferencia: alias,
          cbu_cvu: cbu,
          titular_transferencia: titular,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok)
        throw new Error(data.mensaje || "Error al guardar");
      setMsg({ tipo: "ok", texto: "Método de cobro guardado." });
    } catch (e) {
      setMsg({
        tipo: "error",
        texto: e instanceof Error ? e.message : "Error al guardar",
      });
    } finally {
      setGuardando(false);
    }
  }

  async function copiar(valor: string, clave: string) {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiado(clave);
      setTimeout(() => setCopiado(null), 1500);
    } catch {
      /* clipboard no disponible */
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
      <header className="mb-5">
        <h2 className="text-lg font-semibold text-zinc-100">
          🧭 Método de cobro de la seña
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Elegí cómo querés que tus clientas abonen la seña. Se aplica a tu
          vitrina al guardar.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        {OPCIONES.map((op) => {
          const activo = metodo === op.id;
          return (
            <button
              key={op.id}
              type="button"
              onClick={() => setMetodo(op.id)}
              className={`rounded-xl border p-4 text-left transition-all ${
                activo
                  ? "border-fuchsia-500/70 bg-fuchsia-500/10 ring-2 ring-fuchsia-500/40"
                  : "border-zinc-800 bg-zinc-900 hover:border-zinc-600"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-2xl">{op.icono}</span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${op.badgeClass}`}
                >
                  {op.badge}
                </span>
              </div>
              <p className="mt-2 font-semibold text-zinc-100">{op.titulo}</p>
              <p className="mt-1 text-sm text-zinc-400">{op.desc}</p>
              <p
                className={`mt-2 text-xs font-semibold ${
                  activo ? "text-fuchsia-300" : "text-zinc-500"
                }`}
              >
                {activo ? "● Seleccionado" : "○ Elegir"}
              </p>
            </button>
          );
        })}
      </div>

      {metodo === "transferencia" && (
        <div className="mt-5 grid gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block text-zinc-300">Alias</span>
            <input
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              placeholder="mi.estudio.mp"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none focus:border-fuchsia-500"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-zinc-300">CBU / CVU</span>
            <input
              value={cbu}
              onChange={(e) => setCbu(e.target.value)}
              placeholder="0000003100000000000000"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none focus:border-fuchsia-500"
            />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block text-zinc-300">
              Titular de la cuenta
            </span>
            <input
              value={titular}
              onChange={(e) => setTitular(e.target.value)}
              placeholder="Nombre y apellido / razón social"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none focus:border-fuchsia-500"
            />
          </label>
          {transferenciaIncompleta && (
            <p className="text-sm text-red-400 sm:col-span-2">
              Cargá al menos un alias o un CBU/CVU para poder guardar.
            </p>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={guardar}
          disabled={guardando || transferenciaIncompleta}
          className="rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-600 px-6 py-2.5 font-semibold text-white shadow-lg shadow-fuchsia-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {guardando ? "Guardando…" : "Guardar método de cobro"}
        </button>
        {msg && (
          <span
            className={`text-sm font-medium ${
              msg.tipo === "ok" ? "text-emerald-400" : "text-red-400"
            }`}
          >
            {msg.tipo === "ok" ? "✅ " : "⚠️ "}
            {msg.texto}
          </span>
        )}
      </div>

      <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Vista previa · así lo verá tu clienta
        </p>
        {metodo === "mp" && (
          <div className="rounded-lg bg-zinc-900 p-4 text-sm text-zinc-300">
            <p className="font-semibold text-zinc-100">
              💳 Pagar seña con MercadoPago
            </p>
            <p className="mt-1">
              Pago online seguro. El turno queda confirmado automáticamente.
            </p>
            <p className="mt-2 text-xs text-amber-300">
              MP retiene ~11,6% (comisión + IIBB).
            </p>
          </div>
        )}
        {metodo === "transferencia" && (
          <div className="rounded-lg bg-zinc-900 p-4 text-sm text-zinc-300">
            <p className="font-semibold text-zinc-100">🏦 Transferí la seña</p>
            {titular && <p className="mt-1">Titular: {titular}</p>}
            {alias && (
              <p className="mt-1 flex items-center gap-2">
                Alias: <code className="text-fuchsia-300">{alias}</code>
                <button
                  type="button"
                  onClick={() => copiar(alias, "alias")}
                  className="rounded border border-zinc-700 px-2 py-0.5 text-xs hover:border-fuchsia-500"
                >
                  {copiado === "alias" ? "¡Copiado!" : "Copiar"}
                </button>
              </p>
            )}
            {cbu && (
              <p className="mt-1 flex items-center gap-2">
                CBU/CVU: <code className="text-fuchsia-300">{cbu}</code>
                <button
                  type="button"
                  onClick={() => copiar(cbu, "cbu")}
                  className="rounded border border-zinc-700 px-2 py-0.5 text-xs hover:border-fuchsia-500"
                >
                  {copiado === "cbu" ? "¡Copiado!" : "Copiar"}
                </button>
              </p>
            )}
            <p className="mt-2 text-xs text-zinc-500">
              Enviá el comprobante por WhatsApp. La dueña confirma al ver el
              dinero.
            </p>
          </div>
        )}
        {metodo === "efectivo" && (
          <div className="rounded-lg bg-zinc-900 p-4 text-sm text-zinc-300">
            <p className="font-semibold text-zinc-100">💵 Pagás en el local</p>
            <p className="mt-1">
              Reservá ahora y aboná en efectivo al llegar. La dueña confirma tu
              turno.
            </p>
          </div>
        )}
        {metodo === "sin_sena" && (
          <div className="rounded-lg bg-zinc-900 p-4 text-sm text-zinc-300">
            <p className="font-semibold text-zinc-100">🤝 Reservá sin seña</p>
            <p className="mt-1">
              Tu turno queda fijo al instante. La dueña puede confirmarlo o
              liberarlo.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
