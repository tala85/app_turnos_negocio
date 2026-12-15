import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import ReservaForm from "@/components/ReservaForm";

export const dynamic = "force-dynamic";

const YEAR = new Date().getFullYear();

// Cliente público para lecturas
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

// Generar rutas estáticas
export async function generateStaticParams() {
  try {
    const { data: estudios } = await supabase.from("estudios").select("slug");
    return estudios?.map((e) => ({ estudio: e.slug })) ?? [];
  } catch {
    return [];
  }
}

export const dynamicParams = true;

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,900&family=Inter:wght@400;500;600;700;800&display=swap');
.vt-font{font-family:'Inter',ui-sans-serif,system-ui,sans-serif;font-feature-settings:'cv02','cv03','cv04','tnum';}
.vt-display{font-family:'Fraunces',Georgia,'Times New Roman',serif;}
html{scroll-behavior:smooth}
::selection{background:color-mix(in srgb,var(--p) 30%,transparent)}
:focus-visible{outline:2px solid var(--p);outline-offset:2px;border-radius:8px}
html::-webkit-scrollbar{width:10px}
html::-webkit-scrollbar-track{background:#FBF7F4}
html::-webkit-scrollbar-thumb{background:color-mix(in srgb,var(--p) 55%,#fff);border-radius:99px}
html::-webkit-scrollbar-thumb:hover{background:var(--p)}
html{scrollbar-color:color-mix(in srgb,var(--p) 55%,#fff) #FBF7F4}
@keyframes vtIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.vt-in{animation:vtIn .55s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.vt-in{animation:none}}
`;

export default async function ReservarPage({
  params,
}: {
  params: Promise<{ estudio: string }>;
}) {
  const { estudio: slug } = await params;

  const { data: estudio } = await supabase
    .from("estudios")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!estudio) notFound();

  const [{ data: servicios }, { data: combos }] = await Promise.all([
    supabase
      .from("servicios")
      .select("*")
      .eq("estudio_id", estudio.id)
      .eq("activo", true)
      .order("orden"),
    supabase
      .from("combos")
      .select("*, combo_servicios(servicio_id)")
      .eq("estudio_id", estudio.id)
      .eq("activo", true),
  ]);

  const vars = {
    "--p": estudio.color_primario,
    "--s": estudio.color_secundario,
    backgroundColor: `color-mix(in srgb, ${estudio.color_fondo} 6%, #FBF7F4)`,
  } as CSSProperties;

  return (
    <main className="vt-font relative min-h-screen text-[#2A2126]" style={vars}>
      <style>{CSS}</style>

      {/* Ambiente cálido en capas */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(40rem 22rem at 90% -10%, color-mix(in srgb,var(--p) 14%,transparent), transparent 62%), radial-gradient(32rem 20rem at -10% 30%, color-mix(in srgb,var(--s) 12%,transparent), transparent 60%), radial-gradient(24rem 14rem at 50% 110%, rgba(245,158,11,.10), transparent 60%)",
        }}
      />

      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/85 shadow-sm backdrop-blur-md">
        <div className="mx-auto grid max-w-6xl grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3">
          <div className="justify-self-start">
            <Link
              href={`/${slug}`}
              className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium text-[#3A3440] shadow-sm transition-all hover:-translate-x-0.5 hover:border-[color:var(--p)] hover:text-[color:var(--p)] hover:shadow-md"
            >
              <span aria-hidden>←</span>
              <span className="hidden sm:inline">Volver al inicio</span>
              <span className="sm:hidden">Inicio</span>
            </Link>
          </div>

          <div className="flex min-w-0 items-baseline justify-center gap-3">
            <h1
              className="vt-display truncate text-2xl font-black tracking-tight md:text-4xl"
              style={{ color: "var(--p)" }}
            >
              {estudio.nombre}
            </h1>
            {estudio.slogan && (
              <p className="hidden truncate text-sm text-[#8A7D84] sm:block md:text-base">
                {estudio.slogan}
              </p>
            )}
          </div>

          <div className="justify-self-end">
            {estudio.logo_url ? (
              <Image
                src={estudio.logo_url}
                alt={`Logo de ${estudio.nombre}`}
                width={160}
                height={56}
                className="h-11 w-auto object-contain md:h-14"
                unoptimized
              />
            ) : (
              <span
                className="text-lg font-extrabold"
                style={{ color: "var(--p)" }}
              >
                💅
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Franja de confianza */}
      <div className="vt-in mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2 px-4 pt-6">
        {[
          "🕒 Horarios en vivo",
          "💳 Seña segura con MercadoPago",
          "📱 Confirmación por WhatsApp",
        ].map((t, i) => (
          <span
            key={t}
            className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#6B5F66] shadow-sm ring-1 ring-black/5"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            {t}
          </span>
        ))}
      </div>

      {/* Formulario de reserva */}
      <div
        className="vt-in mx-auto max-w-6xl px-4 pb-16 pt-6 md:pt-8"
        style={{ animationDelay: "120ms" }}
      >
        <ReservaForm
          estudioId={estudio.id}
          servicios={servicios || []}
          combos={combos || []}
          colores={{
            primario: estudio.color_primario,
            secundario: estudio.color_secundario,
            fondo: estudio.color_fondo,
          }}
        />
      </div>

      {/* Pie cálido */}
      <footer className="border-t border-black/5 bg-white/70 py-8 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-center text-xs text-[#8A7D84] sm:flex-row sm:text-left">
          <p>
            © {YEAR} {estudio.nombre}. Reservá tranquila: tu lugar queda
            asegurado al confirmar.
          </p>
          <div className="flex items-center gap-4">
            {estudio.whatsapp && (
              <a
                href={`https://wa.me/54${estudio.whatsapp}?text=Hola!%20Tengo%20una%20consulta%20sobre%20mi%20reserva`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-green-600 transition hover:text-green-700"
              >
                💬 ¿Dudas? WhatsApp
              </a>
            )}
            <Link
              href="/plataforma"
              className="transition hover:text-[#3A3440]"
            >
              Hecho con TurnosPro
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
