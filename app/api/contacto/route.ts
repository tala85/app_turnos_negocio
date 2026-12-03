import { NextResponse } from "next/server";
import { Resend } from "resend";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { nombre, email, mensaje, website } = body;

    // 🍯 Honeypot: los bots llenan campos ocultos que un humano no ve.
    // Si viene lleno, es bot → fingimos éxito y descartamos silenciosamente.
    if (website) {
      return NextResponse.json({ ok: true });
    }

    // Validaciones básicas
    if (!nombre || !email || !mensaje) {
      return NextResponse.json({ ok: false, mensaje: "Completá todos los campos." }, { status: 400 });
    }
    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailValido) {
      return NextResponse.json({ ok: false, mensaje: "El email no parece válido." }, { status: 400 });
    }
    if (mensaje.length > 2000) {
      return NextResponse.json({ ok: false, mensaje: "El mensaje es demasiado largo." }, { status: 400 });
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL || "TurnosPro <onboarding@resend.dev>";

    await resend.emails.send({
      from,
      to: "talatec.soluciones@gmail.com",
      replyTo: email, // ← cuando respondas, le llega directo al visitante
      subject: `[Contacto TurnosPro] ${nombre}`,
      html: `
        <h2>Nuevo mensaje desde el formulario de contacto</h2>
        <p><strong>Nombre:</strong> ${nombre}</p>
        <p><strong>Email:</strong> ${email}</p>
        <hr />
        <p>${mensaje.replace(/\n/g, "<br />")}</p>
        <hr />
        <p style="color:#888; font-size:12px;">Enviado desde turnopro.net.ar/contacto</p>
      `,
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[contacto]", e);
    return NextResponse.json({ ok: false, mensaje: "Error al enviar. Intentá de nuevo." }, { status: 500 });
  }
}