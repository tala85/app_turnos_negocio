import Logo from "@/components/Logo";

export const metadata = {
  title: "Política de Privacidad | TurnosPro",
  description: "Cómo tratamos tus datos personales en TurnosPro",
};

export default function PoliticaPrivacidad() {
  return (
    <div className="min-h-screen bg-slate-50 text-gray-900">
      <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-4 flex items-center justify-between">
          <Logo />
        </div>
      </nav>

      <article className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          Política de Privacidad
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
              1. Responsable del tratamiento
            </h2>
            <p>
              <strong>TurnosPro</strong> es una plataforma de gestión de turnos
              operada por <strong>TalaTec Soluciones</strong>, con domicilio en
              Posadas, Misiones, Argentina. Contacto:{" "}
              <a
                href="mailto:talatec.soluciones@gmail.com"
                className="text-rose-600 hover:underline"
              >
                talatec.soluciones@gmail.com
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              2. Datos que recopilamos
            </h2>
            <p>
              Para prestar el servicio, podemos recopilar los siguientes datos
              personales:
            </p>
            <ul className="list-disc pl-6 space-y-1">
              <li>
                <strong>Del estudio:</strong> nombre comercial, nombre del
                responsable, email, teléfono, dirección.
              </li>
              <li>
                <strong>De las clientas del estudio:</strong> nombre, apellido,
                teléfono, email, DNI (opcional) y fecha/hora de reserva.
              </li>
              <li>
                <strong>Técnicos:</strong> dirección IP, tipo de navegador,
                cookies de sesión y de preferencias.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              3. Finalidad del tratamiento
            </h2>
            <p>Los datos se utilizan exclusivamente para:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Gestionar reservas, turnos y pagos del estudio.</li>
              <li>
                Enviar recordatorios automáticos (notificaciones push y/o
                WhatsApp) al cliente.
              </li>
              <li>
                Comunicarnos con el estudio sobre su cuenta y el servicio.
              </li>
              <li>Mejorar la plataforma mediante estadísticas anonimizadas.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              4. Base legal
            </h2>
            <p>
              El tratamiento se basa en el{" "}
              <strong>consentimiento expreso</strong> del titular de los datos
              (art. 5 de la Ley 25.326) y en la ejecución del contrato de
              prestación del servicio.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              5. Plazo de conservación
            </h2>
            <p>
              Los datos se conservan mientras la cuenta del estudio esté activa.
              Si el estudio da de baja su cuenta, sus datos se eliminan en un
              plazo máximo de 30 días. Los datos de reservas pasadas pueden
              conservarse hasta 5 años por obligaciones fiscales y contables.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              6. Destinatarios y transferencias
            </h2>
            <p>
              Tus datos no se venden ni comparten con terceros con fines
              comerciales. Pueden ser procesados por proveedores técnicos
              (Supabase para base de datos, Vercel para hosting, Resend para
              emails), que pueden estar ubicados fuera de Argentina. Estos
              proveedores están obligados por contrato a cumplir niveles de
              protección adecuados.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              7. Derechos del titular (ARCO)
            </h2>
            <p>
              De acuerdo con la Ley 25.326, tenés derecho a{" "}
              <strong>acceder, rectificar, actualizar y suprimir</strong> tus
              datos personales. Para ejercerlos, escribinos a{" "}
              <a
                href="mailto:talatec.soluciones@gmail.com"
                className="text-rose-600 hover:underline"
              >
                talatec.soluciones@gmail.com
              </a>{" "}
              indicando tu nombre y el derecho que querés ejercer. Responderemos
              en un plazo máximo de 10 días hábiles.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              8. Seguridad
            </h2>
            <p>
              Aplicamos medidas técnicas y organizativas para proteger tus
              datos: conexiones cifradas (HTTPS), contraseñas con hash, tokens
              firmados, aislamiento por estudio (multi-tenant) y copias de
              seguridad periódicas.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              9. Cookies
            </h2>
            <p>
              Utilizamos únicamente cookies <strong>necesarias</strong> para el
              funcionamiento del servicio (sesión de usuario y preferencias). No
              usamos cookies de publicidad ni de rastreo de terceros.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              10. Menores de edad
            </h2>
            <p>
              El servicio no está dirigido a menores de 13 años. Si detectamos
              que un menor registró datos sin consentimiento de sus padres o
              tutores, procederemos a eliminarlos a la mayor brevedad.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              11. Autoridad de control
            </h2>
            <p>
              Podés presentar reclamos ante la{" "}
              <strong>Agencia de Acceso a la Información Pública</strong>{" "}
              (AAIP), autoridad de aplicación de la Ley 25.326:{" "}
              <a
                href="https://www.argentina.gob.ar/aaip"
                target="_blank"
                rel="noopener"
                className="text-rose-600 hover:underline"
              >
                argentina.gob.ar/aaip
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-3">
              12. Modificaciones
            </h2>
            <p>
              Nos reservamos el derecho de actualizar esta política. Cualquier
              cambio significativo será comunicado por email o mediante un aviso
              visible en la plataforma.
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
