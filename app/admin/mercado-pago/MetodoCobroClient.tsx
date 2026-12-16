"use client";

import { useState } from "react";
import { useTema } from "@/lib/admin/tema";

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
    badgeClass: "bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/25",
  },
  {
    id: "transferencia",
    icono: "🏦",
    titulo: "Transferencia",
    desc: "Muestra tu alias/CBU y la clienta transfiere. Vos confirmás al ver el dinero.",
    badge: "0% comisión · verificar comprobante ",
    badgeClass: "bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/25",
  },
  {
    id: "efectivo",
    icono: "💵",
    titulo: "Efectivo en el local",
    desc: "Reserva sin pagar online y abona al llegar. Vos confirmás al cobrar.",
    badge: "0% comisión · riesgo: puede no asistir",
    badgeClass: "bg-sky-500/10 text-sky-500 ring-1 ring-sky-500/25",
  },
  {
    id: "sin_sena",
    icono: "🤝",
    titulo: "Sin seña",
    desc: "El turno queda fijo al instante. Vos podés desaprobar y liberarlo.",
    badge: "0% comisión · riesgo: puede no asistir",
    badgeClass: "bg-fuchsia-500/10 text-fuchsia-500 ring-1 ring-fuchsia-500/25",
  },
];

export default function MetodoCobroClient({ inicial }: Props) {
  const tema = useTema();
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
    } catch {}
  }

  return (
    <section
      className={`adm-in rounded-xl border p-6 ${tema.tarjeta} ${tema.borde}`}
    >
      <header className="mb-5">
        <h2 className={`text-lg font-semibold ${tema.texto}`}>
          🧭 Método de cobro de la seña
        </h2>
        <p className={`mt-1 text-sm ${tema.texto2}`}>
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
              className={`rounded-xl border p-4 text-left transition-all duration-200 ${
                activo
                  ? "border-[#EC4899] bg-[#EC4899]/10 ring-2 ring-[#EC4899]/30"
                  : `${tema.borde} ${tema.suave} hover:border-[#EC4899]/50`
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-2xl">{op.icono}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${op.badgeClass}`}
                >
                  {op.badge}
                </span>
              </div>
              <p className={`mt-2 font-semibold ${tema.texto}`}>{op.titulo}</p>
              <p className={`mt-1 text-sm ${tema.texto2}`}>{op.desc}</p>
              <p
                className={`mt-2 text-xs font-semibold ${activo ? "text-[#EC4899]" : tema.texto2}`}
              >
                {activo ? "● Seleccionado" : "○ Elegir"}
              </p>
            </button>
          );
        })}
      </div>

      <p className={`mt-3 text-xs ${tema.texto2}`}>
        💡 Sin pago por adelantado, alguna clienta puede no presentarse. Tu
        confirmación manual es el filtro que lo evita.
      </p>

      {metodo === "transferencia" && (
        <div
          className={`mt-5 grid gap-3 rounded-xl border p-4 sm:grid-cols-2 ${tema.borde} ${tema.suave}`}
        >
          <label className="block text-sm">
            <span className={`mb-1 block ${tema.texto2}`}>Alias</span>
            <input
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              placeholder="mi.estudio.mp"
              className={`w-full border px-3 py-2 ${tema.input}`}
            />
          </label>
          <label className="block text-sm">
            <span className={`mb-1 block ${tema.texto2}`}>CBU / CVU</span>
            <input
              value={cbu}
              onChange={(e) => setCbu(e.target.value)}
              placeholder="0000003100000000000000"
              className={`w-full border px-3 py-2 ${tema.input}`}
            />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className={`mb-1 block ${tema.texto2}`}>
              Titular de la cuenta
            </span>
            <input
              value={titular}
              onChange={(e) => setTitular(e.target.value)}
              placeholder="Nombre y apellido / razón social"
              className={`w-full border px-3 py-2 ${tema.input}`}
            />
          </label>
          {transferenciaIncompleta && (
            <p className="text-sm text-red-500 sm:col-span-2">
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
          className={tema.btnPrimario}
        >
          {guardando ? "Guardando…" : "Guardar método de cobro"}
        </button>
        {msg && (
          <span
            className={`text-sm font-medium ${msg.tipo === "ok" ? "text-emerald-500" : "text-red-500"}`}
          >
            {msg.tipo === "ok" ? "✅ " : "⚠️ "}
            {msg.texto}
          </span>
        )}
      </div>

      <div className={`mt-6 rounded-xl border p-4 ${tema.borde} ${tema.suave}`}>
        <p
          className={`mb-3 text-xs font-semibold uppercase tracking-wide ${tema.texto2}`}
        >
          Vista previa · así lo verá tu clienta
        </p>
        <div
          className={`rounded-lg border p-4 text-sm ${tema.borde} ${tema.tarjeta} ${tema.texto2}`}
        >
          {metodo === "mp" && (
            <>
              <p className={`font-semibold ${tema.texto}`}>
                💳 Pagar seña con MercadoPago
              </p>
              <p className="mt-1">
                Pago online seguro. El turno queda confirmado automáticamente.
              </p>
              <p className="mt-2 text-xs text-amber-500">
                MP retiene ~11,6% (comisión + IIBB).
              </p>
            </>
          )}
          {metodo === "transferencia" && (
            <>
              <p className={`font-semibold ${tema.texto}`}>
                🏦 Transferí la seña
              </p>
              {titular && <p className="mt-1">Titular: {titular}</p>}
              {alias && (
                <p className="mt-1 flex items-center gap-2">
                  Alias: <code className="text-[#EC4899]">{alias}</code>
                  <button
                    type="button"
                    onClick={() => copiar(alias, "alias")}
                    className={`rounded border px-2 py-0.5 text-xs hover:border-[#EC4899] ${tema.borde}`}
                  >
                    {copiado === "alias" ? "¡Copiado!" : "Copiar"}
                  </button>
                </p>
              )}
              {cbu && (
                <p className="mt-1 flex items-center gap-2">
                  CBU/CVU: <code className="text-[#EC4899]">{cbu}</code>
                  <button
                    type="button"
                    onClick={() => copiar(cbu, "cbu")}
                    className={`rounded border px-2 py-0.5 text-xs hover:border-[#EC4899] ${tema.borde}`}
                  >
                    {copiado === "cbu" ? "¡Copiado!" : "Copiar"}
                  </button>
                </p>
              )}
              <p className="mt-2 text-xs">
                Enviá el comprobante por WhatsApp. La dueña confirma al ver el
                dinero.
              </p>
            </>
          )}
          {metodo === "efectivo" && (
            <>
              <p className={`font-semibold ${tema.texto}`}>
                💵 Pagás en el local
              </p>
              <p className="mt-1">
                Reservá ahora y aboná en efectivo al llegar. La dueña confirma
                tu turno.
              </p>
            </>
          )}
          {metodo === "sin_sena" && (
            <>
              <p className={`font-semibold ${tema.texto}`}>
                🤝 Reservá sin seña
              </p>
              <p className="mt-1">
                Tu turno queda fijo al instante. La dueña puede confirmarlo o
                liberarlo.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
