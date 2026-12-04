import Logo from "@/components/Logo";

export const metadata = {
  title: "Términos y Condiciones | TurnosPro",
  description: "Condiciones de uso del servicio TurnosPro",
};

export default function TerminosCondiciones() {
  return (
    <div className="min-h-screen bg-slate-50 text-gray-900">
      <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-4 flex items-center justify-between">
          <Logo />
        </div>
      </nav>

      <article className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          Términos y Condiciones
        </h1>
        <p className="text-sm text-gray-500 mb-8">
          Última actualización:{" "}
          {new Date().toLocaleDateString("es-AR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>

        <div className="prose prose-slate max-w-none space-y-6 text-gray-700 leading-relaxed">
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              1. Objeto
            </h2>
            <p>
              Estos Términos regulan el uso de <strong>TurnosPro</strong>, una
              plataforma de gestión de turnos para estudios de belleza, salud y
              servicios profesionales, operada por TalaTec Soluciones (en
              adelante, &quot;el Prestador&quot;). Al registrarte y usar el
              servicio, aceptás estos Términos en su totalidad.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              2. Descripción del servicio
            </h2>
            <p>
              TurnosPro permite al estudio crear una página de reservas online,
              gestionar turnos, cobrar señas mediante MercadoPago y enviar
              recordatorios automáticos a sus clientas. El servicio se presta
              &quot;tal cual&quot; y sujeto a disponibilidad.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              3. Registro y cuenta
            </h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>El registro requiere datos veraces y actualizados.</li>
              <li>
                El estudio es responsable de mantener la confidencialidad de su
                contraseña.
              </li>
              <li>
                Nos reservamos el derecho de rechazar o suspender cuentas que
                incumplan estos Términos.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              4. Obligaciones del estudio
            </h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>
                Usar el servicio de forma lícita, sin perjudicar a terceros.
              </li>
              <li>
                No ofrecer servicios prohibidos por ley o contrarios a la moral.
              </li>
              <li>
                Obtener el consentimiento de sus clientas para tratar sus datos
                personales.
              </li>
              <li>
                Cumplir con las obligaciones fiscales derivadas de su actividad.
              </li>
              <li>
                No realizar ingeniería inversa ni intentar acceder a datos de
                otros estudios.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              5. Relación con las clientas
            </h2>
            <p>
              TurnosPro es una herramienta técnica. La relación comercial entre
              el estudio y sus clientas (incluyendo precios, calidad del
              servicio, reclamos y devoluciones) es responsabilidad exclusiva
              del estudio. El Prestador no interviene ni se responsabiliza por
              dichas relaciones.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              6. Pagos y cobros
            </h2>
            <p>
              Los pagos de señas se procesan a través de{" "}
              <strong>MercadoPago</strong>. El estudio recibe el dinero
              directamente en su cuenta de MercadoPago; el Prestador no retiene
              ni administra fondos del estudio, salvo el costo de la suscripción
              al servicio cuando corresponda.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              7. Propiedad intelectual
            </h2>
            <p>
              El software, diseño, logo y marca TurnosPro son propiedad del
              Prestador. El estudio conserva la propiedad de su contenido (logo,
              textos, imágenes) que sube a la plataforma.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              8. Limitación de responsabilidad
            </h2>
            <p>El Prestador no se responsabiliza por:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>
                Interrupciones temporales del servicio por mantenimiento o
                causas de fuerza mayor.
              </li>
              <li>
                Pérdidas económicas derivadas de cancelaciones de turnos o
                ausencias de clientas.
              </li>
              <li>Daños indirectos, consecuenciales o lucro cesante.</li>
              <li>
                Mal uso del servicio por parte del estudio o sus clientas.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              9. Suspensión y baja
            </h2>
            <p>
              Podemos suspender o cancelar cuentas que incumplan estos Términos,
              previa notificación cuando sea posible. El estudio puede dar de
              baja su cuenta en cualquier momento desde su panel o escribiendo
              al contacto oficial.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              10. Modificaciones
            </h2>
            <p>
              Nos reservamos el derecho de modificar estos Términos. Las
              modificaciones se publicarán en esta misma página con la fecha de
              actualización y entrarán en vigor a partir de su publicación. El
              uso continuado del servicio implica aceptación de los nuevos
              Términos.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              11. Ley aplicable y jurisdicción
            </h2>
            <p>
              Estos Términos se rigen por las leyes de la{" "}
              <strong>República Argentina</strong>. Para cualquier controversia,
              las partes se someten a la jurisdicción de los tribunales
              ordinarios de la ciudad de <strong>Posadas, Misiones</strong>,
              renunciando a cualquier otro fuero que pudiera corresponderles.
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
