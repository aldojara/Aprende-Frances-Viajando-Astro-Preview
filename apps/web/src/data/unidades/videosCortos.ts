// Vídeos cortos (verticales) de cada tema: pestaña «Vídeos cortos».
// Se escriben en src/data/videos-cortos/<tema>.json, donde <tema> es el nombre de su archivo en data/unidades/.
// El archivo es una lista; el primero es el primero que se ve. Sin archivo, la pestaña dice «Próximamente».
//
//   { "tipo": "ejemplo", "titulo": "…", "url": "https://www.youtube.com/shorts/ID", "frase": "…" }
//     frase: la frase en francés, idéntica a una de «ejemplos» del tema. Allí sale también «Ver explicación».
//   { "tipo": "tip", "titulo": "…", "url": "https://www.youtube.com/shorts/ID" }
//
// Los vídeos de práctica no van aquí: van en la frase de su práctica (data/practicas/<práctica>.json).
// Si un dato está mal, la web no compila y el mensaje dice qué vídeo corregir.
import { prepararVideo, soloCampos, type VideoListo, type VideoYouTube } from "../youtube";
import type { Unidad } from "./tipos";

// Para añadir un tipo nuevo basta con una línea aquí.
export const TIPOS_VIDEO_CORTO = {
  ejemplo: { etiqueta: "Ejemplo", color: "#0055a4" },
  tip: { etiqueta: "Tip", color: "#7a5700" },
} as const;

export interface VideoCorto extends VideoYouTube {
  tipo: keyof typeof TIPOS_VIDEO_CORTO;
  frase?: string;
}

export type VideoCortoListo = VideoListo<VideoCorto>;

const nombre = (ruta: string) => ruta.replace(/^.*\/|\.\w+$/g, "");

const listas = new Map(
  Object.entries(import.meta.glob<VideoCorto[]>("../videos-cortos/*.json", { eager: true, import: "default" })).map(
    ([ruta, lista]) => [nombre(ruta), lista],
  ),
);
const temas = Object.keys(import.meta.glob("./*.ts")).map(nombre);

// Comprueba los vídeos de un tema y los deja listos para mostrar.
export function videosCortosDe(unidad: Unidad): VideoCortoListo[] {
  for (const tema of listas.keys()) {
    if (!temas.includes(tema)) throw new Error(`Vídeos cortos: no existe el tema «${tema}» (videos-cortos/${tema}.json).`);
  }
  const vistos = new Set<string>();
  return (listas.get(unidad.slug) ?? []).map((video, i) => {
    const fallo = (motivo: string): never => {
      throw new Error(`Vídeos cortos de «${unidad.slug}», vídeo ${i + 1} («${video.titulo ?? ""}»): ${motivo}`);
    };
    soloCampos(video, ["tipo", "titulo", "url", "frase", "provisional"], fallo);
    if (!Object.hasOwn(TIPOS_VIDEO_CORTO, video.tipo)) fallo(`el tipo «${video.tipo}» no existe.`);
    const listo = prepararVideo(video, fallo);
    if (!video.provisional) {
      if (vistos.has(listo.youtubeId)) fallo("está repetido en este tema.");
      vistos.add(listo.youtubeId);
    }
    if (video.tipo === "ejemplo" && !unidad.ejemplos.items.some((item) => item.fr === video.frase)) {
      fallo(`la frase no coincide con ninguna de «ejemplos»: ${video.frase}`);
    }
    return listo;
  });
}
