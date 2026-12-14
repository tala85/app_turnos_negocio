"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import PasswordInput from "@/components/ui/PasswordInput";

type Fila = {
  id: string;
  nombre: string;
  slug: string;
  estado: string;
  acceso: "plan" | "prueba" | "vencido" | "sin_plan";
  hasta: string | null;
  dias: number;
};

type Datos = { precio: number; mrr: number; filas: Fila[] };

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
.adm-font{font-family:'Inter',ui-sans-serif,system-ui,sans-serif;font-feature-settings:'cv02','cv03','cv04','tnum';}
html{scroll-behavior:smooth}
::selection{background:rgba(236,72,153,.35)}
:focus-visible{outline:2px solid #EC4899;outline-offset:2px;border-radius:6px}
html::-webkit-scrollbar{width:10px;height:10px}
html::-webkit-scrollbar-track{background:#0F1115}
html::-webkit-scrollbar-thumb{background:#3A414D;border-radius:99px}
html::-webkit-scrollbar-thumb:hover{background:#EC4899}
html{scrollbar-color:#3A414D #0F1115}
@keyframes suIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.su-in{animation:suIn .5s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.su-in{animation:none}}
`;

const BADGE: Record<
  Fila["acceso"],
  { txt: string; cls: string; icon: string }
> = {
  plan: {
    txt: "Plan activo",
    cls: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/30",
    icon: "💎",
  },
  prueba: {
    txt: "Prueba 30 días",
    cls: "bg-[#EC4899]/10 text-[#F9A8D4] ring-[#EC4899]/30",
    icon: "🎁",
  },
  vencido: {
    txt: "Vencido",
    cls: "bg-rose-500/10 text-rose-400 ring-rose-500/30",
    icon: "🔒",
  },
  sin_plan: {
    txt: "Sin plan cargado",
    cls: "bg-amber-500/10 text-amber-400 ring-amber-500/30",
    icon: "🧾",
  },
};

export default function SuscripcionesPage() {
  const [password, setPassword] = useState("");
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<"todos" | Fila["acceso"] | "por_vencer">(
    "todos",
  );
  const [orden, setOrden] = useState<"dias_asc" | "dias_desc" | "nombre">(
    "dias_asc",
  );

  const [precioEdit, setPrecioEdit] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [msgPrecio, setMsgPrecio] = useState<string | null>(null);

  const cargar = useCallback(async (clave: string) => {
    setCargando(true);
    setError(null);
    try {
      const res = await fetch("/api/super-admin/suscripciones", {
        headers: { "x-super-password": clave },
        cache: "no-store",
      });
      const data = await res.json();
      if (data.ok) {
        setDatos({ precio: data.precio, mrr: data.mrr, filas: data.filas });
        setPrecioEdit(String(data.precio));
      } else {
        setError(data.mensaje || "No autorizado");
        setDatos(null);
      }
    } catch {
      setError("Error de red");
    }
    setCargando(false);
  }, []);

  const guardarPrecio = async () => {
    setGuardando(true);
    setMsgPrecio(null);
    try {
      const res = await fetch("/api/super-admin/suscripciones", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-super-password": password,
        },
        body: JSON.stringify({ precio: Number(precioEdit) }),
      });
      const data = await res.json();
      if (data.ok) {
        setMsgPrecio(
          `✅ Precio guardado: $${data.precio.toLocaleString("es-AR")}. Panel y páginas de plan lo toman al instante.`,
        );
        await cargar(password);
      } else {
        setMsgPrecio(`⚠️ ${data.mensaje}`);
      }
    } catch {
      setMsgPrecio("⚠️ Error de red");
    }
    setGuardando(false);
  };

  const visibles = useMemo(() => {
    if (!datos) return [];
    const q = busqueda.trim().toLowerCase();
    let out = datos.filas.filter(
      (f) =>
        !q ||
        f.nombre.toLowerCase().includes(q) ||
        f.slug.toLowerCase().includes(q),
    );
    if (filtro === "por_vencer")
      out = out.filter(
        (f) => (f.acceso === "plan" || f.acceso === "prueba") && f.dias <= 5,
      );
    else if (filtro !== "todos") out = out.filter((f) => f.acceso === filtro);
    out = [...out].sort((a, b) =>
      orden === "nombre"
        ? a.nombre.localeCompare(b.nombre)
        : orden === "dias_asc"
          ? a.dias - b.dias
          : b.dias - a.dias,
    );
    return out;
  }, [datos, busqueda, filtro, orden]);

  const conteos = useMemo(() => {
    const f = datos?.filas ?? [];
    return {
      plan: f.filter((x) => x.acceso === "plan").length,
      prueba: f.filter((x) => x.acceso === "prueba").length,
      vencido: f.filter(
        (x) => x.acceso === "vencido" || x.acceso === "sin_plan",
      ).length,
      porVencer: f.filter(
        (x) => (x.acceso === "plan" || x.acceso === "prueba") && x.dias <= 5,
      ).length,
    };
  }, [datos]);

  return (
    <div className="adm-font min-h-screen bg-[#0F1115] text-[#F5F6F7]">
      <style>{CSS}</style>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="su-in flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              💎 Suscripciones y precio del plan
            </h1>
            <p className="mt-1 text-sm text-[#9AA3AD]">
              Quién paga, quién está en prueba, quién venció y cuánto entra por
              mes.
            </p>
          </div>
          <Link
            href="/super-admin"
            className="rounded-lg border border-[#262B33] bg-[#1A1D23] px-4 py-2 text-sm font-semibold text-[#9AA3AD] transition hover:border-[#EC4899] hover:text-[#F5F6F7]"
          >
            ← Volver al super-admin
          </Link>
        </header>

        {!datos ? (
          <section className="su-in mx-auto mt-10 max-w-md rounded-2xl border border-[#262B33] bg-[#1A1D23] p-6">
            <h2 className="font-semibold">🔐 Acceso de operador</h2>
            <p className="mt-1 text-sm text-[#9AA3AD]">
              Usá la misma contraseña con la que entrás al super-admin.
            </p>
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                cargar(password);
              }}
            >
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña de super-admin"
                className="w-full rounded-lg border border-[#2A303A] bg-[#12151B] px-4 py-2.5 text-sm text-[#F5F6F7] outline-none transition focus:border-[#EC4899]"
              />
              <button
                type="submit"
                disabled={cargando || password.length === 0}
                className="w-full rounded-lg bg-gradient-to-r from-[#EC4899] to-[#A855F7] py-2.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                {cargando ? "Verificando…" : "Entrar"}
              </button>
            </form>
            {error && (
              <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-400 ring-1 ring-rose-500/25">
                {error}
              </p>
            )}
          </section>
        ) : (
          <>
            {/* Métricas */}
            <section className="su-in mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#262B33] bg-gradient-to-br from-[#1A1D23] to-[#221A26] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9AA3AD]">
                  MRR estimado
                </p>
                <p className="mt-2 text-3xl font-extrabold text-[#F9A8D4]">
                  ${datos.mrr.toLocaleString("es-AR")}
                </p>
                <p className="mt-1 text-xs text-[#9AA3AD]">
                  {conteos.plan} estudios con plan × $
                  {datos.precio.toLocaleString("es-AR")}
                </p>
              </div>
              <div className="rounded-2xl border border-[#262B33] bg-[#1A1D23] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9AA3AD]">
                  Con plan activo
                </p>
                <p className="mt-2 text-3xl font-extrabold text-emerald-400">
                  {conteos.plan}
                </p>
                <p className="mt-1 text-xs text-[#9AA3AD]">
                  pagando mensualidad
                </p>
              </div>
              <div className="rounded-2xl border border-[#262B33] bg-[#1A1D23] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9AA3AD]">
                  En prueba
                </p>
                <p className="mt-2 text-3xl font-extrabold text-[#F9A8D4]">
                  {conteos.prueba}
                </p>
                <p className="mt-1 text-xs text-[#9AA3AD]">
                  trial de 30 días corriendo
                </p>
              </div>
              <div className="rounded-2xl border border-[#262B33] bg-[#1A1D23] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9AA3AD]">
                  Por vencer / vencidos
                </p>
                <p className="mt-2 text-3xl font-extrabold text-amber-400">
                  {conteos.porVencer}{" "}
                  <span className="text-base text-[#9AA3AD]">/</span>{" "}
                  <span className="text-rose-400">{conteos.vencido}</span>
                </p>
                <p className="mt-1 text-xs text-[#9AA3AD]">
                  ≤5 días / sin acceso
                </p>
              </div>
            </section>

            {/* Editor de precio */}
            <section
              className="su-in mt-6 rounded-2xl border border-[#262B33] bg-[#1A1D23] p-6"
              style={{ animationDelay: "80ms" }}
            >
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-semibold">
                    💵 Precio del Plan Esencial (30 días)
                  </h2>
                  <p className="mt-1 text-sm text-[#9AA3AD]">
                    Se guarda en la base: el panel y las páginas de plan lo
                    toman sin redeploy. La landing pública usa la env{" "}
                    <code className="rounded bg-[#12151B] px-1">
                      NEXT_PUBLIC_PRECIO_PLAN_MENSUAL
                    </code>{" "}
                    (actualizala y redeployá para que coincida).
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-[#9AA3AD]">$</span>
                  <input
                    type="number"
                    min={1}
                    value={precioEdit}
                    onChange={(e) => setPrecioEdit(e.target.value)}
                    className="w-36 rounded-lg border border-[#2A303A] bg-[#12151B] px-4 py-2.5 text-lg font-bold text-[#F5F6F7] outline-none transition focus:border-[#EC4899]"
                  />
                  <button
                    onClick={guardarPrecio}
                    disabled={guardando || precioEdit === String(datos.precio)}
                    className="rounded-lg bg-gradient-to-r from-[#EC4899] to-[#A855F7] px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                  >
                    {guardando ? "Guardando…" : "Guardar precio"}
                  </button>
                  <button
                    onClick={() => cargar(password)}
                    disabled={cargando}
                    className="rounded-lg border border-[#262B33] bg-[#12151B] px-4 py-2.5 text-sm font-semibold text-[#9AA3AD] transition hover:border-[#EC4899] hover:text-[#F5F6F7] disabled:opacity-50"
                  >
                    {cargando ? "…" : "↻ Actualizar"}
                  </button>
                </div>
              </div>
              {msgPrecio && (
                <p
                  className={`mt-4 rounded-lg px-4 py-3 text-sm ring-1 ${msgPrecio.startsWith("✅") ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/25" : "bg-rose-500/10 text-rose-400 ring-rose-500/25"}`}
                >
                  {msgPrecio}
                </p>
              )}
            </section>

            {/* Controles de la tabla */}
            <section
              className="su-in mt-6 rounded-2xl border border-[#262B33] bg-[#1A1D23] p-4"
              style={{ animationDelay: "140ms" }}
            >
              <div className="flex flex-wrap items-center gap-3">
                <input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por nombre o slug…"
                  className="min-w-[220px] flex-1 rounded-lg border border-[#2A303A] bg-[#12151B] px-4 py-2.5 text-sm text-[#F5F6F7] outline-none transition focus:border-[#EC4899]"
                />
                <select
                  value={orden}
                  onChange={(e) => setOrden(e.target.value as typeof orden)}
                  className="rounded-lg border border-[#2A303A] bg-[#12151B] px-3 py-2.5 text-sm text-[#F5F6F7] outline-none focus:border-[#EC4899]"
                >
                  <option value="dias_asc">Menos días primero</option>
                  <option value="dias_desc">Más días primero</option>
                  <option value="nombre">Nombre A-Z</option>
                </select>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {(
                  [
                    ["todos", `Todos · ${datos.filas.length}`],
                    ["plan", `💎 Plan · ${conteos.plan}`],
                    ["prueba", `🎁 Prueba · ${conteos.prueba}`],
                    ["por_vencer", `⏳ Por vencer · ${conteos.porVencer}`],
                    ["vencido", `🔒 Vencidos · ${conteos.vencido}`],
                    ["sin_plan", "🧾 Sin plan"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => setFiltro(k)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                      filtro === k
                        ? "bg-gradient-to-r from-[#EC4899] to-[#A855F7] text-white ring-transparent"
                        : "bg-[#12151B] text-[#9AA3AD] ring-[#262B33] hover:text-[#F5F6F7]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            {/* Tabla */}
            <section
              className="su-in mt-4 overflow-hidden rounded-2xl border border-[#262B33] bg-[#1A1D23]"
              style={{ animationDelay: "200ms" }}
            >
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#262B33] text-xs uppercase tracking-wider text-[#9AA3AD]">
                      <th className="px-4 py-3 font-semibold">Estudio</th>
                      <th className="px-4 py-3 font-semibold">Acceso</th>
                      <th className="px-4 py-3 font-semibold">Hasta</th>
                      <th className="px-4 py-3 font-semibold">Días</th>
                      <th className="px-4 py-3 font-semibold">Cuenta</th>
                      <th className="px-4 py-3 font-semibold">Plan público</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.map((f) => {
                      const b = BADGE[f.acceso];
                      const pct = Math.min(
                        100,
                        Math.max(4, Math.round((f.dias / 30) * 100)),
                      );
                      const color =
                        f.acceso === "plan"
                          ? "#34D399"
                          : f.acceso === "prueba"
                            ? "#EC4899"
                            : "#F43F5E";
                      return (
                        <tr
                          key={f.id}
                          className="border-b border-[#262B33] transition last:border-0 hover:bg-[#12151B]"
                        >
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#F5F6F7]">
                              {f.nombre}
                            </p>
                            <p className="text-xs text-[#9AA3AD]">/{f.slug}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${b.cls}`}
                            >
                              {b.icon} {b.txt}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[#9AA3AD]">
                            {f.hasta
                              ? new Date(f.hasta).toLocaleDateString("es-AR")
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="w-8 font-bold" style={{ color }}>
                                {f.dias}
                              </span>
                              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-[#262B33]">
                                <span
                                  className="block h-full rounded-full"
                                  style={{
                                    width: `${pct}%`,
                                    background: color,
                                  }}
                                />
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${f.estado === "aprobado" ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/25" : "bg-amber-500/10 text-amber-400 ring-amber-500/25"}`}
                            >
                              {f.estado}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <Link
                              href={`/plan/${f.slug}`}
                              className="font-semibold text-[#EC4899] hover:underline"
                            >
                              Ver / cobrar →
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                    {visibles.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-sm text-[#9AA3AD]"
                        >
                          Ningún estudio coincide con el filtro o la búsqueda.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
