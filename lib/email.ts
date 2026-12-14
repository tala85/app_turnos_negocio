import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export type EmailParams = {
  to: string;
  subject: string;
  html: string;
  from?: string;
};

export async function enviarEmail({ to, subject, html, from }: EmailParams) {
  const remitente =
    from || process.env.RESEND_FROM_EMAIL || "TurnosPro <hola@turnopro.net.ar>";

  const { data, error } = await resend.emails.send({
    from: remitente,
    to: [to],
    subject,
    html,
  });

  if (error) {
    console.error("[email] error:", error);
    throw new Error(error.message || "Error al enviar email");
  }

  return data?.id ?? null;
}

// ── Plantillas ─────────────────────────────────────────

export function plantillaRecordatorioVencimiento(params: {
  nombre: string;
  slug: string;
  fechaVencimiento: string;
  diasRestantes: number;
  tipo: "5_dias" | "1_dia" | "vencido";
}) {
  const { nombre, slug, fechaVencimiento, diasRestantes, tipo } = params;

  const titulo =
    tipo === "5_dias"
      ? "⏰ Tu suscripción vence en 5 días"
      : tipo === "1_dia"
        ? "⚠️ Tu suscripción vence mañana"
        : "🔒 Tu suscripción venció";

  const cuerpo =
    tipo === "5_dias"
      ? `Hola ${nombre}, te recordamos que tu acceso a TurnosPro vence el ${fechaVencimiento} (en ${diasRestantes} días). Renová ahora para no perder tu agenda ni tus reservas.`
      : tipo === "1_dia"
        ? `Hola ${nombre}, mañana (${fechaVencimiento}) vence tu acceso a TurnosPro. Renová hoy para seguir sin interrupciones.`
        : `Hola ${nombre}, tu acceso a TurnosPro venció el ${fechaVencimiento}. Reactivalo ahora para recuperar tu panel.`;

  const botonTexto =
    tipo === "vencido" ? "Reactivar mi cuenta" : "Renovar suscripción";

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://turnopro.net.ar";

  return {
    subject: titulo,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: linear-gradient(135deg, #EC4899, #A855F7); padding: 32px; text-align: center; }
            .header h1 { color: white; margin: 0; font-size: 28px; }
            .content { padding: 32px; }
            .content p { font-size: 16px; line-height: 1.6; color: #333; margin: 0 0 24px 0; }
            .btn { display: inline-block; background: linear-gradient(135deg, #EC4899, #A855F7); color: white; text-decoration: none; padding: 16px 32px; border-radius: 999px; font-weight: bold; font-size: 16px; }
            .footer { padding: 24px 32px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eee; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>TurnosPro</h1>
            </div>
            <div class="content">
              <p>${cuerpo}</p>
              <p style="text-align: center;">
                <a href="${appUrl}/plan/${slug}" class="btn">${botonTexto}</a>
              </p>
            </div>
            <div class="footer">
              <p>TurnosPro · Turnos online para estudios de estética</p>
              <p>Si ya renovaste, ignorá este mensaje.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  };
}
