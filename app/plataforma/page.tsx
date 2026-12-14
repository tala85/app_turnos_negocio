// app/plataforma/page.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";

const YEAR = new Date().getFullYear();

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
.tp-font{font-family:'Inter',ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-feature-settings:'cv02','cv03','cv04','tnum';}
html{scroll-behavior:smooth}
section[id]{scroll-margin-top:96px}
::selection{background:rgba(236,72,153,.25);color:#17141A}
:focus-visible{outline:2px solid #EC4899;outline-offset:2px;border-radius:8px}
html::-webkit-scrollbar{width:10px}
html::-webkit-scrollbar-track{background:#FAF7F5}
html::-webkit-scrollbar-thumb{background:#E7C9D8;border-radius:99px}
html::-webkit-scrollbar-thumb:hover{background:#EC4899}
html{scrollbar-color:#EC4899 #FAF7F5}
[data-reveal]{opacity:0;transform:translateY(18px);transition:opacity .6s cubic-bezier(.2,.8,.2,1),transform .6s cubic-bezier(.2,.8,.2,1)}
[data-reveal].rev-in{opacity:1;transform:none}
@keyframes tpFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
.tp-float-a{animation:tpFloat 6s ease-in-out infinite}
.tp-float-b{animation:tpFloat 7.5s ease-in-out infinite reverse}
@keyframes tpPing{75%,100%{transform:scale(2.2);opacity:0}}
.tp-ping{animation:tpPing 1.6s cubic-bezier(0,0,.2,1) infinite}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  [data-reveal]{opacity:1;transform:none;transition:none}
  .tp-float-a,.tp-float-b,.tp-ping{animation:none}
}
`;

const PASOS = [
  {
    n: "1",
    t: "Creá tu cuenta",
    d: "Elegí el nombre de tu estudio y una contraseña. Tu link único se genera al instante.",
  },
  {
    n: "2",
    t: "Cargá tus servicios",
    d: "Agregá tus tratamientos, precios y duración. Configurá tus horarios de atención.",
  },
  {
    n: "3",
    t: "Compartí tu link",
    d: "Pegalo en Instagram, WhatsApp o Facebook. Tus clientas reservan y pagan la seña solas.",
  },
];

const FEATURES = [
  {
    i: "📅",
    t: "Reservas 24/7",
    d: "Tus clientas eligen servicio, día y horario desde el celular, sin llamarte ni escribirte.",
  },
  {
    i: "💳",
    t: "Seña con MercadoPago",
    d: "Asegurá el turno cobrando una seña online. Menos ausencias, más ingresos garantizados.",
  },
  {
    i: "🔔",
    t: "Recordatorios auto",
    d: "Notificaciones push y WhatsApp automáticos para que nadie olvide su turno.",
  },
  {
    i: "📢",
    t: "Promos y jornadas",
    d: "Creá campañas con días puntuales (ej: 20% off los martes) y banners en tu página.",
  },
  {
    i: "🎨",
    t: "Tu marca, tu estilo",
    d: "Logo, colores y datos de contacto personalizados. Se ve como tuyo, porque es tuyo.",
  },
  {
    i: "📊",
    t: "Panel de control",
    d: "Reservas del día, ingresos, estadísticas de clicks y actividad reciente en tiempo real.",
  },
];

const TESTIMONIOS = [
  {
    q: "Dejé de contestar WhatsApp a las 11 de la noche. Ahora la agenda se llena sola y yo solo atiendo.",
    n: "Sara C.",
    e: "SoRo Estética",
    ini: "SC",
  },
  {
    q: "La seña online me bajó las ausencias a casi cero. Las clientas llegan porque ya pagaron.",
    n: "Romina P.",
    e: "Romyser",
    ini: "RP",
  },
  {
    q: "Lo configuré en una tarde sin saber nada de tecnología. Mi link quedó hermoso con mi logo.",
    n: "Laura M.",
    e: "Estética Lumière",
    ini: "LM",
  },
];

const FAQS = [
  {
    q: "¿Necesito saber de tecnología?",
    a: "No. Creás tu cuenta, cargás tus servicios con nombre y precio, y compartís tu link. Todo desde el celular o la computadora, sin instalaciones.",
  },
  {
    q: "¿Cómo cobro la seña?",
    a: "Con MercadoPago. Tus clientas pagan la seña al reservar y el dinero entra directo a tu cuenta. Vos definís el porcentaje desde tu panel.",
  },
  {
    q: "¿Qué pasa si una clienta no puede venir?",
    a: "Podés cancelar o reprogramar desde el panel y el horario se libera solo. Con la seña online, las ausencias sin aviso bajan muchísimo.",
  },
  {
    q: "¿Cuánto cuesta?",
    a: "Empezás con 30 días de prueba gratis, sin tarjeta. Después, un plan mensual simple y transparente, sin contratos ni costos ocultos.",
  },
];

const NAV = [
  { href: "#como", label: "Cómo funciona" },
  { href: "#features", label: "Funciones" },
  { href: "#vitrina", label: "Tu vitrina" },
  { href: "#precios", label: "Precios" },
  { href: "#faq", label: "Preguntas" },
];

export default function PlataformaPage() {
  const [menu, setMenu] = useState(false);
  const [faq, setFaq] = useState<number | null>(0);
  const [scrolled, setScrolled] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => setScrolled(!e.isIntersecting),
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const els = Array.from(document.querySelectorAll("[data-reveal]"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("rev-in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="tp-font min-h-screen bg-[#FAF7F5] text-[#17141A]">
      <style>{CSS}</style>
      <div ref={sentinel} aria-hidden className="absolute top-0 h-1 w-full" />

      {/* NAVBAR */}
      <nav
        aria-label="Principal"
        className={`fixed top-0 z-50 w-full backdrop-blur-md transition-all duration-300 ${
          scrolled
            ? "border-b border-[#EFE7E2] bg-white/85 shadow-[0_8px_30px_-18px_rgba(23,20,26,0.25)]"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo size="lg" />
          <div className="hidden items-center gap-6 lg:flex">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="text-sm font-medium text-[#6B6470] transition hover:text-[#EC4899]"
              >
                {n.label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden text-sm font-medium text-[#6B6470] transition hover:text-[#EC4899] sm:block"
            >
              Ingresar
            </Link>
            <Link
              href="/registro"
              className="rounded-full bg-gradient-to-r from-[#EC4899] to-[#A855F7] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_-10px_rgba(236,72,153,0.8)] transition hover:brightness-110 active:scale-[0.98]"
            >
              Crear mi estudio
            </Link>
            <button
              aria-label="Abrir menú"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#EFE7E2] bg-white text-lg lg:hidden"
            >
              {menu ? "✕" : "☰"}
            </button>
          </div>
        </div>
        {menu && (
          <div className="border-t border-[#EFE7E2] bg-white px-6 py-4 lg:hidden">
            <div className="flex flex-col gap-3">
              {NAV.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  onClick={() => setMenu(false)}
                  className="text-sm font-medium text-[#3A3440]"
                >
                  {n.label}
                </a>
              ))}
              <Link
                href="/login"
                onClick={() => setMenu(false)}
                className="text-sm font-semibold text-[#EC4899]"
              >
                Ingresar
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* HERO */}
      <header className="relative overflow-hidden pb-20 pt-32 sm:pt-40">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(48rem 26rem at 80% -10%, rgba(236,72,153,.12), transparent 60%), radial-gradient(40rem 22rem at 0% 30%, rgba(168,85,247,.10), transparent 60%), radial-gradient(30rem 18rem at 50% 110%, rgba(251,191,36,.10), transparent 60%)",
          }}
        />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <span className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#F6D3E4] bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#EC4899]">
              <span className="relative flex h-2 w-2">
                <span className="tp-ping absolute inline-flex h-full w-full rounded-full bg-[#EC4899] opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#EC4899]" />
              </span>
              Nuevo: recordatorios automáticos por WhatsApp
            </span>

            <h1 className="mb-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-[4.2rem]">
              Tus clientas reservan solas.
              <br />
              <span className="bg-gradient-to-r from-[#A855F7] to-[#EC4899] bg-clip-text text-transparent">
                Vos, te dedicás a atenderlas.
              </span>
            </h1>

            <p className="mb-9 max-w-xl text-lg leading-relaxed text-[#6B6470] sm:text-xl">
              Tu propia página de reservas con tu marca, cobro de seña online
              con MercadoPago y un panel de control simple. Olvidate de los
              &ldquo;no-shows&rdquo; para siempre.
            </p>

            <div className="mb-10 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/registro"
                className="group flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#EC4899] to-[#A855F7] px-8 py-4 font-semibold text-white shadow-[0_16px_40px_-16px_rgba(236,72,153,0.9)] transition hover:brightness-110 active:scale-[0.98]"
              >
                🚀 Crear mi estudio gratis
                <span className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
              <Link
                href="/estudio-demo/reservar"
                className="flex items-center justify-center gap-2 rounded-full border border-[#E7DED8] bg-white px-8 py-4 font-semibold text-[#3A3440] transition hover:border-[#EC4899] hover:text-[#EC4899]"
              >
                <span>👁️</span> Ver demo en vivo
              </Link>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex -space-x-2">
                {["SC", "RP", "LM"].map((ini, i) => (
                  <span
                    key={ini}
                    className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#FAF7F5] text-xs font-bold text-white"
                    style={{ background: ["#EC4899", "#A855F7", "#F59E0B"][i] }}
                  >
                    {ini}
                  </span>
                ))}
              </div>
              <p className="text-sm text-[#6B6470]">
                Estudios de Posadas y alrededores ya automatizan sus reservas.
              </p>
            </div>
          </div>

          {/* Mockup del panel nuevo + tarjetas flotantes */}
          <div className="relative" data-reveal>
            <div className="tp-float-a absolute -left-4 -top-6 z-10 rounded-xl border border-[#EFE7E2] bg-white px-4 py-3 shadow-xl">
              <p className="text-xs font-semibold text-[#6B6470]">
                💳 Seña cobrada
              </p>
              <p className="text-sm font-extrabold text-[#17141A]">
                $9.000 · MercadoPago
              </p>
            </div>
            <div className="tp-float-b absolute -bottom-6 -right-2 z-10 rounded-xl border border-[#EFE7E2] bg-white px-4 py-3 shadow-xl">
              <p className="text-xs font-semibold text-[#6B6470]">
                🔔 Nueva reserva
              </p>
              <p className="text-sm font-extrabold text-[#17141A]">
                Sara C. · Masaje · 17:00
              </p>
            </div>

            <div className="rotate-1 rounded-2xl border border-[#262B33] bg-[#0F1115] p-2 shadow-[0_40px_80px_-30px_rgba(23,20,26,0.55)] transition-transform duration-500 hover:rotate-0 sm:p-3">
              <div className="flex aspect-[16/10] overflow-hidden rounded-xl bg-[#0F1115]">
                <div className="flex w-12 flex-col gap-2 border-r border-[#262B33] bg-[#12151B] p-2 sm:w-14 sm:p-3">
                  <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#EC4899] to-[#A855F7] text-xs font-bold text-white">
                    T
                  </div>
                  {["📊", "📋", "🕒", "💅"].map((ic, i) => (
                    <div
                      key={ic}
                      className={`flex h-8 items-center justify-center rounded-lg text-sm ${
                        i === 1
                          ? "bg-[#EC4899]/20 ring-1 ring-[#EC4899]/40"
                          : "opacity-50"
                      }`}
                    >
                      {ic}
                    </div>
                  ))}
                </div>
                <div className="flex-1 p-3 sm:p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-bold text-[#F5F6F7] sm:text-sm">
                        Panel de Administración
                      </p>
                      <p className="text-[9px] text-[#9AA3AD] sm:text-[11px]">
                        Gestión de reservas y turnos
                      </p>
                    </div>
                    <span className="h-6 w-6 rounded-lg bg-amber-400/20" />
                  </div>
                  <div className="mb-3 grid grid-cols-4 gap-2">
                    {[
                      { l: "Reservas hoy", v: "12", c: "#EC4899" },
                      { l: "Ingresos", v: "$45.000", c: "#8B5CF6" },
                      { l: "Confirmadas", v: "8", c: "#34D399" },
                      { l: "Tasa", v: "67%", c: "#38BDF8" },
                    ].map((k) => (
                      <div
                        key={k.l}
                        className="rounded-lg border border-[#262B33] bg-[#1A1D23] p-2"
                      >
                        <p className="text-[8px] uppercase tracking-wider text-[#9AA3AD] sm:text-[9px]">
                          {k.l}
                        </p>
                        <p className="text-[11px] font-extrabold text-[#F5F6F7] sm:text-base">
                          {k.v}
                        </p>
                        <div
                          className="mt-1 h-0.5 rounded-full"
                          style={{ background: k.c }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="rounded-lg border border-[#262B33] bg-[#1A1D23] p-2 sm:p-3">
                    <p className="mb-2 text-[9px] font-semibold text-[#34D399] sm:text-[11px]">
                      ✅ Confirmadas · 8
                    </p>
                    {[
                      ["Sara conor", "$30.000"],
                      ["jose saldivar", "$53.000"],
                      ["Perla Drean", "$13.000"],
                    ].map(([n, t]) => (
                      <div
                        key={n}
                        className="flex items-center justify-between border-b border-[#262B33] py-1.5 last:border-0"
                      >
                        <span className="flex items-center gap-2">
                          <span className="h-5 w-5 rounded-full bg-[#262B33]" />
                          <span className="text-[9px] text-[#F5F6F7] sm:text-[11px]">
                            {n}
                          </span>
                        </span>
                        <span className="text-[9px] font-semibold text-[#F5F6F7] sm:text-[11px]">
                          {t}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* CÓMO FUNCIONA */}
      <section id="como" className="border-y border-[#EFE7E2] bg-white py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-14 text-center" data-reveal>
            <h2 className="mb-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Tu estudio online en 3 pasos
            </h2>
            <p className="mx-auto max-w-2xl text-[#6B6470]">
              Sin conocimientos técnicos. Sin instalaciones. Solo tu celular o
              computadora.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {PASOS.map((p, i) => (
              <div
                key={p.n}
                data-reveal
                style={{ transitionDelay: `${i * 90}ms` }}
                className="relative rounded-2xl border border-[#EFE7E2] bg-[#FAF7F5] p-8 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#EC4899]/10"
              >
                <span className="absolute -top-4 left-8 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#A855F7] to-[#EC4899] text-sm font-bold text-white shadow-lg shadow-[#EC4899]/30">
                  {p.n}
                </span>
                <h3 className="mb-3 mt-2 text-xl font-bold">{p.t}</h3>
                <p className="leading-relaxed text-[#6B6470]">{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-14 text-center" data-reveal>
            <h2 className="mb-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Todo lo que tu estudio necesita
            </h2>
            <p className="mx-auto max-w-2xl text-[#6B6470]">
              Dejá de usar planillas de Excel y agendas de papel. Profesionalizá
              tu gestión hoy.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <div
                key={f.t}
                data-reveal
                style={{ transitionDelay: `${(i % 3) * 90}ms` }}
                className="group rounded-2xl border border-[#EFE7E2] bg-white p-6 transition hover:-translate-y-1 hover:border-[#F6D3E4] hover:shadow-xl hover:shadow-[#EC4899]/10"
              >
                <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EC4899]/10 text-2xl ring-1 ring-[#EC4899]/20 transition group-hover:scale-110">
                  {f.i}
                </span>
                <h3 className="mb-2 text-lg font-bold">{f.t}</h3>
                <p className="text-sm leading-relaxed text-[#6B6470]">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VITRINA (cálida, para la clienta) */}
      <section
        id="vitrina"
        className="border-y border-[#EFE7E2] bg-white py-24"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-2">
          <div data-reveal>
            <span className="mb-4 inline-block rounded-full bg-[#F59E0B]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#B45309] ring-1 ring-[#F59E0B]/25">
              Para tus clientas
            </span>
            <h2 className="mb-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Una vitrina cálida que enamora a quien reserva
            </h2>
            <p className="mb-6 leading-relaxed text-[#6B6470]">
              Tu página pública es distinta de tu panel: clara, amable y pensada
              para la clienta. Elige servicio, día y horario en tres toques, con
              tu logo y tus colores. Mientras tu herramienta de trabajo es seria
              y oscura, tu vitrina es un lugar agradable para visitar.
            </p>
            <ul className="space-y-3 text-sm text-[#3A3440]">
              {[
                "Calendario que solo muestra horarios realmente libres",
                "Resumen claro con seña y duración",
                "Confirmación por WhatsApp al instante",
              ].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EC4899]/10 text-xs text-[#EC4899]">
                    ✓
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div
            data-reveal
            className="rounded-2xl border border-[#F0E4DC] bg-gradient-to-br from-[#FFF7F2] to-[#FDF2F8] p-6 shadow-xl shadow-[#EC4899]/10"
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="font-extrabold text-[#EC4899]">
                SoRo · Un sueño hecho realidad
              </p>
              <span className="h-8 w-8 rounded-full bg-white ring-1 ring-[#F0E4DC]" />
            </div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B6470]">
              Elegí el día
            </p>
            <div className="mb-4 grid grid-cols-7 gap-1 text-center text-xs">
              {["D", "L", "M", "M", "J", "V", "S"].map((d, i) => (
                <span key={i} className="py-1 text-[#9AA3AD]">
                  {d}
                </span>
              ))}
              {[14, 15, 16, 17, 18, 19, 20].map((d) => (
                <span
                  key={d}
                  className={`rounded-lg py-2 font-semibold ${
                    d === 17
                      ? "bg-gradient-to-br from-[#EC4899] to-[#A855F7] text-white shadow"
                      : "bg-white text-[#3A3440] ring-1 ring-[#F0E4DC]"
                  }`}
                >
                  {d}
                </span>
              ))}
            </div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B6470]">
              Horarios libres
            </p>
            <div className="mb-4 grid grid-cols-3 gap-2 text-center text-xs font-semibold">
              {["9:00", "9:30", "10:00"].map((h, i) => (
                <span
                  key={h}
                  className={`rounded-lg py-2 ${i === 1 ? "bg-[#EC4899] text-white shadow" : "bg-white text-[#3A3440] ring-1 ring-[#F0E4DC]"}`}
                >
                  {h}
                </span>
              ))}
            </div>
            <div className="rounded-xl bg-white p-3 ring-1 ring-[#F0E4DC]">
              <div className="flex justify-between text-xs text-[#6B6470]">
                <span>Masaje reductor</span>
                <span>$20.000</span>
              </div>
              <div className="mt-1 flex justify-between text-sm font-extrabold">
                <span>Seña (30%)</span>
                <span className="text-[#EC4899]">$6.000</span>
              </div>
            </div>
            <button className="mt-4 w-full rounded-full bg-gradient-to-r from-[#EC4899] to-[#A855F7] py-3 text-sm font-bold text-white shadow-lg shadow-[#EC4899]/30">
              Pagar seña $6.000
            </button>
          </div>
        </div>
      </section>

      {/* TESTIMONIOS */}
      <section className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-14 text-center" data-reveal>
            <h2 className="mb-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Estudios que ya respiran tranquilos
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {TESTIMONIOS.map((t, i) => (
              <figure
                key={t.n}
                data-reveal
                style={{ transitionDelay: `${i * 90}ms` }}
                className="flex flex-col justify-between rounded-2xl border border-[#EFE7E2] bg-white p-6 shadow-sm"
              >
                <blockquote className="mb-6 leading-relaxed text-[#3A3440]">
                  &ldquo;{t.q}&rdquo;
                </blockquote>
                <figcaption className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#A855F7] to-[#EC4899] text-sm font-bold text-white">
                    {t.ini}
                  </span>
                  <span>
                    <span className="block text-sm font-bold">{t.n}</span>
                    <span className="block text-xs text-[#6B6470]">{t.e}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* PRECIOS */}
      <section
        id="precios"
        className="border-y border-[#EFE7E2] bg-white py-24"
      >
        <div className="mx-auto max-w-3xl px-6 text-center">
          <div data-reveal>
            <h2 className="mb-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Un plan simple y transparente
            </h2>
            <p className="mb-12 text-[#6B6470]">
              Sin costos ocultos. Sin contratos. Empezá gratis y escalá cuando
              quieras.
            </p>
          </div>
          <div
            data-reveal
            className="relative overflow-hidden rounded-3xl border border-[#EFE7E2] bg-[#FAF7F5] p-8 shadow-xl shadow-[#EC4899]/10 sm:p-12"
          >
            <span className="absolute right-0 top-0 rounded-bl-xl bg-gradient-to-r from-[#EC4899] to-[#A855F7] px-4 py-1.5 text-xs font-bold text-white">
              30 DÍAS GRATIS
            </span>
            <h3 className="mb-2 text-2xl font-extrabold">Plan Esencial</h3>
            <div className="mb-2 flex items-baseline justify-center gap-1">
              <span className="text-5xl font-extrabold">$0</span>
              <span className="font-medium text-[#6B6470]">/ hoy</span>
            </div>
            <p className="mb-6 text-sm font-semibold text-[#6B6470]">
              Después de la prueba: $
              {Number(
                process.env.NEXT_PUBLIC_PRECIO_PLAN_MENSUAL || 15000,
              ).toLocaleString("es-AR")}
              /mes · sin contratos
            </p>
            <ul className="mx-auto mb-8 max-w-sm space-y-4 text-left">
              {[
                "Reservas ilimitadas",
                "Cobro de seña con MercadoPago",
                "Página personalizada con tu logo",
                "Recordatorios automáticos",
                "Soporte por WhatsApp",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 text-[#3A3440]"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EC4899]/10 text-xs text-[#EC4899]">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/registro"
              className="mx-auto block w-full rounded-full bg-gradient-to-r from-[#EC4899] to-[#A855F7] px-8 py-4 font-semibold text-white shadow-lg shadow-[#EC4899]/30 transition hover:brightness-110 sm:w-auto"
            >
              Empezar ahora — es gratis
            </Link>
            <Link
              href="/login"
              className="mt-4 block text-sm font-semibold text-[#EC4899] hover:underline"
            >
              Ya tengo estudio → gestionar mi plan
            </Link>
            <p className="mt-2 text-xs text-[#9AA3AD]">
              No requiere tarjeta de crédito. Después de la prueba, un plan
              mensual simple, sin contratos.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24">
        <div className="mx-auto max-w-3xl px-6">
          <h2
            className="mb-10 text-center text-3xl font-extrabold tracking-tight sm:text-4xl"
            data-reveal
          >
            Preguntas frecuentes
          </h2>
          <div className="space-y-3">
            {FAQS.map((f, i) => (
              <div
                key={f.q}
                data-reveal
                className="overflow-hidden rounded-2xl border border-[#EFE7E2] bg-white"
              >
                <button
                  aria-expanded={faq === i}
                  onClick={() => setFaq(faq === i ? null : i)}
                  className="flex w-full items-center justify-between px-6 py-5 text-left font-semibold"
                >
                  {f.q}
                  <span
                    className={`text-[#EC4899] transition-transform duration-300 ${faq === i ? "rotate-45" : ""}`}
                  >
                    ＋
                  </span>
                </button>
                <div
                  className={`grid transition-all duration-300 ${faq === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                >
                  <div className="overflow-hidden">
                    <p className="px-6 pb-5 text-sm leading-relaxed text-[#6B6470]">
                      {f.a}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="pb-24">
        <div className="mx-auto max-w-5xl px-6">
          <div
            data-reveal
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#A855F7] to-[#EC4899] px-8 py-16 text-center text-white shadow-2xl shadow-[#EC4899]/30 sm:px-16 sm:py-20"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(30rem 16rem at 20% 0%, rgba(255,255,255,.18), transparent 60%), radial-gradient(24rem 14rem at 90% 100%, rgba(255,255,255,.12), transparent 60%)",
              }}
            />
            <div className="relative">
              <h2 className="mb-6 text-3xl font-extrabold tracking-tight sm:text-5xl">
                Tu agenda llena, tu mente tranquila.
              </h2>
              <p className="mx-auto mb-10 max-w-2xl text-lg text-white/85">
                Unite a los estudios de belleza que ya automatizaron sus
                reservas. Configurarlo toma menos de 5 minutos.
              </p>
              <Link
                href="/registro"
                className="inline-block rounded-full bg-white px-10 py-4 font-bold text-[#EC4899] shadow-xl transition hover:scale-105 hover:bg-[#FFF1F7]"
              >
                Crear mi estudio gratis ahora
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#EFE7E2] bg-white py-12">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-6 flex flex-col items-center justify-between gap-6 md:flex-row">
            <Logo size="lg" />
            <p className="text-center text-sm text-[#6B6470] md:text-right">
              © {YEAR} TurnosPro. Sistema de reservas para estudios de belleza.
              <br />
              Hecho con ❤️ en Posadas, Misiones, Argentina.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-[#EFE7E2] pt-6 text-xs text-[#6B6470]">
            <Link href="/politica" className="transition hover:text-[#17141A]">
              Política de Privacidad
            </Link>
            <Link href="/terminos" className="transition hover:text-[#17141A]">
              Términos y Condiciones
            </Link>
            <Link href="/contacto" className="transition hover:text-[#17141A]">
              Desarrollador
            </Link>
            <Link
              href="/super-admin/login"
              className="transition hover:text-[#17141A]"
              title="Acceso operadores"
            >
              🔒
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
