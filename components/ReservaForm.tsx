"use client";

import { useState, useEffect } from "react";
import type { Servicio, Combo, ItemReserva, ClienteInput } from "@/lib/types";
import ListaServicios from "./servicios/ListaServicios";
import Calendario from "./turnos/Calendario";
import FormCliente from "./cliente/FormCliente";
import ResumenReserva from "./resumen/ResumenReserva";
import SolicitudTurno from "./SolicitudTurno";

type Metodo = "mp" | "transferencia" | "efectivo" | "sin_sena";

type Props = {
  estudioId: string;
  servicios: Servicio[];
  combos: Combo[];
  colores: { primario: string; secundario: string; fondo: string };
};

type HorarioDisponible = {
  inicio: string;
  fin: string;
  slots_necesarios: number;
};

type ConfigCobro = {
  metodo: Metodo;
  alias: string;
  cbu: string;
  titular: string;
};

export default function ReservaForm({
  estudioId,
  servicios,
  combos,
  colores,
}: Props) {
  const [serviciosElegidos, setServiciosElegidos] = useState<string[]>([]);
  const [combosElegidos, setCombosElegidos] = useState<string[]>([]);
  const [fecha, setFecha] = useState("");
  const [horariosSlots, setHorariosSlots] = useState<HorarioDisponible[]>([]);
  const [horarioSeleccionado, setHorarioSeleccionado] =
    useState<HorarioDisponible | null>(null);
  const [horariosAdmin, setHorariosAdmin] = useState<
    { dia_semana: number; hora_inicio: string; hora_fin: string }[]
  >([]);
  const [excepcionesAdmin, setExcepcionesAdmin] = useState<
    { fecha: string; hora_inicio: string; hora_fin: string }[]
  >([]);
  const [cliente, setCliente] = useState<ClienteInput>({
    dni: "",
    nombre: "",
    apellido: "",
    telefono: "",
  });
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cobro, setCobro] = useState<ConfigCobro>({
    metodo: "mp",
    alias: "",
    cbu: "",
    titular: "",
  });
  const [copiado, setCopiado] = useState<string | null>(null);
  const [reservaExitosa, setReservaExitosa] = useState<{
    reservaId: string;
    total: number;
    sena: number;
    metodo: Metodo;
    codigo: string;
  } | null>(null);

  useEffect(() => {
    fetch(`/api/public/metodo-cobro?estudioId=${estudioId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok)
          setCobro({
            metodo: d.data.metodo_cobro ?? "mp",
            alias: d.data.alias_transferencia ?? "",
            cbu: d.data.cbu_cvu ?? "",
            titular: d.data.titular_transferencia ?? "",
          });
      })
      .catch(() => {});
  }, [estudioId]);

  const calcularTotal = (): {
    items: ItemReserva[];
    total: number;
    sena: number;
    minutos: number;
  } => {
    const items: ItemReserva[] = [];
    let total = 0;
    let minutos = 0;
    serviciosElegidos.forEach((id) => {
      const s = servicios.find((x) => x.id === id);
      if (s) {
        items.push({
          id: s.id,
          nombre: s.nombre,
          precio: s.precio,
          duracion_min: s.duracion_min,
        });
        total += s.precio;
        minutos += s.duracion_min;
      }
    });
    combosElegidos.forEach((id) => {
      const c = combos.find((x) => x.id === id);
      if (c) {
        const incluidos =
          c.combo_servicios
            ?.map((r) => servicios.find((s) => s.id === r.servicio_id))
            .filter(Boolean) || [];
        const duracionCombo = incluidos.reduce(
          (a, s) => a + (s?.duracion_min || 0),
          0,
        );
        items.push({
          id: `combo-${c.id}`,
          nombre: `Combo: ${c.nombre}`,
          precio: c.precio_oferta,
          duracion_min: duracionCombo,
        });
        total += c.precio_oferta;
        minutos += duracionCombo;
      }
    });
    const sena = Math.round((total * 30) / 100);
    return { items, total, sena, minutos };
  };

  const { items, total, sena, minutos } = calcularTotal();

  const toggleServicio = (id: string) => {
    setServiciosElegidos((p) =>
      p.includes(id) ? p.filter((x) => x !== id) : [...p, id],
    );
    setHorarioSeleccionado(null);
  };
  const toggleCombo = (id: string) => {
    setCombosElegidos((p) =>
      p.includes(id) ? p.filter((x) => x !== id) : [...p, id],
    );
    setHorarioSeleccionado(null);
  };

  useEffect(() => {
    fetch(`/api/admin/horarios?estudioId=${estudioId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setHorariosAdmin(d.data.horarios || []);
          setExcepcionesAdmin(d.data.excepciones || []);
        }
      })
      .catch(() => {});
  }, [estudioId]);

  const cargarHorariosDelDia = async (nuevaFecha: string) => {
    setFecha(nuevaFecha);
    setHorariosSlots([]);
    setHorarioSeleccionado(null);
    if (minutos === 0) return;
    try {
      const res = await fetch(
        `/api/turnos/horarios-inicio?estudioId=${estudioId}&fecha=${nuevaFecha}&duracionMin=${minutos}`,
      );
      const data = await res.json();
      if (data.ok) setHorariosSlots(data.horarios || []);
    } catch {}
  };

  const formatearHora = (iso: string) => {
    const match = iso.match(/T(\d{2}):(\d{2})/);
    if (!match) return "Hora no disponible";
    const h = parseInt(match[1], 10);
    const m = match[2];
    const ampm = h >= 12 ? "p. m." : "a. m.";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${m} ${ampm}`;
  };

  async function copiar(valor: string, clave: string) {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiado(clave);
      setTimeout(() => setCopiado(null), 1500);
    } catch {}
  }

  const confirmarReserva = async () => {
    if (!horarioSeleccionado) {
      setError("Seleccioná un horario");
      return;
    }
    const inicioValido = new Date(horarioSeleccionado.inicio);
    if (isNaN(inicioValido.getTime())) {
      setError(
        "El horario seleccionado tiene un formato inválido. Recargá la página.",
      );
      return;
    }
    setCargando(true);
    setError(null);
    try {
      const resSlots = await fetch(
        `/api/turnos/slots?estudioId=${estudioId}&inicio=${encodeURIComponent(horarioSeleccionado.inicio)}&cantidad=${horarioSeleccionado.slots_necesarios}`,
      );
      const dataSlots = await resSlots.json();
      if (!dataSlots.ok) {
        setError(dataSlots.mensaje || "Error al obtener slots");
        return;
      }
      const res = await fetch("/api/reservas/bloqueo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estudioId,
          turnoIds: dataSlots.turnoIds,
          servicioIds: serviciosElegidos,
          comboIds: combosElegidos,
          cliente,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.mensaje || "Error al reservar");
        return;
      }

      // 🆕 Aplicar método y obtener el número de reserva legible (R-00001)
      const resMetodo = await fetch("/api/reservas/aplicar-metodo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservaId: data.reservaId }),
      });
      const dataMetodo = await resMetodo.json();
      if (!dataMetodo.ok) {
        setError(dataMetodo.mensaje || "Error al aplicar el método de cobro");
        return;
      }
      const codigoReserva: string = dataMetodo.codigo ?? data.reservaId;

      if (cobro.metodo !== "mp") {
        setReservaExitosa({
          reservaId: data.reservaId,
          total: data.total,
          sena: data.sena,
          metodo: cobro.metodo,
          codigo: codigoReserva,
        });
        return;
      }

      // 💳 MercadoPago (flujo original)
      const datosParaWhatsApp = {
        clienteNombre: cliente.nombre,
        clienteApellido: cliente.apellido,
        servicios: items.map((i) => i.nombre),
        total: data.total,
        sena: data.sena,
        fecha: new Date(horarioSeleccionado.inicio).toLocaleDateString(
          "es-AR",
          {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          },
        ),
        hora: formatearHora(horarioSeleccionado.inicio),
        codigo: codigoReserva,
        telefonoEstudio: "3764813696",
      };
      sessionStorage.setItem(
        "reservaExitosa",
        JSON.stringify(datosParaWhatsApp),
      );
      const resPago = await fetch("/api/pago/crear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservaId: data.reservaId,
          total: data.total,
          sena: data.sena,
          cliente,
        }),
      });
      const dataPago = await resPago.json();
      if (!dataPago.ok) {
        setError(dataPago.mensaje || "Error al crear pago");
        return;
      }
      if (dataPago.initPoint) window.location.href = dataPago.initPoint;
      else setError("No se pudo generar el enlace de pago");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error desconocido");
    } finally {
      setCargando(false);
    }
  };

  if (reservaExitosa) {
    const { metodo, sena: senaR, total: totalR, reservaId } = reservaExitosa;
    const waLink = `https://wa.me/543764813696?text=${encodeURIComponent(
      metodo === "transferencia"
        ? `Hola! Soy ${cliente.nombre} ${cliente.apellido}. Reservé el turno Nro ${reservaExitosa.codigo} y aboné la seña de $${senaR} por transferencia. Adjunto el comprobante.`
        : `Hola! Soy ${cliente.nombre} ${cliente.apellido}. Reservé el turno Nro ${reservaExitosa.codigo}. ${metodo === "efectivo" ? "Voy a abonar en el local." : "Confirmo mi reserva."}`,
    )}`;
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-xl p-8 shadow-md text-center">
        <div className="text-6xl mb-4">
          {metodo === "sin_sena"
            ? "🎉"
            : metodo === "transferencia"
              ? "🏦"
              : "💵"}
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          {metodo === "sin_sena"
            ? "¡Turno confirmado!"
            : metodo === "transferencia"
              ? "Reservá transferiendo la seña"
              : "Reservado · pagás en el local"}
        </h2>
        <p className="text-gray-600 mb-4">
          {metodo === "sin_sena"
            ? "Tu turno quedó fijo al instante, sin seña. La dueña puede contactarte."
            : metodo === "transferencia"
              ? "Transferí la seña y enviá el comprobante. La dueña confirma al ver el dinero."
              : "Tu turno quedó reservado. Aboná al llegar; la dueña confirma al cobrar."}
        </p>

        {metodo === "transferencia" && (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 mb-4 text-left text-sm text-gray-700">
            {cobro.titular && (
              <p className="mb-1">
                <strong>Titular:</strong> {cobro.titular}
              </p>
            )}
            {cobro.alias && (
              <p className="mb-1 flex items-center gap-2">
                <strong>Alias:</strong> <code>{cobro.alias}</code>
                <button
                  type="button"
                  onClick={() => copiar(cobro.alias, "alias")}
                  className="rounded border border-gray-300 px-2 py-0.5 text-xs hover:border-pink-400"
                >
                  {copiado === "alias" ? "¡Copiado!" : "Copiar"}
                </button>
              </p>
            )}
            {cobro.cbu && (
              <p className="mb-1 flex items-center gap-2">
                <strong>CBU/CVU:</strong> <code>{cobro.cbu}</code>
                <button
                  type="button"
                  onClick={() => copiar(cobro.cbu, "cbu")}
                  className="rounded border border-gray-300 px-2 py-0.5 text-xs hover:border-pink-400"
                >
                  {copiado === "cbu" ? "¡Copiado!" : "Copiar"}
                </button>
              </p>
            )}
            <p className="mt-2">
              <strong>Monto de la seña:</strong> $
              {senaR.toLocaleString("es-AR")}
            </p>
          </div>
        )}

        <div
          className="rounded-lg p-4 mb-4"
          style={{ backgroundColor: `${colores.primario}15` }}
        >
          <p className="text-sm text-gray-600">Total:</p>
          <p className="text-2xl font-bold" style={{ color: colores.primario }}>
            ${totalR.toLocaleString("es-AR")}
          </p>
          {metodo !== "sin_sena" && (
            <>
              <p className="text-sm text-gray-600 mt-2">Seña:</p>
              <p
                className="text-xl font-bold"
                style={{ color: colores.primario }}
              >
                ${senaR.toLocaleString("es-AR")}
              </p>
            </>
          )}
        </div>

        {metodo !== "sin_sena" && (
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full bg-green-500 text-center text-white py-3 rounded-lg font-semibold hover:bg-green-600 mb-3"
          >
            {metodo === "transferencia"
              ? "Enviar comprobante por WhatsApp"
              : "Avisar por WhatsApp"}
          </a>
        )}
        <p className="mt-3 text-sm font-semibold text-gray-700">
          Nro de reserva:{" "}
          <span
            className="text-lg font-bold"
            style={{ color: colores.primario }}
          >
            {reservaExitosa.codigo}
          </span>
        </p>
        <p className="mt-1 text-xs text-gray-400">ID interno: {reservaId}</p>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-6">
        <section className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">
            1. Elegí tus servicios
          </h2>
          <ListaServicios
            servicios={servicios}
            combos={combos}
            seleccionados={[...serviciosElegidos, ...combosElegidos]}
            onToggleServicio={toggleServicio}
            onToggleCombo={toggleCombo}
          />
        </section>

        <section className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">
            2. Elegí el día y horario
          </h2>
          <div className="space-y-4">
            <Calendario
              fechaSeleccionada={fecha}
              onChange={cargarHorariosDelDia}
              horariosDisponibles={horariosAdmin}
              excepciones={excepcionesAdmin}
            />
            {minutos > 0 && fecha && (
              <div
                className="rounded-lg p-4 border"
                style={{
                  backgroundColor: `${colores.secundario}10`,
                  borderColor: `${colores.secundario}30`,
                }}
              >
                <p
                  className="text-sm font-medium mb-2"
                  style={{ color: colores.secundario }}
                >
                  ⏱️ Duración total: {minutos} minutos
                </p>
                {horariosSlots.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {horariosSlots.map((horario, idx) => {
                      const estaSeleccionado =
                        horarioSeleccionado?.inicio === horario.inicio;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setHorarioSeleccionado(horario)}
                          className="p-3 rounded-lg border-2 text-sm font-medium transition-all hover:opacity-90"
                          style={{
                            borderColor: estaSeleccionado
                              ? colores.primario
                              : "#e5e7eb",
                            backgroundColor: estaSeleccionado
                              ? colores.primario
                              : "white",
                            color: estaSeleccionado ? "white" : "#374151",
                          }}
                        >
                          <div className="font-semibold">
                            {formatearHora(horario.inicio)}
                          </div>
                          <div className="text-xs mt-1">
                            hasta {formatearHora(horario.fin)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-500 text-center py-2">
                      😔 No hay horarios disponibles para esta fecha
                    </p>
                    <SolicitudTurno
                      estudioId={estudioId}
                      servicioIds={serviciosElegidos}
                      comboIds={combosElegidos}
                      cliente={cliente}
                      colores={colores}
                      onExito={() => {}}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="bg-white p-6 rounded-xl shadow-md">
          <h2
            className="text-2xl font-semibold mb-4"
            style={{ color: colores.primario }}
          >
            3. Tus datos
          </h2>
          <FormCliente cliente={cliente} onChange={setCliente} />
        </section>
      </div>

      <div className="md:col-span-1">
        <div className="md:sticky md:top-24">
          <ResumenReserva
            items={items}
            total={total}
            sena={sena}
            minutos={minutos}
            requiereSena={cobro.metodo === "mp"}
            fecha={fecha}
            horario={horarioSeleccionado}
            cliente={cliente}
            onConfirmar={confirmarReserva}
            cargando={cargando}
            error={error}
            colores={colores}
          />
        </div>
      </div>
    </div>
  );
}
