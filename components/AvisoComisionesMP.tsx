export default function AvisoComisionesMP() {
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
      <p className="font-semibold mb-1">💡 ¿Cuánto retiene MercadoPago?</p>
      <p>
        MP descuenta comisión + Ingresos Brutos: aprox. <strong>11,6%</strong>{" "}
        de cada seña. Ejemplo real: seña de $30 → recibís{" "}
        <strong>$26,52</strong> ($2,28 MP + $1,20 IIBB).
      </p>
      <p className="mt-2">
        Si preferís no pagar esa comisión, podés cobrar la seña por{" "}
        <strong>transferencia</strong> o en{" "}
        <strong>efectivo en el local</strong> (próximamente configurable).
      </p>
    </div>
  );
}
