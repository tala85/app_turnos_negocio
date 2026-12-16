"use client";

import { useTema } from "@/lib/admin/tema";

export default function AvisoComisionesMP() {
  const tema = useTema();
  const o = tema.oscuro;
  const fuerte = o ? "text-amber-200" : "text-amber-900";

  return (
    <div
      className={`adm-in rounded-xl border p-4 text-sm ${
        o
          ? "border-amber-400/30 bg-amber-400/10 text-amber-100/90"
          : "border-amber-300 bg-amber-50 text-amber-900"
      }`}
    >
      <p
        className={`mb-1 font-semibold ${o ? "text-amber-300" : "text-amber-800"}`}
      >
        💡 ¿Cuánto retiene MercadoPago?
      </p>
      <p>
        MP descuenta comisión + Ingresos Brutos: aprox.{" "}
        <strong className={fuerte}>11,6%</strong> de cada seña. Ejemplo real:
        seña de $30 → recibís <strong className={fuerte}>$26,52</strong> ($2,28
        MP + $1,20 IIBB).
      </p>
      <p className="mt-2">
        Si preferís no pagar esa comisión, podés cobrar la seña por{" "}
        <strong className={fuerte}>transferencia</strong> o en{" "}
        <strong className={fuerte}>efectivo en el local</strong>: elegilo acá
        abajo en “Método de cobro de la seña”.
      </p>
    </div>
  );
}
