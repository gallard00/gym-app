import type { MetadataRoute } from "next";

/**
 * Manifiesto de la app web: permite instalarla en la pantalla de inicio
 * (Android/Chrome lo usa para el botón "Instalar"; iPhone usa además los
 * metadatos `appleWebApp` y `apple-icon.png` del layout).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Gym en casa",
    short_name: "Gym en casa",
    description: "Rutinas de gimnasio casero por nivel, con video, repeticiones y peso.",
    lang: "es",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4f5f8",
    theme_color: "#2563eb",
    categories: ["health", "fitness", "sports"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Calendario", url: "/calendario", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Progreso", url: "/progreso", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
