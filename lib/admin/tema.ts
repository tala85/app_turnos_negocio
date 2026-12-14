import { useModoOscuro } from "@/hooks/useModoOscuro";

export type Tema = {
  oscuro: boolean;
  listo: boolean;
  alternar: () => void;
  bg: string;
  tarjeta: string;
  borde: string;
  texto: string;
  texto2: string;
  suave: string;
  divisor: string;
  filaHover: string;
  input: string;
  btnPrimario: string;
  btnNeutro: string;
  badge: (activo: boolean) => string;
};

/**
 * Sistema de diseño TurnosPro · v2
 * Un solo idioma visual para TODO el panel:
 * grafito profundo + un acento magenta de marca, superficies elevadas,
 * radios 12/8, ritmo de espaciado en múltiplos de 8 y tipografía Inter.
 */
export function useTema(): Tema {
  const { modoOscuro, setModoOscuro, listo } = useModoOscuro();
  const o = modoOscuro;

  return {
    oscuro: o,
    listo,
    alternar: () => setModoOscuro(!o),

    bg: o ? "bg-[#0F1115]" : "bg-[#F6F7F9]",
    tarjeta: o
      ? "bg-[#1A1D23] shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset,0_8px_24px_-12px_rgba(0,0,0,0.6)]"
      : "bg-white shadow-[0_1px_2px_rgba(16,20,26,0.06),0_8px_24px_-16px_rgba(16,20,26,0.18)]",
    borde: o ? "border-[#262B33]" : "border-[#E5E8EE]",
    texto: o ? "text-[#F5F6F7]" : "text-[#12141A]",
    texto2: o ? "text-[#9AA3AD]" : "text-[#5B6472]",
    suave: o ? "bg-white/[0.03]" : "bg-[#F1F3F7]",
    divisor: o ? "divide-[#262B33]" : "divide-[#E9ECF2]",
    filaHover: o ? "hover:bg-white/[0.04]" : "hover:bg-[#F4F6FA]",

    input: o
      ? "!bg-[#12151B] !border-[#2A303A] !text-[#F5F6F7] placeholder:!text-[#6B7480] rounded-lg focus:ring-2 focus:ring-[#EC4899]/25 focus:border-[#EC4899] outline-none transition-colors"
      : "!bg-white !border-[#DDE2EA] !text-[#12141A] placeholder:!text-[#9AA3AD] rounded-lg focus:ring-2 focus:ring-[#EC4899]/25 focus:border-[#EC4899] outline-none transition-colors",

    btnPrimario:
      "h-10 px-4 bg-gradient-to-r from-[#EC4899] to-[#A855F7] text-white font-semibold rounded-lg shadow-[0_6px_20px_-8px_rgba(236,72,153,0.7)] hover:brightness-110 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed",

    btnNeutro: o
      ? "h-10 px-4 bg-[#232833] text-[#E6E9EE] hover:bg-[#2C3340] rounded-lg transition-all duration-200 active:scale-[0.98] border border-[#2E3440]"
      : "h-10 px-4 bg-white text-[#3A4250] hover:bg-[#F1F3F7] rounded-lg transition-all duration-200 active:scale-[0.98] border border-[#DDE2EA]",

    badge: (activo: boolean) =>
      activo
        ? "bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/25 rounded-full px-2.5 py-0.5 text-xs font-medium"
        : o
          ? "bg-white/[0.06] text-[#B7BFC9] ring-1 ring-[#333A45] rounded-full px-2.5 py-0.5 text-xs font-medium"
          : "bg-[#F1F3F7] text-[#5B6472] ring-1 ring-[#E1E5EC] rounded-full px-2.5 py-0.5 text-xs font-medium",
  };
}

export const ADMIN_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

.adm-font{font-family:'Inter',ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-feature-settings:'cv02','cv03','cv04','tnum';}

/* Scrollbars con el idioma visual del panel */
.adm-scroll::-webkit-scrollbar{width:8px;height:8px}
.adm-scroll::-webkit-scrollbar-track{background:transparent}
.adm-scroll::-webkit-scrollbar-thumb{background:#EC4899;border-radius:99px;border:2px solid transparent;background-clip:padding-box}
.adm-scroll::-webkit-scrollbar-thumb:hover{background:#F472B6;background-clip:padding-box}
.adm-scroll{scrollbar-width:thin;scrollbar-color:#EC4899 transparent}
html{scrollbar-color:#EC4899 #0F1115}
html::-webkit-scrollbar{width:10px}
html::-webkit-scrollbar-track{background:#0F1115}
html::-webkit-scrollbar-thumb{background:#3A2130;border-radius:99px}
html::-webkit-scrollbar-thumb:hover{background:#EC4899}

::selection{background:rgba(236,72,153,.35);color:#fff}

:focus-visible{outline:2px solid #EC4899;outline-offset:2px;border-radius:6px}

@keyframes admIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes admToast{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
@keyframes admSheet{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
@keyframes admDrawer{from{opacity:0;transform:translateX(32px)}to{opacity:1;transform:none}}
@keyframes admPulse{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes admBar{from{transform:scaleY(0)}to{transform:scaleY(1)}}
.adm-in{animation:admIn .35s cubic-bezier(.2,.8,.2,1) both}
.adm-toast{animation:admToast .28s cubic-bezier(.2,.8,.2,1) both}
.adm-sheet{animation:admSheet .3s cubic-bezier(.2,.8,.2,1) both}
.adm-drawer{animation:admDrawer .32s cubic-bezier(.2,.8,.2,1) both}
.adm-pulse{animation:admPulse 1.6s ease-in-out infinite}
.adm-bar{transform-origin:bottom;animation:admBar .6s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){.adm-in,.adm-toast,.adm-sheet,.adm-drawer,.adm-pulse,.adm-bar{animation:none}}
`;
