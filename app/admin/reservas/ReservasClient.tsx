// app/admin/reservas/ReservasClient.tsx
"use client";

import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import AdminHeader from "@/components/admin/AdminHeader";
import { useTema, type Tema } from "@/lib/admin/tema";
import { useReservasSync } from "@/hooks/useReservasSync";
import SyncStatus from "@/components/admin/SyncStatus";
import { useColaMutaciones } from "@/hooks/useColaMutaciones";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import ActivarNotificaciones from "@/components/admin/ActivarNotificaciones";
import BadgeMetodoCobro from "@/components/admin/BadgeMetodoCobro";

export type Reserva = {
  id: string;
  estudio_id: string;
  cliente_nombre: string;
  cliente_apellido: string;
  cliente_dni: string;
  cliente_telefono: string;
  estado: string;
  total: number;
  sena: number;
  codigo?: string;
  metodo_cobro?: string;
  mp_preference_id?: string;
  mp_payment_id?: string;
  servicio_ids?: string[];
  combo_ids?: string[];
  turno_ids?: string[];
  created_at: string;
  updated_at?: string;
};

export type Servicio = {
  id: string;
  nombre: string;
  precio: number;
  duracion_min: number;
  descripcion?: string;
};

export type Combo = {
  id: string;
  nombre: string;
  precio_oferta: number;
  descripcion?: string;
};

export type Turno = { id: string; inicio: string; fin: string; estado: string };
export type Estudio = { nombre: string; direccion: string; telefono: string };

export type ReservaDetalles = Reserva & {
  servicios: Servicio[];
  combos: Combo[];
  turnos: Turno[];
  estudio: Estudio | null;
};

type Estadisticas = {
  totalReservas: number;
  reservasHoy: number;
  confirmadasHoy: number;
  ingresosHoy: number;
  tasaConfirmacion: number;
  porDia: Record<string, number>;
  turnosHoy: Reserva[];
};

type Orden = "fecha_desc" | "fecha_asc" | "total_desc" | "nombre";
type FiltroEstado =
  | "todas"
  | "bloqueada"
  | "pagada"
  | "confirmada"
  | "cancelada";
type Toast = { id: number; msg: string; undo?: () => void };

const HUES = [
  "#EC4899",
  "#8B5CF6",
  "#38BDF8",
  "#34D399",
  "#FBBF24",
  "#FB7185",
  "#A3E635",
  "#22D3EE",
];

const GRUPOS: {
  estado: Exclude<FiltroEstado, "todas">;
  titulo: string;
  icono: string;
  tono: string;
  ring: string;
  chip: string;
}[] = [
  {
    estado: "bloqueada",
    titulo: "Pendientes",
    icono: "⏳",
    tono: "text-amber-400",
    ring: "ring-amber-500/25",
    chip: "bg-amber-500/10 text-amber-400",
  },
  {
    estado: "pagada",
    titulo: "Pagadas",
    icono: "💳",
    tono: "text-sky-400",
    ring: "ring-sky-500/25",
    chip: "bg-sky-500/10 text-sky-400",
  },
  {
    estado: "confirmada",
    titulo: "Confirmadas",
    icono: "✅",
    tono: "text-emerald-400",
    ring: "ring-emerald-500/25",
    chip: "bg-emerald-500/10 text-emerald-400",
  },
  {
    estado: "cancelada",
    titulo: "Canceladas",
    icono: "❌",
    tono: "text-rose-400",
    ring: "ring-rose-500/25",
    chip: "bg-rose-500/10 text-rose-400",
  },
];

const formatearFecha = (iso: string) =>
  new Date(iso).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
  });

const formatearHora = (iso: string) => {
  const match = iso.match(/T(\d{2}):(\d{2})/);
  if (!match) return "—";
  const h = parseInt(match[1], 10);
  const m = match[2];
  const ampm = h >= 12 ? "p. m." : "a. m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${ampm}`;
};

const nombreDe = (r: Reserva) =>
  `${r.cliente_nombre} ${r.cliente_apellido}`.trim();
function inicioDeHoy(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

// Las pendientes (sin confirmar ni pagar) viven SIEMPRE en la pantalla
// principal, sin importar de qué día sean, para que no se pierdan.
function enActivas(r: Reserva): boolean {
  if (r.estado === "bloqueada" || r.estado === "pagada") return true;
  return new Date(r.created_at) >= inicioDeHoy();
}

/* ─────────────────────────  UI atoms  ───────────────────────── */

function StatCard({
  tema,
  label,
  valor,
  hint,
  acento,
  delay,
}: {
  tema: Tema;
  label: string;
  valor: string;
  hint: string;
  acento: string;
  delay: number;
}) {
  return (
    <div
      className={`${tema.tarjeta} adm-in relative overflow-hidden rounded-xl border ${tema.borde} p-4`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-20 blur-2xl"
        style={{ background: acento }}
      />
      <p
        className={`text-xs font-medium uppercase tracking-wider ${tema.texto2}`}
      >
        {label}
      </p>
      <p
        className={`mt-1 text-3xl font-extrabold tracking-tight ${tema.texto}`}
      >
        {valor}
      </p>
      <p className={`mt-1 text-xs ${tema.texto2}`}>{hint}</p>
      <div
        className="mt-3 h-1 w-full overflow-hidden rounded-full"
        style={{ background: `${acento}22` }}
      >
        <div
          className="adm-bar h-full rounded-full"
          style={{ background: acento, width: "100%" }}
        />
      </div>
    </div>
  );
}

function EmptyState({
  tema,
  titulo,
  sub,
  cta,
}: {
  tema: Tema;
  titulo: string;
  sub: string;
  cta?: { href: string; label: string };
}) {
  return (
    <div
      className={`${tema.tarjeta} adm-in flex flex-col items-center rounded-2xl border ${tema.borde} px-6 py-14 text-center`}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#EC4899]/20 to-[#8B5CF6]/20 text-2xl ring-1 ring-[#EC4899]/25">
        🗓️
      </div>
      <p className={`text-lg font-semibold ${tema.texto}`}>{titulo}</p>
      <p className={`mt-1 max-w-sm text-sm ${tema.texto2}`}>{sub}</p>
      {cta && (
        <a
          href={cta.href}
          className={`${tema.btnPrimario} mt-5 inline-flex items-center`}
        >
          {cta.label}
        </a>
      )}
    </div>
  );
}

function Skeleton({ tema }: { tema: Tema }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={`${tema.tarjeta} adm-pulse h-28 rounded-xl border ${tema.borde}`}
        />
      ))}
    </div>
  );
}

/* ─────────────────────────  Drawer de detalles  ───────────────────────── */

function DrawerDetalles({
  tema,
  detalles,
  onClose,
  onConfirmar,
  onCancelar,
  onEliminar,
}: {
  tema: Tema;
  detalles: ReservaDetalles;
  onClose: () => void;
  onConfirmar: (id: string) => void;
  onCancelar: (id: string) => void;
  onEliminar: (id: string) => void;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const wa = `https://wa.me/54${detalles.cliente_telefono.replace(/\D/g, "")}?text=${encodeURIComponent(
    `Hola ${detalles.cliente_nombre}! Te confirmamos tu reserva en ${detalles.estudio?.nombre ?? "el estudio"}.\n\n📅 ${formatearFecha(detalles.turnos[0]?.inicio ?? detalles.created_at)}\n⏰ ${detalles.turnos.length * 30} min\n💰 $${detalles.total.toLocaleString("es-AR")}\n\n¡Te esperamos!`,
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        aria-label="Cerrar"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <aside
        className={`adm-drawer adm-scroll relative h-full w-full max-w-md overflow-y-auto ${tema.tarjeta} border-l ${tema.borde} p-6`}
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <p className={`text-xs uppercase tracking-wider ${tema.texto2}`}>
              Detalle de reserva
            </p>
            <h2 className={`text-xl font-bold ${tema.texto}`}>
              {nombreDe(detalles)}
            </h2>
          </div>
          <button onClick={onClose} className={`${tema.btnNeutro} !h-9 !px-3`}>
            ✕
          </button>
        </div>

        <div
          className={`mb-4 rounded-xl border ${tema.borde} ${tema.suave} p-4 text-sm`}
        >
          <div className="flex items-center justify-between">
            <span className={tema.texto2}>Nro de reserva</span>
            <span className={`font-mono font-semibold ${tema.texto}`}>
              {detalles.codigo ?? "—"}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className={tema.texto2}>Método de cobro</span>
            <BadgeMetodoCobro metodo={detalles.metodo_cobro ?? null} />
          </div>
        </div>

        <div
          className={`${tema.suave} mb-4 rounded-xl p-4 text-sm ${tema.texto2}`}
        >
          <p>
            DNI: <span className={tema.texto}>{detalles.cliente_dni}</span>
          </p>
          <p className="mt-1">
            Tel: <span className={tema.texto}>{detalles.cliente_telefono}</span>
          </p>
          {detalles.estudio && (
            <p className="mt-1">
              📍 {detalles.estudio.nombre} · {detalles.estudio.direccion}
            </p>
          )}
        </div>

        {detalles.servicios.length > 0 && (
          <div className="mb-4">
            <p className={`mb-2 text-sm font-semibold ${tema.texto}`}>
              💅 Servicios
            </p>
            {detalles.servicios.map((s) => (
              <div
                key={s.id}
                className={`flex justify-between border-b ${tema.divisor} py-2 text-sm`}
              >
                <span className={tema.texto2}>{s.nombre}</span>
                <span className={`font-medium ${tema.texto}`}>
                  ${s.precio.toLocaleString("es-AR")}
                </span>
              </div>
            ))}
          </div>
        )}

        {detalles.turnos.length > 0 && (
          <div className={`${tema.suave} mb-4 rounded-xl p-4 text-sm`}>
            <p className={tema.texto2}>
              🕐 Desde{" "}
              <span className={`font-semibold ${tema.texto}`}>
                {formatearFecha(detalles.turnos[0].inicio)}
              </span>
            </p>
            <p className={`mt-1 ${tema.texto2}`}>
              Duración:{" "}
              <span className={tema.texto}>
                {detalles.turnos.length * 30} min
              </span>
            </p>
          </div>
        )}

        <div
          className={`mb-4 flex justify-between border-t ${tema.borde} pt-4 text-sm`}
        >
          <span className={tema.texto2}>Total</span>
          <span className={`text-lg font-bold ${tema.texto}`}>
            ${detalles.total.toLocaleString("es-AR")}
          </span>
        </div>
        <div className="mb-6 flex justify-between text-sm">
          <span className={tema.texto2}>Seña (30%)</span>
          <span className="font-bold text-[#EC4899]">
            ${detalles.sena.toLocaleString("es-AR")}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-10 items-center justify-center rounded-lg bg-emerald-600 font-semibold text-white transition hover:bg-emerald-500"
          >
            📱 Enviar WhatsApp
          </a>
          {(detalles.estado === "bloqueada" ||
            detalles.estado === "pagada") && (
            <button
              onClick={() => {
                onConfirmar(detalles.id);
                onClose();
              }}
              className={tema.btnPrimario}
            >
              ✅ Confirmar reserva
            </button>
          )}
          {detalles.estado !== "cancelada" &&
            detalles.estado !== "confirmada" && (
              <button
                onClick={() => {
                  onCancelar(detalles.id);
                  onClose();
                }}
                className={`${tema.btnNeutro} !text-rose-400`}
              >
                Cancelar
              </button>
            )}
          <button
            onClick={() => {
              onEliminar(detalles.id);
              onClose();
            }}
            className="h-10 rounded-lg bg-rose-500/10 font-semibold text-rose-400 ring-1 ring-rose-500/25 transition hover:bg-rose-500/20"
          >
            🗑️ Eliminar
          </button>
        </div>
      </aside>
    </div>
  );
}

function suscribirPreferencias(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener("tp-pref", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("tp-pref", callback);
  };
}

function usePreferencia<T extends string>(clave: string, porDefecto: T) {
  const leer = useCallback(() => {
    if (typeof window === "undefined") return porDefecto;
    return (window.localStorage.getItem(clave) as T | null) ?? porDefecto;
  }, [clave, porDefecto]);
  const valor = useSyncExternalStore(
    suscribirPreferencias,
    leer,
    () => porDefecto,
  );
  const guardar = useCallback(
    (v: T) => {
      window.localStorage.setItem(clave, v);
      window.dispatchEvent(new Event("tp-pref"));
    },
    [clave],
  );
  return [valor, guardar] as const;
}

/* ─────────────────────────  Componente principal  ───────────────────────── */

export default function ReservasClient({
  reservas,
  estudioId,
  diasTrial,
}: {
  reservas: Reserva[];
  estudioId: string;
  diasTrial: number | null;
}) {
  const router = useRouter();
  const tema = useTema();
  const { ultimoSync } = useReservasSync(reservas);
  const { isOnline } = useOnlineStatus();
  const { pendientes, encolar } = useColaMutaciones();

  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [eliminadas, setEliminadas] = useState<Set<string>>(new Set());
  const [detalles, setDetalles] = useState<ReservaDetalles | null>(null);
  const [estadisticas, setEstadisticas] = useState<Estadisticas | null>(null);
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const toastId = useRef(0);

  const [vista, setVista] = usePreferencia<"activas" | "historial">(
    "tp_vista",
    "activas",
  );
  const [filtro, setFiltro] = usePreferencia<FiltroEstado>(
    "tp_filtro",
    "todas",
  );
  const [orden, setOrden] = usePreferencia<Orden>("tp_orden", "fecha_desc");
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`/api/admin/estadisticas?estudioId=${estudioId}`);
        const d = await r.json();
        if (d.ok) setEstadisticas(d.data);
      } catch (e) {
        console.error("estadisticas", e);
      }
    })();
  }, [estudioId]);

  const pushToast = useCallback((msg: string, undo?: () => void) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg, undo }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
  }, []);

  const visibles = useMemo(() => {
    let list = reservas
      .filter((r) => !eliminadas.has(r.id))
      .map((r) => (overrides[r.id] ? { ...r, estado: overrides[r.id] } : r));
    list = list.filter((r) =>
      vista === "activas" ? enActivas(r) : !enActivas(r),
    );
    if (filtro !== "todas") list = list.filter((r) => r.estado === filtro);
    const q = busqueda.trim().toLowerCase();
    if (q)
      list = list.filter((r) =>
        [nombreDe(r), r.cliente_dni, r.cliente_telefono]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    const sorted = [...list];
    if (orden === "fecha_desc")
      sorted.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    if (orden === "fecha_asc")
      sorted.sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
    if (orden === "total_desc") sorted.sort((a, b) => b.total - a.total);
    if (orden === "nombre")
      sorted.sort((a, b) => nombreDe(a).localeCompare(nombreDe(b)));
    return sorted;
  }, [reservas, eliminadas, overrides, vista, filtro, busqueda, orden]);

  const baseVista = useMemo(() => {
    return reservas
      .filter((r) => !eliminadas.has(r.id))
      .map((r) => (overrides[r.id] ? { ...r, estado: overrides[r.id] } : r))
      .filter((r) => (vista === "activas" ? enActivas(r) : !enActivas(r)));
  }, [reservas, eliminadas, overrides, vista]);

  const aplicarEstado = useCallback(
    async (id: string, estado: string) => {
      const prev = reservas.find((r) => r.id === id)?.estado ?? overrides[id];
      if (!isOnline) {
        await encolar(estado === "confirmada" ? "confirmar" : "cancelar", id);
        setOverrides((p) => ({ ...p, [id]: estado }));
        return prev;
      }
      setOverrides((p) => ({ ...p, [id]: estado }));
      try {
        const res = await fetch(`/api/admin/reservas/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ estado }),
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.mensaje);
        router.refresh();
        return prev;
      } catch {
        setOverrides((p) => ({ ...p, [id]: prev ?? p[id] }));
        pushToast("No se pudo actualizar. Reintentá.");
        return prev;
      }
    },
    [isOnline, encolar, reservas, overrides, pushToast, router],
  );

  const mutarEstado = useCallback(
    async (id: string, estado: string, silent = false) => {
      const prev = await aplicarEstado(id, estado);
      if (!silent && isOnline && prev && prev !== estado) {
        pushToast(`Reserva ${estado}.`, () => {
          void aplicarEstado(id, prev);
        });
      }
    },
    [aplicarEstado, pushToast, isOnline],
  );

  const eliminar = useCallback(
    (ids: string[]) => {
      setEliminadas((p) => new Set([...p, ...ids]));
      setSeleccion((p) => {
        const n = new Set(p);
        ids.forEach((i) => n.delete(i));
        return n;
      });
      ids.forEach((id) => {
        const t = setTimeout(async () => {
          timersRef.current.delete(id);
          try {
            await fetch(`/api/admin/reservas/${id}`, { method: "DELETE" });
            router.refresh();
          } catch {
            setEliminadas((p) => {
              const n = new Set(p);
              n.delete(id);
              return n;
            });
            pushToast("No se pudo eliminar una reserva.");
          }
        }, 6000);
        timersRef.current.set(id, t);
      });
      pushToast(
        ids.length === 1
          ? "Reserva eliminada."
          : `${ids.length} reservas eliminadas.`,
        () => {
          ids.forEach((id) => {
            const t = timersRef.current.get(id);
            if (t) clearTimeout(t);
            timersRef.current.delete(id);
          });
          setEliminadas((p) => {
            const n = new Set(p);
            ids.forEach((i) => n.delete(i));
            return n;
          });
        },
      );
    },
    [pushToast, router],
  );

  const verDetalles = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/reservas/${id}`);
      const data = (await res.json()) as {
        ok: boolean;
        mensaje?: string;
        reserva?: ReservaDetalles;
      };
      if (data.ok && data.reserva) setDetalles(data.reserva);
      else pushToast(data.mensaje || "Error al cargar detalles");
    } catch {
      pushToast("Error de conexión");
    }
  };

  const toggleSel = (id: string) =>
    setSeleccion((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const maxDia = estadisticas
    ? Math.max(...Object.values(estadisticas.porDia), 1)
    : 1;
  const diasEntries = estadisticas ? Object.entries(estadisticas.porDia) : [];

  return (
    <div
      className={`adm-font relative min-h-screen ${tema.bg} ${tema.texto} transition-colors duration-300`}
    >
      {/* Ambiente: gradientes en capas, sutil, sin ruido */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-0 opacity-60"
        style={{
          background: tema.oscuro
            ? "radial-gradient(60rem 30rem at 85% -10%, rgba(236,72,153,.10), transparent 60%), radial-gradient(50rem 26rem at -10% 20%, rgba(139,92,246,.10), transparent 60%)"
            : "radial-gradient(60rem 30rem at 85% -10%, rgba(236,72,153,.07), transparent 60%), radial-gradient(50rem 26rem at -10% 20%, rgba(139,92,246,.07), transparent 60%)",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-3 pb-32 pt-4 sm:px-6 sm:pb-12 sm:pt-8">
        <AdminHeader
          tema={tema}
          icono="📋"
          titulo="Panel de Administración"
          subtitulo="Gestión de reservas y turnos"
          links={[
            {
              href: "/admin/solicitudes",
              label: "Solicitudes",
              icono: "📩",
              color: "emerald",
            },
            {
              href: "/admin/horarios",
              label: "Horarios",
              icono: "🕒",
              color: "blue",
            },
            {
              href: "/admin/servicios",
              label: "Servicios",
              icono: "💅",
              color: "pink",
            },
            {
              href: "/admin/combos",
              label: "Combos",
              icono: "🎁",
              color: "purple",
            },
            {
              href: "/admin/configuracion",
              label: "Personalización",
              icono: "🎨",
              color: "fuchsia",
            },
            {
              href: "/admin/campanas",
              label: "Campañas",
              icono: "📣",
              color: "fuchsia",
            },
            {
              href: "/admin/compartir",
              label: "Compartir",
              icono: "📢",
              color: "emerald",
            },
            {
              href: "/admin/galeria",
              label: "Galería",
              icono: "🖼️",
              color: "pink",
            },
            {
              href: "/admin/mercado-pago",
              label: "Cobros",
              icono: "💳",
              color: "blue",
            },
            {
              href: "/admin/plan",
              label: "Plan",
              icono: "💎",
              color: "purple",
            },
          ]}
        />

        <div className="mb-6 flex items-center justify-between gap-3">
          <SyncStatus ultimoSync={ultimoSync} />
          <button
            onClick={async () => {
              await fetch("/api/admin/logout", { method: "POST" });
              router.push("/login");
            }}
            className={`h-9 px-4 text-xs font-medium ${tema.btnNeutro}`}
          >
            🚪 Cerrar sesión
          </button>
        </div>

        {diasTrial !== null && diasTrial > 0 && (
          <div
            className={`adm-in mb-6 rounded-xl border p-4 text-sm font-medium ${
              diasTrial <= 5
                ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                : "border-[#EC4899]/30 bg-[#EC4899]/10 text-[#F9A8D4]"
            }`}
          >
            🎁 Te quedan <strong>{diasTrial}</strong> días de prueba gratis.{" "}
            {diasTrial <= 5
              ? "¡Suscribite ya para no perder tu agenda!"
              : "Después podrás suscribirte para seguir usándolo."}
          </div>
        )}

        <div className="mb-6">
          <ActivarNotificaciones estudioId={estudioId} />
        </div>

        {/* KPIs */}
        {!estadisticas ? (
          <Skeleton tema={tema} />
        ) : (
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard
              tema={tema}
              label="Reservas hoy"
              valor={String(estadisticas.reservasHoy)}
              hint="Nuevas solicitudes"
              acento="#EC4899"
              delay={0}
            />
            <StatCard
              tema={tema}
              label="Ingresos"
              valor={`$${estadisticas.ingresosHoy.toLocaleString("es-AR")}`}
              hint="Señas + pagos de hoy"
              acento="#8B5CF6"
              delay={60}
            />
            <StatCard
              tema={tema}
              label="Confirmadas"
              valor={String(estadisticas.confirmadasHoy)}
              hint="Agenda asegurada"
              acento="#34D399"
              delay={120}
            />
            <StatCard
              tema={tema}
              label="Tasa"
              valor={`${estadisticas.tasaConfirmacion}%`}
              hint="Confirmación del día"
              acento="#38BDF8"
              delay={180}
            />
          </div>
        )}

        {/* Próximos turnos + gráfico */}
        <div className="mb-6 grid gap-4 lg:grid-cols-2">
          <div
            className={`${tema.tarjeta} adm-in rounded-2xl border ${tema.borde} p-5`}
          >
            <h2 className={`mb-4 text-base font-semibold ${tema.texto}`}>
              ⏰ Próximos turnos de hoy
            </h2>
            {estadisticas && estadisticas.turnosHoy.length > 0 ? (
              <div className="space-y-2">
                {estadisticas.turnosHoy.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => verDetalles(t.id)}
                    className={`flex w-full items-center justify-between rounded-xl ${tema.suave} ${tema.filaHover} p-3 text-left transition`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="rounded-full bg-[#EC4899]/15 px-3 py-1 text-sm font-semibold text-[#EC4899]">
                        {formatearHora(t.created_at)}
                      </span>
                      <span>
                        <span className={`block font-medium ${tema.texto}`}>
                          {nombreDe(t)}
                        </span>
                        <span className={`block text-xs ${tema.texto2}`}>
                          Tel: {t.cliente_telefono}
                        </span>
                      </span>
                    </span>
                    <span className={tema.badge(true)}>{t.estado}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className={`py-6 text-center text-sm ${tema.texto2}`}>
                Sin turnos pendientes para hoy. 🌿
              </p>
            )}
          </div>

          <div
            className={`${tema.tarjeta} adm-in rounded-2xl border ${tema.borde} p-5`}
          >
            <h2 className={`mb-4 text-base font-semibold ${tema.texto}`}>
              📈 Actividad últimos 7 días
            </h2>
            {diasEntries.length > 0 ? (
              <div className="flex h-40 items-end gap-2">
                {diasEntries.map(([dia, cant], i) => (
                  <div
                    key={dia}
                    className="flex flex-1 flex-col items-center gap-1"
                  >
                    <span className={`text-xs font-semibold ${tema.texto2}`}>
                      {cant}
                    </span>
                    <div
                      className="adm-bar w-full rounded-t-md"
                      title={`${dia}: ${cant}`}
                      style={{
                        height: `${(cant / maxDia) * 100}%`,
                        minHeight: 4,
                        background: `linear-gradient(to top, ${HUES[i % HUES.length]}, ${HUES[(i + 1) % HUES.length]})`,
                        animationDelay: `${i * 60}ms`,
                      }}
                    />
                    <span className={`text-xs capitalize ${tema.texto2}`}>
                      {dia}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className={`py-6 text-center text-sm ${tema.texto2}`}>
                Todavía no hay actividad esta semana.
              </p>
            )}
          </div>
        </div>

        {/* Toolbar: vista + búsqueda + filtro + orden */}
        <div
          className={`${tema.tarjeta} mb-6 rounded-2xl border ${tema.borde} p-4`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className={`flex rounded-lg ${tema.suave} p-1`}>
              {(["activas", "historial"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setVista(v)}
                  className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
                    vista === v
                      ? "bg-gradient-to-r from-[#EC4899] to-[#A855F7] text-white shadow"
                      : tema.texto2
                  }`}
                >
                  {v === "activas" ? "📋 Activas" : "🗂️ Historial"}
                </button>
              ))}
            </div>

            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, DNI o teléfono…"
              className={`h-10 min-w-[220px] flex-1 px-3 text-sm ${tema.input}`}
            />

            <select
              value={orden}
              onChange={(e) => setOrden(e.target.value as Orden)}
              className={`h-10 px-3 text-sm ${tema.input}`}
            >
              <option value="fecha_desc">Más recientes</option>
              <option value="fecha_asc">Más antiguas</option>
              <option value="total_desc">Mayor total</option>
              <option value="nombre">Nombre A-Z</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {(["todas", ...GRUPOS.map((g) => g.estado)] as FiltroEstado[]).map(
              (f) => {
                const g = GRUPOS.find((x) => x.estado === f);
                const count =
                  f === "todas"
                    ? baseVista.length
                    : baseVista.filter((r) => r.estado === f).length;
                return (
                  <button
                    key={f}
                    onClick={() => setFiltro(f)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                      filtro === f
                        ? "bg-[#EC4899] text-white ring-[#EC4899]"
                        : `${g ? g.chip : `${tema.suave} ${tema.texto2}`} ring-transparent hover:ring-[#EC4899]/40`
                    }`}
                  >
                    {g ? `${g.icono} ${g.titulo}` : "Todas"} · {count}
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Secciones */}
        <div className="space-y-6">
          {GRUPOS.map((g) => {
            const rows = visibles.filter((r) => r.estado === g.estado);
            if (rows.length === 0) return null;
            const allSel = rows.every((r) => seleccion.has(r.id));
            return (
              <section key={g.estado} className="adm-in">
                <h2
                  className={`mb-3 flex items-center gap-2 text-base font-semibold ${g.tono}`}
                >
                  <span>{g.icono}</span> {g.titulo}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${g.chip} ring-1 ${g.ring}`}
                  >
                    {rows.length}
                  </span>
                </h2>

                {/* Desktop */}
                <div
                  className={`${tema.tarjeta} hidden overflow-hidden rounded-xl border ${tema.borde} md:block`}
                >
                  <table className="w-full">
                    <thead className={tema.suave}>
                      <tr>
                        <th className="w-10 px-4 py-3">
                          <input
                            type="checkbox"
                            checked={allSel}
                            onChange={() =>
                              setSeleccion((p) => {
                                const n = new Set(p);
                                rows.forEach((r) =>
                                  allSel ? n.delete(r.id) : n.add(r.id),
                                );
                                return n;
                              })
                            }
                            className="h-4 w-4 accent-[#EC4899]"
                          />
                        </th>
                        {[
                          "Fecha",
                          "Cliente",
                          "Total",
                          ...(g.estado === "bloqueada" ? ["Seña"] : []),
                          "Acciones",
                        ].map((h) => (
                          <th
                            key={h}
                            className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${tema.texto2}`}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${tema.divisor}`}>
                      {rows.map((r) => (
                        <tr
                          key={r.id}
                          className={`${tema.filaHover} transition`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={seleccion.has(r.id)}
                              onChange={() => toggleSel(r.id)}
                              className="h-4 w-4 accent-[#EC4899]"
                            />
                          </td>
                          <td className={`px-4 py-3 text-sm ${tema.texto2}`}>
                            {formatearFecha(r.created_at)}
                          </td>
                          <td className={`px-4 py-3 text-sm ${tema.texto}`}>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium">{nombreDe(r)}</span>
                              <BadgeMetodoCobro
                                metodo={r.metodo_cobro ?? null}
                              />
                              {pendientes.has(r.id) && (
                                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-400">
                                  ⏳ offline
                                </span>
                              )}
                            </div>
                            {r.codigo && (
                              <span
                                className={`mt-1 block font-mono text-xs ${tema.texto2}`}
                              >
                                🏷️ {r.codigo}
                              </span>
                            )}
                            <span className={`block text-xs ${tema.texto2}`}>
                              DNI {r.cliente_dni}
                              {r.cliente_telefono && ` · ${r.cliente_telefono}`}
                            </span>
                          </td>
                          <td
                            className={`px-4 py-3 text-sm font-semibold ${tema.texto}`}
                          >
                            ${r.total.toLocaleString("es-AR")}
                          </td>
                          {g.estado === "bloqueada" && (
                            <td className="px-4 py-3 text-sm font-semibold text-amber-400">
                              ${r.sena.toLocaleString("es-AR")}
                            </td>
                          )}
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                onClick={() => verDetalles(r.id)}
                                className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-400 transition hover:bg-sky-500/25"
                              >
                                Ver
                              </button>
                              {(g.estado === "bloqueada" ||
                                g.estado === "pagada") && (
                                <button
                                  onClick={() =>
                                    mutarEstado(r.id, "confirmada")
                                  }
                                  className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/25"
                                >
                                  Confirmar
                                </button>
                              )}
                              {(g.estado === "bloqueada" ||
                                g.estado === "pagada") && (
                                <button
                                  onClick={() => mutarEstado(r.id, "cancelada")}
                                  className="rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-400 transition hover:bg-rose-500/25"
                                >
                                  Cancelar
                                </button>
                              )}
                              <button
                                onClick={() => eliminar([r.id])}
                                title="Eliminar"
                                className="rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs text-rose-400 ring-1 ring-rose-500/25 transition hover:bg-rose-500/20"
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile */}
                <div className="space-y-3 md:hidden">
                  {rows.map((r) => (
                    <div
                      key={r.id}
                      className={`${tema.tarjeta} rounded-xl border ${tema.borde} p-4`}
                    >
                      <div className="mb-3 flex items-start justify-between">
                        <label className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            checked={seleccion.has(r.id)}
                            onChange={() => toggleSel(r.id)}
                            className="mt-1 h-4 w-4 accent-[#EC4899]"
                          />
                          <span>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`font-semibold ${tema.texto}`}>
                                {nombreDe(r)}
                              </span>
                              <BadgeMetodoCobro
                                metodo={r.metodo_cobro ?? null}
                              />
                            </div>
                            {r.codigo && (
                              <span
                                className={`mt-1 block font-mono text-xs ${tema.texto2}`}
                              >
                                🏷️ {r.codigo}
                              </span>
                            )}
                            <span className={`block text-xs ${tema.texto2}`}>
                              DNI {r.cliente_dni}
                            </span>
                          </span>
                        </label>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${g.chip}`}
                        >
                          {g.titulo.split(" ")[0]}
                        </span>
                      </div>
                      <p className={`text-sm ${tema.texto2}`}>
                        📅{" "}
                        <span className={tema.texto}>
                          {formatearFecha(r.created_at)}
                        </span>
                      </p>
                      <p className={`mt-1 text-sm ${tema.texto2}`}>
                        💰{" "}
                        <span className={`font-semibold ${tema.texto}`}>
                          ${r.total.toLocaleString("es-AR")}
                        </span>
                      </p>
                      {g.estado === "bloqueada" && (
                        <p className="mt-1 text-sm font-semibold text-amber-400">
                          💵 Seña ${r.sena.toLocaleString("es-AR")}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          onClick={() => verDetalles(r.id)}
                          className="flex-1 rounded-lg bg-sky-500/15 px-3 py-2 text-sm font-medium text-sky-400"
                        >
                          Ver detalles
                        </button>
                        {(g.estado === "bloqueada" ||
                          g.estado === "pagada") && (
                          <button
                            onClick={() => mutarEstado(r.id, "confirmada")}
                            className="flex-1 rounded-lg bg-emerald-500/15 px-3 py-2 text-sm font-medium text-emerald-400"
                          >
                            Confirmar
                          </button>
                        )}
                        <button
                          onClick={() => eliminar([r.id])}
                          className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-400 ring-1 ring-rose-500/25"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}

          {visibles.length === 0 && (
            <EmptyState
              tema={tema}
              titulo={
                vista === "activas"
                  ? "No hay reservas activas"
                  : "El historial está vacío"
              }
              sub={
                busqueda || filtro !== "todas"
                  ? "Ninguna reserva coincide con tu búsqueda o filtro. Probá limpiar los filtros."
                  : "Cuando una clienta reserve, la vas a ver acá al instante. Compartí tu link para empezar."
              }
              cta={
                !busqueda && filtro === "todas"
                  ? { href: "/admin/compartir", label: "📢 Compartir mi link" }
                  : undefined
              }
            />
          )}
        </div>
      </div>

      {/* Barra de acciones masivas */}
      {seleccion.size > 0 && (
        <div className="adm-sheet fixed bottom-4 left-1/2 z-40 -translate-x-1/2">
          <div
            className={`${tema.tarjeta} flex items-center gap-2 rounded-full border ${tema.borde} px-4 py-2 shadow-2xl`}
          >
            <span className={`text-sm font-semibold ${tema.texto}`}>
              {seleccion.size} seleccionadas
            </span>
            <button
              onClick={() => {
                seleccion.forEach((id) => mutarEstado(id, "confirmada", true));
                setSeleccion(new Set());
                pushToast("Reservas confirmadas.");
              }}
              className="rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-400"
            >
              Confirmar
            </button>
            <button
              onClick={() => {
                seleccion.forEach((id) => mutarEstado(id, "cancelada", true));
                setSeleccion(new Set());
                pushToast("Reservas canceladas.");
              }}
              className="rounded-full bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-400"
            >
              Cancelar
            </button>
            <button
              onClick={() => eliminar([...seleccion])}
              className="rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-400"
            >
              Eliminar
            </button>
            <button
              onClick={() => setSeleccion(new Set())}
              className={`rounded-full px-3 py-1.5 text-xs ${tema.texto2}`}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Toasts con deshacer */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`adm-toast ${tema.tarjeta} flex items-center gap-3 rounded-xl border ${tema.borde} px-4 py-3 shadow-2xl`}
          >
            <span className={`text-sm ${tema.texto}`}>{t.msg}</span>
            {t.undo && (
              <button
                onClick={() => {
                  t.undo?.();
                  setToasts((p) => p.filter((x) => x.id !== t.id));
                }}
                className="text-sm font-semibold text-[#EC4899] hover:underline"
              >
                Deshacer
              </button>
            )}
            <button
              onClick={() => setToasts((p) => p.filter((x) => x.id !== t.id))}
              className={`text-xs ${tema.texto2}`}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {detalles && (
        <DrawerDetalles
          tema={tema}
          detalles={detalles}
          onClose={() => setDetalles(null)}
          onConfirmar={(id) => mutarEstado(id, "confirmada")}
          onCancelar={(id) => mutarEstado(id, "cancelada")}
          onEliminar={(id) => eliminar([id])}
        />
      )}
    </div>
  );
}
