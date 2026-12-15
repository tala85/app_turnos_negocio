import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import RedesSociales from "@/components/ui/RedesSociales";
import BannerCampanas from "@/components/BannerCampanas";
import { adminDb } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const YEAR = new Date().getFullYear();

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700;9..144,900&family=Inter:wght@400;500;600;700;800&display=swap');
.vt-font{font-family:'Inter',ui-sans-serif,system-ui,sans-serif;font-feature-settings:'cv02','cv03','cv04','tnum';}
.vt-display{font-family:'Fraunces',Georgia,'Times New Roman',serif;}
html{scroll-behavior:smooth}
::selection{background:color-mix(in srgb,var(--p) 30%,transparent)}
:focus-visible{outline:2px solid var(--p);outline-offset:2px;border-radius:8px}
html::-webkit-scrollbar{width:10px}
html::-webkit-scrollbar-track{background:#FBF7F4}
html::-webkit-scrollbar-thumb{background:color-mix(in srgb,var(--p) 55%,#fff);border-radius:99px}
html{scrollbar-color:color-mix(in srgb,var(--p) 55%,#fff) #FBF7F4}
@keyframes vtIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.vt-in{animation:vtIn .6s cubic-bezier(.2,.8,.2,1) both}
@keyframes vtFloat{0%,100%{transform:translateY(0) rotate(var(--rot,0deg))}50%{transform:translateY(-12px) rotate(var(--rot,0deg))}}
.vt-float{animation:vtFloat 7s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.vt-in,.vt-float{animation:none}}
`;

async function getConfiguracion(slug: string) {
  const { data } = await adminDb
    .from("estudios")
    .select(
      "id, nombre, logo_url, slogan, color_primario, color_secundario, color_fondo, whatsapp, direccion, instagram, facebook, galeria",
    )
    .eq("slug", slug)
    .single();
  return data;
}

async function getServicios(estudioId: string) {
  const { data } = await adminDb
    .from("servicios")
    .select("id, nombre, descripcion, precio, duracion_min")
    .eq("estudio_id", estudioId)
    .eq("activo", true)
    .order("orden")
    .limit(6);
  return data ?? [];
}

export default async function EstudioHomePage({
  params,
}: {
  params: Promise<{ estudio: string }>;
}) {
  const { estudio: slug } = await params;
  const config = await getConfiguracion(slug);
  if (!config) notFound();
  const servicios = await getServicios(config.id);

  // Fotos reales del estudio; si no hay, ilustraciones de respaldo.
  const galeria: string[] = Array.isArray(config.galeria)
    ? (config.galeria as string[])
    : [];
  const imgs =
    galeria.length > 0
      ? galeria
      : ["/vitrina/spa.svg", "/vitrina/unas.svg", "/vitrina/facial.svg"];

  const vars = {
    "--p": config.color_primario,
    "--s": config.color_secundario,
    backgroundColor: `color-mix(in srgb, ${config.color_fondo} 6%, #FBF7F4)`,
  } as CSSProperties;

  return (
    <div
      className="vt-font flex min-h-screen flex-col text-[#2A2126]"
      style={vars}
    >
      <style>{CSS}</style>

      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href={`/${slug}`} className="flex items-center gap-3">
            {config.logo_url ? (
              <Image
                src={config.logo_url}
                alt={`Logo ${config.nombre}`}
                width={140}
                height={50}
                className="h-10 w-auto object-contain md:h-12"
                priority
                unoptimized
              />
            ) : (
              <span
                className="vt-display text-2xl font-bold"
                style={{ color: "var(--p)" }}
              >
                {config.nombre}
              </span>
            )}
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href={`/${slug}/reservar`}
              className="rounded-full px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 active:scale-[0.98]"
              style={{
                background: "linear-gradient(90deg,var(--p),var(--s))",
                boxShadow:
                  "0 10px 24px -12px color-mix(in srgb,var(--p) 80%,transparent)",
              }}
            >
              Reservar turno
            </Link>
            <Link
              href={`/${slug}/admin/login`}
              className="hidden text-sm text-gray-400 transition hover:text-gray-700 sm:block"
              title="Acceso staff"
            >
              🔒
            </Link>
          </div>
        </div>
      </header>

      <div className="w-full px-4 pb-2 pt-6">
        <div className="mx-auto max-w-6xl">
          <BannerCampanas estudioId={config.id} estudioSlug={slug} />
        </div>
      </div>

      {/* HERO */}
      <main className="relative flex-grow overflow-hidden px-4 py-12 md:py-20">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(44rem 24rem at 88% -12%, color-mix(in srgb,var(--p) 16%,transparent), transparent 62%), radial-gradient(36rem 22rem at -8% 45%, color-mix(in srgb,var(--s) 14%,transparent), transparent 60%), radial-gradient(26rem 16rem at 55% 115%, rgba(245,158,11,.12), transparent 60%)",
          }}
        />
        <div className="mx-auto grid w-full max-w-6xl items-center gap-14 md:grid-cols-[1.05fr_0.95fr]">
          <div className="vt-in order-2 space-y-6 text-center md:order-1 md:text-left">
            <span
              className="inline-block rounded-full bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] shadow-sm ring-1 ring-black/5"
              style={{ color: "var(--p)" }}
            >
              ✨ Estética & bienestar
            </span>
            <h1 className="vt-display text-balance text-6xl font-black leading-[0.98] tracking-tight md:text-8xl">
              {config.nombre}
            </h1>
            <div
              className="mx-auto h-1.5 w-24 rounded-full md:mx-0"
              style={{ background: "linear-gradient(90deg,var(--p),var(--s))" }}
            />
            <p className="text-pretty text-lg font-medium leading-relaxed text-[#6B5F66] md:text-2xl">
              {config.slogan ||
                "Reservá tu turno de forma rápida, fácil y segura."}
            </p>
            <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row md:items-start">
              <Link
                href={`/${slug}/reservar`}
                className="inline-flex items-center gap-2 rounded-full px-8 py-4 text-lg font-bold text-white transition hover:scale-[1.03] active:scale-[0.98]"
                style={{
                  background: "linear-gradient(90deg,var(--p),var(--s))",
                  boxShadow:
                    "0 22px 34px -14px color-mix(in srgb,var(--p) 70%,transparent)",
                }}
              >
                ✨ Reservar mi turno
              </Link>
              {config.whatsapp && (
                <a
                  href={`https://wa.me/54${config.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-6 py-4 font-semibold text-[#3A3440] transition hover:border-green-300 hover:text-green-600"
                >
                  💬 WhatsApp
                </a>
              )}
            </div>
            <p className="text-sm text-[#8A7D84]">
              Sin registros complicados. Solo elegí y listo.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2 md:justify-start">
              {[
                "🕒 Horarios en vivo",
                "💳 Seña segura",
                "📱 Confirmación al instante",
              ].map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#6B5F66] ring-1 ring-black/5"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Collage: fotos reales o ilustraciones */}
          <div
            className="vt-in relative order-1 mx-auto h-[420px] w-full max-w-md md:order-2"
            style={{ animationDelay: "120ms" }}
          >
            <div
              className="vt-float absolute left-0 top-8 w-52 overflow-hidden rounded-2xl shadow-2xl"
              style={{ "--rot": "-6deg" } as CSSProperties}
            >
              <Image
                src={imgs[0]}
                alt={`Foto de ${config.nombre}`}
                width={600}
                height={750}
                className="h-64 w-full object-cover"
                unoptimized
              />
            </div>
            <div
              className="vt-float absolute right-0 top-0 w-56 overflow-hidden rounded-2xl shadow-2xl"
              style={
                { "--rot": "4deg", animationDelay: ".9s" } as CSSProperties
              }
            >
              <Image
                src={imgs[1 % imgs.length]}
                alt={`Foto de ${config.nombre}`}
                width={600}
                height={750}
                className="h-72 w-full object-cover"
                unoptimized
              />
            </div>
            <div
              className="vt-float absolute bottom-0 left-1/3 w-48 overflow-hidden rounded-2xl shadow-2xl"
              style={
                { "--rot": "-2deg", animationDelay: "1.7s" } as CSSProperties
              }
            >
              <Image
                src={imgs[2 % imgs.length]}
                alt={`Foto de ${config.nombre}`}
                width={600}
                height={750}
                className="h-56 w-full object-cover"
                unoptimized
              />
            </div>
            {config.logo_url && (
              <div className="absolute -top-3 left-6 rounded-full bg-white p-2 shadow-xl ring-1 ring-black/5">
                <Image
                  src={config.logo_url}
                  alt={`Logo ${config.nombre}`}
                  width={80}
                  height={80}
                  className="h-12 w-12 rounded-full object-contain"
                  unoptimized
                />
              </div>
            )}
          </div>
        </div>
      </main>

      <div
        className="h-1 w-full"
        style={{ background: "linear-gradient(90deg,var(--p),var(--s))" }}
      />

      {/* Pasos */}
      <section className="bg-white px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="vt-display vt-in mb-10 text-center text-4xl font-bold tracking-tight md:text-5xl">
            Reservar es así de simple
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                n: "1",
                t: "Elegí servicio, día y horario",
                d: "El calendario te muestra solo los turnos realmente libres.",
              },
              {
                n: "2",
                t: "Confirmá tus datos",
                d: "Nombre, DNI y teléfono. Nada de cuentas ni contraseñas.",
              },
              {
                n: "3",
                t: "Listo, te esperamos",
                d: "Recibí la confirmación y los detalles por WhatsApp al instante.",
              },
            ].map((p, i) => (
              <div
                key={p.n}
                className="vt-in relative rounded-2xl border border-black/5 bg-[#FBF7F4] p-8 transition hover:-translate-y-1 hover:shadow-xl"
                style={{ animationDelay: `${i * 90}ms` }}
              >
                <span
                  className="absolute -top-4 left-8 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white shadow-lg"
                  style={{
                    background: "linear-gradient(135deg,var(--p),var(--s))",
                  }}
                >
                  {p.n}
                </span>
                <h3 className="mb-2 mt-2 text-lg font-bold">{p.t}</h3>
                <p className="text-sm leading-relaxed text-[#6B5F66]">{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Servicios */}
      {servicios.length > 0 && (
        <section className="px-4 py-16">
          <div className="mx-auto max-w-6xl">
            <div className="vt-in mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className="vt-display text-4xl font-bold tracking-tight md:text-5xl">
                Nuestros servicios
              </h2>
              <Link
                href={`/${slug}/reservar`}
                className="font-semibold transition hover:opacity-80"
                style={{ color: "var(--p)" }}
              >
                Ver todos y reservar →
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {servicios.map((s, i) => (
                <div
                  key={s.id}
                  className="vt-in flex flex-col justify-between rounded-2xl border border-black/5 bg-white p-6 transition hover:-translate-y-1 hover:shadow-xl"
                  style={{ animationDelay: `${(i % 3) * 90}ms` }}
                >
                  <div>
                    <h3 className="mb-1 text-lg font-bold">{s.nombre}</h3>
                    {s.descripcion && (
                      <p className="mb-4 line-clamp-2 text-sm text-[#6B5F66]">
                        {s.descripcion}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span
                      className="text-xl font-extrabold"
                      style={{ color: "var(--p)" }}
                    >
                      ${s.precio.toLocaleString("es-AR")}
                    </span>
                    <span className="rounded-full bg-black/5 px-3 py-1 text-xs font-semibold text-[#6B5F66]">
                      ⏱ {s.duracion_min} min
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Banda ambiente con fotos */}
      <section className="px-4 pb-16">
        <div
          className="vt-in mx-auto max-w-6xl overflow-hidden rounded-3xl ring-1 ring-black/5"
          style={{
            background:
              "linear-gradient(120deg, color-mix(in srgb,var(--p) 12%,#fff), color-mix(in srgb,var(--s) 12%,#fff))",
          }}
        >
          <div className="grid items-center gap-8 p-8 md:grid-cols-[1fr_1.2fr] md:p-12">
            <div>
              <h2 className="vt-display mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                Un espacio pensado para vos
              </h2>
              <p className="leading-relaxed text-[#6B5F66]">
                Camilla cálida, aromas suaves y manos expertas. Cada detalle de{" "}
                {config.nombre} está diseñado para que desconectes del ruido y
                salgas renovada.
              </p>
              {config.direccion && (
                <p className="mt-4 text-sm font-semibold text-[#3A3440]">
                  📍 {config.direccion}
                </p>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <Image
                  key={i}
                  src={imgs[i % imgs.length]}
                  alt={`Foto de ${config.nombre}`}
                  width={600}
                  height={750}
                  className={`h-40 w-full rounded-xl object-cover shadow-lg md:h-52 ${i === 1 ? "md:-translate-y-3" : ""}`}
                  unoptimized
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Beneficios */}
      <section className="bg-white px-4 pb-16 pt-4">
        <div className="mx-auto grid max-w-6xl gap-6 text-left md:grid-cols-3">
          {[
            {
              icon: "📅",
              title: "Elegí tu horario",
              desc: "Visualizá los turnos disponibles en tiempo real.",
            },
            {
              icon: "💳",
              title: "Seña segura",
              desc: "Asegurá tu lugar con MercadoPago.",
            },
            {
              icon: "📱",
              title: "Confirmación al instante",
              desc: "Recibí los detalles directamente en tu WhatsApp.",
            },
          ].map((item, i) => (
            <div
              key={item.title}
              className="vt-in rounded-2xl border border-black/5 bg-[#FBF7F4] p-6 transition hover:shadow-md"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <span
                className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl text-2xl"
                style={{
                  backgroundColor: "color-mix(in srgb,var(--p) 12%,white)",
                }}
              >
                {item.icon}
              </span>
              <h3 className="mb-2 font-bold">{item.title}</h3>
              <p className="text-sm leading-relaxed text-[#6B5F66]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-black/5 bg-white py-12">
        <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 text-center md:grid-cols-3 md:text-left">
          <div className="flex flex-col items-center gap-3 md:items-start">
            {config.logo_url ? (
              <Image
                src={config.logo_url}
                alt={`Logo ${config.nombre}`}
                width={140}
                height={60}
                className="h-14 w-auto object-contain"
                unoptimized
              />
            ) : (
              <h4
                className="vt-display text-xl font-bold"
                style={{ color: "var(--p)" }}
              >
                {config.nombre}
              </h4>
            )}
            {config.direccion && (
              <p className="text-sm text-[#6B5F66]">📍 {config.direccion}</p>
            )}
          </div>
          <div className="flex flex-col items-center md:items-start">
            <h4 className="mb-2 font-bold">Contacto</h4>
            {config.whatsapp && (
              <a
                href={`https://wa.me/54${config.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[#6B5F66] transition hover:text-green-600"
              >
                WhatsApp: +54 {config.whatsapp}
              </a>
            )}
          </div>
          <div className="flex flex-col items-center md:items-end">
            <h4 className="mb-2 font-bold">Seguinos</h4>
            <RedesSociales
              instagram={config.instagram}
              facebook={config.facebook}
              whatsapp={config.whatsapp}
              size="md"
            />
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-6xl border-t border-black/5 px-4 pt-8 text-center">
          <p className="text-xs text-gray-400">
            © {YEAR} {config.nombre}. Todos los derechos reservados. ·{" "}
            <Link href="/plataforma" className="transition hover:text-gray-600">
              Hecho con TurnosPro
            </Link>
          </p>
        </div>
      </footer>

      {config.whatsapp && (
        <a
          href={`https://wa.me/54${config.whatsapp}?text=Hola!%20Quisiera%20consultar%20por%20un%20turno`}
          target="_blank"
          rel="noopener noreferrer"
          className="group fixed bottom-6 right-6 z-50 flex items-center justify-center rounded-full bg-green-500 p-4 text-white shadow-2xl transition-all duration-300 hover:scale-110 hover:bg-green-600"
          aria-label="Contactar por WhatsApp"
        >
          <svg className="h-8 w-8" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          <span className="pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-lg bg-gray-900 px-3 py-1.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
            ¡Chateá con nosotros!
          </span>
        </a>
      )}
    </div>
  );
}
