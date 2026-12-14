"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "admin_modo_oscuro";
const OSCURO_POR_DEFECTO = true;

function leerPreferencia(): boolean {
  const guardado = localStorage.getItem(STORAGE_KEY);
  return guardado === null ? OSCURO_POR_DEFECTO : guardado === "true";
}

const oyentes = new Set<() => void>();

function suscribir(cb: () => void) {
  oyentes.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    oyentes.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function notificar() {
  oyentes.forEach((cb) => cb());
}

// Snapshots del servidor: idénticos en el primer paint → cero hydration mismatch.
const serverOscuro = () => false;
const serverListo = () => false;
const clienteListo = () => true;

export function useModoOscuro() {
  const modoOscuro = useSyncExternalStore(
    suscribir,
    leerPreferencia,
    serverOscuro,
  );
  const listo = useSyncExternalStore(suscribir, clienteListo, serverListo);

  const setModoOscuro = useCallback((valor: boolean) => {
    localStorage.setItem(STORAGE_KEY, String(valor));
    notificar();
  }, []);

  return { modoOscuro, setModoOscuro, listo };
}
