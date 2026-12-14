import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import { adminDb } from "@/lib/supabase/admin";
import { precioPlan } from "@/lib/precio";
import PagarClient from "./PagarClient";

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,900&family=Inter:wght@400;500;600;700;800&display=swap');
.vt-font{font-family:'Inter',ui-sans-serif,system-ui,sans-serif;font-feature-settings:'cv02','cv03','cv04','tnum';}
.vt-display{font-family:'Fraunces',Georgia,'Times New Roman',serif;}
html{scroll-behavior:smooth}
::selection{background:rgba(236,72,153,.28);color:#2A2126}
:focus-visible{outline:2px solid #EC4899;outline-offset:2px;border-radius:8px}
html::-webkit-scrollbar{width:10px}
html::-webkit-scrollbar-track{background:#FBF7F4}
html::-webkit-scrollbar-thumb{background:#E7C9D8;border-radius:99px}
html::-webkit-scrollbar-thumb:hover{background:#EC4899}
html{scrollbar-color:#E7C9D8 #FBF7F4}
@keyframes vtIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.vt-in{animation:vtIn .6s cubic-bezier(.2,.8,.2,1) both}
@keyframes vtAurora{0%,100%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(-3%,2%,0) scale(1.06)}}
.vt-aurora{animation:vtAurora 14s ease-in-out infinite}
@keyframes vtDraw{to{stroke-dashoffset:0}}
.vt-check-circle{stroke-dasharray:166;stroke-dashoffset:166;animation:vtDraw .7s cubic-bezier(.65,0,.45,1) forwards}
.vt-check-mark{stroke-dasharray:48;stroke-dashoffset:48;animation:vtDraw .45s cubic-bezier(.65,0,.45,1) .55s forwards}
@keyframes vtShine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
.vt-cta{background-size:200% 100%;animation:vtShine 5s linear infinite}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  .vt-in,.vt-aurora,.vt-cta{animation:none}
  .vt-check-circle,.vt-check-mark{animation:none;stroke-dashoffset:0}
}
`;

export default async function PlanPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const { data: estudio } = await adminDb
    .from("estudios")
    .select(
      "id, nombre, logo_url, estado, trial_fin, suscripcion_hasta, color_primario, color_secundario",
    )
    .eq("slug", slug)
    .single();
  if (!estudio || estudio.estado !== "aprobado") notFound();

  const ahora = new Date();
  const trial = estudio.trial_fin ? new Date(estudio.trial_fin) : null;
  const sus = estudio.suscripcion_hasta
    ? new Date(estudio.suscripcion_hasta)
    : null;

  const estado: "activa" | "prueba" | "vencida" | "sin_plan" =
    sus && sus > ahora
      ? "activa"
      : trial && trial > ahora
        ? "prueba"
        : sus || trial
          ? "vencida"
          : "sin_plan";
  const hasta =
    sus && sus > ahora ? sus : trial && trial > ahora ? trial : null;
  const dias = hasta
    ? Math.max(0, Math.ceil((hasta.getTime() - ahora.getTime()) / 86_400_000))
    : 0;
  const pct = hasta
    ? Math.min(100, Math.max(4, Math.round((dias / 30) * 100)))
    : 0;

  const precio = await precioPlan();
  const aviso = typeof sp.pago === "string" ? sp.pago : null;

  const vars = {
    "--studio": estudio.color_primario || "#EC4899",
    "--studio2": estudio.color_secundario || "#A855F7",
  } as CSSProperties;

  const meterColor =
    estado === "activa"
      ? "#10B981"
      : estado === "prueba"
        ? "#EC4899"
        : "#F43F5E";

  return (
    <main
      className="vt-font relative min-h-screen overflow-x-clip bg-[#FBF7F4] text-[#2A2126]"
      style={vars}
    >
      <style>{CSS}</style>

      {/* Ambiente en capas */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div
          className="vt-aurora absolute inset-0"
          style={{
            background:
              "radial-gradient(46rem 26rem at 88% -12%, rgba(236,72,153,.16), transparent 62%), radial-gradient(38rem 22rem at -10% 35%, rgba(168,85,247,.14), transparent 60%), radial-gradient(28rem 16rem at 55% 112%, rgba(245,158,11,.12), transparent 60%)",
          }}
        />
      </div>

      {/* Barra fija con salida a la vitrina y al panel */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href={`/${slug}`} className="flex min-w-0 items-center gap-3">
            {estudio.logo_url ? (
              <Image
                src={estudio.logo_url}
                alt={`Logo ${estudio.nombre}`}
                width={96}
                height={40}
                className="h-9 w-auto object-contain"
                unoptimized
              />
            ) : (
              <span
                className="vt-display truncate text-xl font-bold"
                style={{ color: "var(--studio)" }}
              >
                {estudio.nombre}
              </span>
            )}
            <span className="hidden text-sm font-medium text-[#8A7D84] sm:inline">
              · Plan Esencial
            </span>
          </Link>
          <nav className="flex shrink-0 items-center gap-2">
            <Link
              href={`/${slug}`}
              className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-[#3A3440] transition hover:border-[#EC4899] hover:text-[#EC4899]"
            >
              ← Mi vitrina
            </Link>
            <Link
              href={`/${slug}/admin/login`}
              className="rounded-full bg-gradient-to-r from-[#EC4899] to-[#A855F7] px-4 py-2 text-sm font-bold text-white shadow-lg shadow-[#EC4899]/30 transition hover:brightness-110"
            >
              Entrar al panel
            </Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 pb-20 pt-12 md:pt-16">
        {/* Encabezado */}
        <div className="vt-in text-center">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#EC4899]">
            TurnosPro · Plan Esencial
          </p>
          <h1 className="vt-display mt-3 text-balance text-5xl font-black tracking-tight md:text-6xl">
            {estudio.nombre}
          </h1>
          <div
            className="mx-auto mt-4 h-1.5 w-24 rounded-full"
            style={{
              background: "linear-gradient(90deg,var(--studio),var(--studio2))",
            }}
          />
        </div>

        {/* Éxito de pago: salida directa al panel */}
        {aviso === "ok" && (
          <section className="vt-in mt-10 rounded-3xl border border-emerald-500/25 bg-white p-8 text-center shadow-xl shadow-emerald-500/10">
            <svg viewBox="0 0 56 56" className="mx-auto h-16 w-16" aria-hidden>
              <circle
                className="vt-check-circle"
                cx="28"
                cy="28"
                r="26"
                fill="none"
                stroke="#10B981"
                strokeWidth="3"
              />
              <path
                className="vt-check-mark"
                fill="none"
                stroke="#10B981"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16 29l8 8 16-17"
              />
            </svg>
            <h2 className="vt-display mt-4 text-3xl font-bold">
              ¡Listo! Tu pago se acreditó
            </h2>
            <p className="mt-2 text-[#6B5F66]">
              Tu acceso quedó activo hasta el{" "}
              <strong className="text-[#2A2126]">
                {hasta ? hasta.toLocaleDateString("es-AR") : "—"}
              </strong>
              . Ya podés volver a trabajar.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href={`/${slug}/admin/login`}
                className="vt-cta rounded-full bg-gradient-to-r from-[#EC4899] via-[#A855F7] to-[#EC4899] px-8 py-4 font-bold text-white shadow-lg shadow-[#EC4899]/30 transition hover:brightness-110"
              >
                Entrar a mi panel →
              </Link>
              <Link
                href={`/${slug}`}
                className="rounded-full border border-black/10 bg-white px-8 py-4 font-semibold text-[#3A3440] transition hover:border-[#EC4899] hover:text-[#EC4899]"
              >
                Ver mi vitrina
              </Link>
            </div>
          </section>
        )}

        {/* Tarjeta de plan */}
        <section
          className="vt-in mt-10 rounded-3xl border border-black/5 bg-white p-8 shadow-xl shadow-[#EC4899]/10 md:p-10"
          style={{ animationDelay: "120ms" }}
        >
          {estado === "activa" && aviso !== "ok" && (
            <p className="mb-6 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-500/25">
              ✅ Suscripción activa hasta el{" "}
              {hasta!.toLocaleDateString("es-AR")}. Renovar suma 30 días más
              desde esa fecha.
            </p>
          )}
          {estado === "prueba" && (
            <p className="mb-6 rounded-xl bg-[#EC4899]/10 px-4 py-3 text-sm font-semibold text-[#BE185D] ring-1 ring-[#EC4899]/25">
              🎁 Prueba gratis hasta el {hasta!.toLocaleDateString("es-AR")}.
              Suscribite ahora y no pierdas tu agenda.
            </p>
          )}
          {estado === "vencida" && (
            <p className="mb-6 rounded-xl bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-700 ring-1 ring-rose-500/25">
              🔒 Tu acceso venció. Pagá la suscripción para reactivar tu panel
              al instante.
            </p>
          )}
          {estado === "sin_plan" && (
            <p className="mb-6 rounded-xl bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-700 ring-1 ring-amber-500/25">
              🧾 Tu estudio es de la primera generación y todavía no tiene
              suscripción cargada. Activá tu plan para empezar a correr los 30
              días.
            </p>
          )}

          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8A7D84]">
                Plan Esencial
              </p>
              <p className="mt-1 text-5xl font-extrabold tracking-tight">
                ${precio.toLocaleString("es-AR")}
                <span className="ml-1 text-base font-medium text-[#6B5F66]">
                  / 30 días
                </span>
              </p>
            </div>
            {hasta && (
              <div className="min-w-[220px] flex-1 sm:max-w-xs">
                <div className="flex items-baseline justify-between text-xs font-semibold text-[#6B5F66]">
                  <span>
                    {estado === "prueba"
                      ? "Días de prueba"
                      : "Días de este ciclo"}
                  </span>
                  <span style={{ color: meterColor }}>{dias} restantes</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/5">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, background: meterColor }}
                  />
                </div>
              </div>
            )}
          </div>

          <ul className="mt-8 grid gap-3 text-sm text-[#3A3440] sm:grid-cols-2">
            {[
              "Reservas ilimitadas y agenda online 24/7",
              "Cobro de seña con MercadoPago en tu cuenta",
              "Tu vitrina con tu logo y tus fotos",
              "Recordatorios y notificaciones automáticas",
              "Campañas y combos para vender más",
              "Soporte por WhatsApp",
            ].map((t) => (
              <li
                key={t}
                className="flex items-center gap-3 rounded-xl bg-[#FBF7F4] px-4 py-3"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EC4899]/10 text-xs text-[#EC4899]">
                  ✓
                </span>
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <PagarClient slug={slug} estado={estado} aviso={aviso} />
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {[
              "🔒 Pago seguro con MercadoPago",
              "⚡ Activación automática",
              "📄 Sin contratos ni permanencia",
            ].map((t) => (
              <span
                key={t}
                className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#6B5F66] ring-1 ring-black/5"
              >
                {t}
              </span>
            ))}
          </div>
        </section>

        {/* Salidas al pie */}
        <footer
          className="vt-in mt-10 flex flex-col items-center justify-between gap-3 text-sm text-[#8A7D84] sm:flex-row"
          style={{ animationDelay: "220ms" }}
        >
          <Link
            href={`/${slug}`}
            className="font-semibold transition hover:text-[#EC4899]"
          >
            ← Volver a la vitrina de {estudio.nombre}
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href={`/${slug}/admin/login`}
              className="font-semibold transition hover:text-[#EC4899]"
            >
              Entrar al panel
            </Link>
            <Link
              href="/plataforma"
              className="transition hover:text-[#3A3440]"
            >
              Conocer TurnosPro
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
