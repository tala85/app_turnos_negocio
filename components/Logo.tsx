import Link from "next/link";

type Props = {
  size?: "sm" | "md" | "lg";
  href?: string;
};

const alturas = { sm: 28, md: 36, lg: 44 };

export default function Logo({ size = "md", href = "/plataforma" }: Props) {
  const h = alturas[size];
  return (
    <Link
      href={href}
      className="inline-flex items-center"
      aria-label="TurnosPro - Inicio"
    >
      {/* ✅ SVG inline: sin <img>, sin <Image>, sin request, sin warning */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 160"
        height={h}
        role="img"
        aria-label="TurnosPro"
      >
        <g transform="translate(12 16)">
          <rect x="0" y="12" width="128" height="128" rx="26" fill="#c9f3ff" />
          <path
            d="M0 40 Q0 12 28 12 H100 Q128 12 128 40 V47 H0Z"
            fill="#c9f3ff"
          />
          <path
            d="M35 0 V25 M93 0 V25"
            stroke="#c9f3ff"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M0 49 H128"
            stroke="#263445"
            strokeOpacity=".2"
            strokeWidth="3"
          />
          <g fill="#263445">
            <circle cx="34" cy="69" r="6" />
            <circle cx="64" cy="69" r="6" />
            <circle cx="94" cy="69" r="6" />
            <circle cx="34" cy="99" r="6" />
            <circle cx="64" cy="99" r="6" />
          </g>
          <path
            d="M81 79 C81 66 98 64 103 78 C108 64 125 66 125 79 C125 95 103 111 103 111 C103 111 81 95 81 79Z"
            fill="#e11d48"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinejoin="round"
            transform="translate(-5 -4)"
          />
        </g>
        <text
          x="165"
          y="91"
          fontFamily="Inter, Arial, sans-serif"
          fontSize="57"
          fontWeight="750"
          letterSpacing="-2"
        >
          <tspan fill="#263445">Turnos</tspan>
          <tspan fill="#e11d48">Pro</tspan>
        </text>
      </svg>
    </Link>
  );
}
