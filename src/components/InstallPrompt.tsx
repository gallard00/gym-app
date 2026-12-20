"use client";

import { useEffect, useState } from "react";

/** Evento no estándar de Chrome/Android que permite mostrar el diálogo de instalación. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Mode = "hidden" | "android" | "ios";

const DISMISSED_KEY = "install-prompt-dismissed";

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  const ua = navigator.userAgent;
  // iPadOS se presenta como Mac, pero con pantalla táctil.
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

/**
 * Ofrece agregar la app a la pantalla de inicio.
 * - Android/Chrome: botón que abre el diálogo nativo de instalación.
 * - iPhone/iPad: Safari no tiene ese diálogo, así que explica los pasos.
 * No se muestra si la app ya está abierta como app instalada o si se cerró el aviso.
 */
export default function InstallPrompt() {
  const [mode, setMode] = useState<Mode>("hidden");
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (isStandalone() || localStorage.getItem(DISMISSED_KEY)) return;
    if (isIos()) {
      setMode("ios");
      return;
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setMode("android");
    };
    const onInstalled = () => setMode("hidden");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "hidden") return null;

  function dismiss() {
    localStorage.setItem(DISMISSED_KEY, "1");
    setMode("hidden");
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    setDeferred(null);
    if (outcome === "accepted") setMode("hidden");
  }

  return (
    <div className="alert alert-info install-prompt" role="note">
      {mode === "android" ? (
        <>
          <p>Instalá la app en tu celular para abrirla como cualquier otra, a pantalla completa.</p>
          <button type="button" className="btn btn-primary" onClick={install}>
            Instalar
          </button>
        </>
      ) : (
        <p>
          Para tenerla como app: tocá <strong>Compartir</strong> (el cuadrado con la flecha) y después{" "}
          <strong>Agregar a inicio</strong>.
        </p>
      )}
      <button type="button" className="btn btn-ghost btn-icon" aria-label="Cerrar" onClick={dismiss}>
        ✕
      </button>
    </div>
  );
}
