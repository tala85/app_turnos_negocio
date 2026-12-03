"use client";

import { useState } from "react";
import Link from "next/link";

export default function ContactoPage() {
  const [form, setForm] = useState({ nombre: "", email: "", mensaje: "", website: "" });
  const [estado, setEstado] = useState<"idle" | "enviando" | "ok" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  function cambiar(campo: keyof typeof form, valor: string) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEstado("enviando");
    setErrorMsg("");
    try {
      const res = await fetch("/api/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.ok) {
        setEstado("ok");
        setForm({ nombre: "", email: "", mensaje: "", website: "" });
      } else {
        setEstado("error");
        setErrorMsg(data.mensaje || "Error al enviar.");
      }
    } catch {
      setEstado("error");
      setErrorMsg("Error de conexión. Intentá de nuevo.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-gray-900">
      <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-4">
          <Link href="/plataforma" className="flex items-center gap-2 font-bold text-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-rose-500 text-white shadow">
              💅
            </span>
            TurnosPro
          </Link>
        </div>
      </nav>

      <main className="mx-auto max-w-xl px-6 py-12">
        <h1 className="text-4xl font-bold mb-2">Contacto</h1>
        <p className="text-gray-600 mb-8">
          ¿Querés un sistema así para tu negocio? ¿Tenés una consulta? Escribinos y te respondemos.
        </p>

        {estado === "ok" ? (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-6 text-center">
            <p className="text-lg font-semibold mb-1">✅ ¡Mensaje enviado!</p>
            <p className="text-sm">Gracias por escribirnos. Te respondemos a la brevedad.</p>
            <button
              onClick={() => setEstado("idle")}
              className="mt-4 text-sm text-emerald-700 underline"
            >
              Enviar otro mensaje
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-5 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            {/* 🍯 Honeypot: oculto para humanos, visible para bots */}
            <input
              type="text"
              name="website"
              value={form.website}
              onChange={(e) => cambiar("website", e.target.value)}
              className="hidden"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => cambiar("nombre", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-rose-400"
                placeholder="Tu nombre"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => cambiar("email", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-rose-400"
                placeholder="tu@email.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mensaje</label>
              <textarea
                required
                rows={5}
                value={form.mensaje}
                onChange={(e) => cambiar("mensaje", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-rose-400"
                placeholder="Contanos qué necesitás..."
              />
            </div>

            {estado === "error" && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={estado === "enviando"}
              className="w-full bg-gray-900 hover:bg-gray-800 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-full transition-colors"
            >
              {estado === "enviando" ? "Enviando..." : "Enviar mensaje"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}