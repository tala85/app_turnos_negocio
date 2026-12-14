import { NextResponse } from "next/server";
import { obtenerEstudioDeSesion } from "@/lib/auth";
import { urlAutorizacion } from "@/lib/mercadopago-oauth";

export async function GET(req: Request) {
  const estudioId = await obtenerEstudioDeSesion();
  if (!estudioId) return NextResponse.redirect(new URL("/login", req.url));
  if (!process.env.MP_CLIENT_ID || !process.env.MP_CLIENT_SECRET) {
    return NextResponse.redirect(
      new URL("/admin/mercado-pago?error=config", req.url),
    );
  }
  return NextResponse.redirect(urlAutorizacion(estudioId));
}
