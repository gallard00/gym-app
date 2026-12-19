import { describe, expect, it } from "vitest";
import { parseVideoUrl } from "./video";

describe("parseVideoUrl", () => {
  it("reconoce YouTube en sus distintas formas", () => {
    expect(parseVideoUrl("https://www.youtube.com/watch?v=ZLJBfYF_oO0")).toEqual({ kind: "youtube", id: "ZLJBfYF_oO0", start: 0 });
    expect(parseVideoUrl("https://youtu.be/ZLJBfYF_oO0?t=42")).toEqual({ kind: "youtube", id: "ZLJBfYF_oO0", start: 42 });
    expect(parseVideoUrl("https://m.youtube.com/shorts/ZLJBfYF_oO0")).toMatchObject({ kind: "youtube" });
  });

  it("reconoce Vimeo, archivos de video y GIF", () => {
    expect(parseVideoUrl("https://vimeo.com/123456789")).toEqual({ kind: "vimeo", id: "123456789" });
    expect(parseVideoUrl("https://cdn.example.com/a.mp4")).toEqual({ kind: "file", src: "https://cdn.example.com/a.mp4" });
    expect(parseVideoUrl("https://cdn.example.com/a.gif")).toEqual({ kind: "image", src: "https://cdn.example.com/a.gif" });
  });

  it("rechaza lo que no puede reproducir", () => {
    expect(parseVideoUrl(null)).toBeNull();
    expect(parseVideoUrl("no es una url")).toBeNull();
    expect(parseVideoUrl("http://cdn.example.com/a.mp4")).toBeNull();
    expect(parseVideoUrl("https://www.youtube.com/watch?v=corto")).toBeNull();
    // Una URL de YouTube rota no se interpreta como archivo aunque termine en .mp4.
    expect(parseVideoUrl("https://www.youtube.com/x.mp4")).toBeNull();
    expect(parseVideoUrl("https://example.com/pagina")).toBeNull();
  });
});
