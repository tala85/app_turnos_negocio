export default function AvisoComisionesMP() {
  return (
    <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100/90">
      <p className="mb-1 font-semibold text-amber-300">
        💡 ¿Cuánto retiene MercadoPago?
      </p>
      <p>
        MP descuenta comisión + Ingresos Brutos: aprox.{" "}
        <strong className="text-amber-200">11,6%</strong> de cada seña. Ejemplo
        real: seña de $30 → recibís{" "}
        <strong className="text-amber-200">$26,52</strong> ($2,28 MP + $1,20
        IIBB).
      </p>
      <p className="mt-2">
        Si preferís no pagar esa comisión, podés cobrar la seña por{" "}
        <strong className="text-amber-200">transferencia</strong> o en{" "}
        <strong className="text-amber-200">efectivo en el local</strong>{" "}
        (próximamente configurable).
      </p>
    </div>
  );
}
