"use client";

import { useTema } from "@/lib/admin/tema";

const MAPA: Record<string, { label: string; icono: string; class: string }> = {
  mp: {
    label: "MercadoPago",
    icono: "💳",
    class: "bg-sky-500/10 text-sky-500 ring-1 ring-sky-500/25",
  },
  transferencia: {
    label: "Transferencia",
    icono: "🏦",
    class: "bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/25",
  },
  efectivo: {
    label: "Efectivo",
    icono: "💵",
    class: "bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/25",
  },
  sin_sena: {
    label: "Sin seña",
    icono: "🤝",
    class: "bg-fuchsia-500/10 text-fuchsia-500 ring-1 ring-fuchsia-500/25",
  },
};

export default function BadgeMetodoCobro({
  metodo,
}: {
  metodo: string | null;
}) {
  const tema = useTema();
  const m = metodo ? MAPA[metodo] : null;
  if (!m)
    return (
      <span
        className={`rounded-full px-2.5 py-0.5 text-xs ${tema.badge(false)}`}
      >
        Sin definir
      </span>
    );
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${m.class}`}
    >
      {m.icono} {m.label}
    </span>
  );
}
