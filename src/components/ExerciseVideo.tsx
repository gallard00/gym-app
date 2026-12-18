"use client";

import { useState } from "react";
import { parseVideoUrl, vimeoEmbedUrl, youtubeEmbedUrl, youtubeThumbnail, type VideoSource } from "@/lib/video";
import { NoVideoIcon, PlayIcon } from "@/components/ui/Icons";

type Props = { url: string | null; title: string };

/**
 * Video demostrativo de un ejercicio.
 * YouTube/Vimeo se muestran como una miniatura liviana: el reproductor (y sus ~1 MB de JS)
 * recién se carga al tocar ▶. Si no hay video o la URL no es válida, muestra un aviso prolijo
 * y la persona sigue teniendo los pasos escritos debajo.
 */
export default function ExerciseVideo({ url, title }: Props) {
  const source = parseVideoUrl(url);
  if (!source) return <VideoFallback />;
  return <VideoPlayer source={source} title={title} />;
}

function VideoPlayer({ source, title }: { source: VideoSource; title: string }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  if (failed) return <VideoFallback />;

  switch (source.kind) {
    case "file":
      return (
        <div className="video">
          <video src={source.src} controls muted loop playsInline preload="metadata" onError={() => setFailed(true)} aria-label={`Video: ${title}`} />
        </div>
      );
    case "image":
      return (
        <div className="video">
          {/* GIF animado: <img> simple para que siga animado. */}
          <img src={source.src} alt={`Cómo se hace: ${title}`} loading="lazy" decoding="async" onError={() => setFailed(true)} />
        </div>
      );
    case "youtube":
    case "vimeo": {
      const embed = source.kind === "youtube" ? youtubeEmbedUrl(source.id, source.start) : vimeoEmbedUrl(source.id);
      if (playing) {
        return (
          <div className="video">
            <iframe
              src={embed}
              title={`Video: ${title}`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        );
      }
      return (
        <div className="video">
          <button type="button" className="video-poster" onClick={() => setPlaying(true)} aria-label={`Reproducir video: ${title}`}>
            {source.kind === "youtube" && (
              <img src={youtubeThumbnail(source.id)} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
            )}
            <span className="video-play"><PlayIcon /></span>
            <span className="video-label">Ver técnica</span>
          </button>
        </div>
      );
    }
  }
}

function VideoFallback() {
  return (
    <div className="video-fallback">
      <NoVideoIcon />
      <p>Este ejercicio todavía no tiene video. Seguí los pasos de abajo.</p>
    </div>
  );
}
