import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "crypto";
import { adminDb } from "@/lib/supabase/admin";

const AUTH_BASE = "https://auth.mercadopago.com.ar";
const API_BASE = "https://api.mercadopago.com";

function encKey(): Buffer {
  const k = process.env.TOKEN_ENC_KEY;
  if (!k || k.length !== 64)
    throw new Error(
      "Falta TOKEN_ENC_KEY (64 chars hex) en las variables de entorno",
    );
  return Buffer.from(k, "hex");
}

function stateSecret(): string {
  return process.env.MP_STATE_SECRET || process.env.CRON_SECRET || "dev-secret";
}

export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", encKey(), iv);
  const enc = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return `${iv.toString("hex")}:${c.getAuthTag().toString("hex")}:${enc.toString("hex")}`;
}

export function descifrar(payload: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(":");
  const d = createDecipheriv(
    "aes-256-gcm",
    encKey(),
    Buffer.from(ivHex, "hex"),
  );
  d.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([
    d.update(Buffer.from(dataHex, "hex")),
    d.final(),
  ]).toString("utf8");
}

export function redirectUri(): string {
  return (
    process.env.MP_REDIRECT_URI ||
    "https://turnopro.net.ar/api/mp/oauth/callback"
  );
}

export function firmarState(estudioId: string): string {
  const mac = createHmac("sha256", stateSecret())
    .update(estudioId)
    .digest("hex");
  return `${estudioId}.${mac}`;
}

export function verificarState(state: string): string | null {
  const [id, mac] = state.split(".");
  if (!id || !mac) return null;
  const esperado = createHmac("sha256", stateSecret()).update(id).digest("hex");
  return mac === esperado ? id : null;
}

export function urlAutorizacion(estudioId: string): string {
  const params = new URLSearchParams({
    client_id: process.env.MP_CLIENT_ID || "",
    response_type: "code",
    platform_id: "mp",
    redirect_uri: redirectUri(),
    state: firmarState(estudioId),
  });
  return `${AUTH_BASE}/authorization?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user_id: string | number;
};

/* ── Auditoría: rastro de todo lo que pasa con los tokens ── */
export async function auditar(
  estudioId: string,
  evento: string,
  detalle?: string,
) {
  try {
    await adminDb
      .from("mp_auditoria")
      .insert({ estudio_id: estudioId, evento, detalle: detalle ?? null });
  } catch (e) {
    console.error("[mp auditoria] no se pudo registrar:", evento, e);
  }
}

async function pedirToken(
  extra: Record<string, string>,
): Promise<TokenResponse> {
  const res = await fetch(`${API_BASE}/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      client_id: process.env.MP_CLIENT_ID || "",
      client_secret: process.env.MP_CLIENT_SECRET || "",
      ...extra,
    }).toString(),
  });
  if (!res.ok)
    throw new Error(`MP oauth/token ${res.status}: ${await res.text()}`);
  return (await res.json()) as TokenResponse;
}

export const intercambiarCodigo = (code: string) =>
  pedirToken({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri(),
  });

export const refrescarToken = (refresh: string) =>
  pedirToken({ grant_type: "refresh_token", refresh_token: refresh });

export async function guardarTokens(estudioId: string, t: TokenResponse) {
  // Si no había token previo, es una conexión nueva; si había, es un refresh.
  const { data: previo } = await adminDb
    .from("estudios")
    .select("mp_access_token")
    .eq("id", estudioId)
    .single();
  const evento = previo?.mp_access_token ? "token_refrescado" : "conectada";

  await adminDb
    .from("estudios")
    .update({
      mp_access_token: cifrar(t.access_token),
      mp_refresh_token: cifrar(t.refresh_token),
      mp_user_id: String(t.user_id),
      mp_token_expira: new Date(Date.now() + t.expires_in * 1000).toISOString(),
      mp_alerta: null,
    })
    .eq("id", estudioId);

  await auditar(estudioId, evento, `user_id ${String(t.user_id)}`);
}

export async function desconectar(estudioId: string) {
  await adminDb
    .from("estudios")
    .update({
      mp_access_token: null,
      mp_refresh_token: null,
      mp_user_id: null,
      mp_token_expira: null,
      mp_alerta: null,
    })
    .eq("id", estudioId);
  await auditar(estudioId, "desconectada");
}

/** Access token vigente del estudio. null si no conectó o si el refresh falló (queda mp_alerta). */
export async function accessTokenDe(estudioId: string): Promise<string | null> {
  const { data } = await adminDb
    .from("estudios")
    .select("mp_access_token, mp_refresh_token, mp_token_expira")
    .eq("id", estudioId)
    .single();
  if (!data?.mp_access_token) return null;

  const expira = data.mp_token_expira
    ? new Date(data.mp_token_expira).getTime()
    : 0;
  const porVencer = expira > 0 && Date.now() > expira - 24 * 3600 * 1000;

  if (porVencer && data.mp_refresh_token) {
    try {
      const t = await refrescarToken(descifrar(data.mp_refresh_token));
      await guardarTokens(estudioId, t);
      return t.access_token;
    } catch (e) {
      // La dueña revocó el permiso en MP o el refresh murió: avisarle, no fallar en silencio.
      console.error("[mp oauth] refresh falló:", e);
      await adminDb
        .from("estudios")
        .update({ mp_alerta: "reconectar" })
        .eq("id", estudioId);
      await auditar(
        estudioId,
        "refresh_fallido",
        e instanceof Error ? e.message : "error desconocido",
      );
      return null;
    }
  }
  return descifrar(data.mp_access_token);
}
