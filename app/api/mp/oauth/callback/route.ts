import { NextResponse } from "next/server";
import { guardarTokens, intercambiarCodigo, verificarState } from "@/lib/mercadopago-oauth";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const back = new URL("/admin/mercado-pago", req.url);
  const estudioId = state ? verificarState(state) : null;

  if (!code || !estudioId) {
    back.search = "?error=oauth";
    return NextResponse.redirect(back);
  }
  try {
    const tokens = await intercambiarCodigo(code);
    await guardarTokens(estudioId, tokens);
    back.search = "?ok=1";
  } catch (e) {
    console.error("[mp oauth callback]", e);
    back.search = "?error=token";
  }
  return NextResponse.redirect(back);
}