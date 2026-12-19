/** Fuente de video de un ejercicio, ya interpretada desde exercises.video_url. */
export type VideoSource =
  | { kind: "youtube"; id: string; start: number }
  | { kind: "vimeo"; id: string }
  | { kind: "file"; src: string } // .mp4 / .webm, por ejemplo en Supabase Storage
  | { kind: "image"; src: string }; // .gif / .webp animado

const YOUTUBE_ID = /^[\w-]{11}$/;

/**
 * Cada formato de video soportado es una pieza independiente (principio abierto/cerrado,
 * en forma de cadena de responsabilidad): el primer proveedor que reconoce la URL se encarga
 * de interpretarla. Para sumar uno nuevo se agrega a VIDEO_PROVIDERS sin tocar los demás.
 */
type VideoProvider = {
  handles: (url: URL, host: string) => boolean;
  /** null si la URL es de este proveedor pero no se puede reproducir. */
  parse: (url: URL, host: string) => VideoSource | null;
};

const youtube: VideoProvider = {
  handles: (_, host) => host === "youtube.com" || host === "youtube-nocookie.com" || host === "youtu.be",
  parse(url, host) {
    const path = url.pathname;
    const id =
      host === "youtu.be"
        ? path.slice(1)
        : path === "/watch"
          ? url.searchParams.get("v")
          : path.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
    if (!id || !YOUTUBE_ID.test(id)) return null;
    const start = Number.parseInt(url.searchParams.get("t") ?? url.searchParams.get("start") ?? "0", 10);
    return { kind: "youtube", id, start: Number.isFinite(start) && start > 0 ? start : 0 };
  },
};

const vimeo: VideoProvider = {
  handles: (_, host) => host === "vimeo.com" || host === "player.vimeo.com",
  parse(url) {
    const id = url.pathname.match(/(\d{6,})/)?.[1];
    return id ? { kind: "vimeo", id } : null;
  },
};

const videoFile: VideoProvider = {
  handles: (url) => /\.(mp4|webm|mov)$/i.test(url.pathname),
  parse: (url) => ({ kind: "file", src: url.toString() }),
};

const animatedImage: VideoProvider = {
  handles: (url) => /\.(gif|webp)$/i.test(url.pathname),
  parse: (url) => ({ kind: "image", src: url.toString() }),
};

/** El orden importa: los sitios conocidos van antes que la detección por extensión. */
const VIDEO_PROVIDERS: readonly VideoProvider[] = [youtube, vimeo, videoFile, animatedImage];

/** Interpreta una URL de video. Devuelve null si está vacía o no es un formato soportado,
 *  para que la UI muestre el texto explicativo en su lugar. */
export function parseVideoUrl(raw: string | null | undefined): VideoSource | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;

  const host = url.hostname.replace(/^(www|m)\./, "");
  const provider = VIDEO_PROVIDERS.find((p) => p.handles(url, host));
  return provider ? provider.parse(url, host) : null;
}

export function youtubeThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function youtubeEmbedUrl(id: string, start: number): string {
  const params = new URLSearchParams({ autoplay: "1", rel: "0", modestbranding: "1", playsinline: "1" });
  if (start) params.set("start", String(start));
  return `https://www.youtube-nocookie.com/embed/${id}?${params}`;
}

export function vimeoEmbedUrl(id: string): string {
  return `https://player.vimeo.com/video/${id}?autoplay=1&title=0&byline=0&portrait=0`;
}
