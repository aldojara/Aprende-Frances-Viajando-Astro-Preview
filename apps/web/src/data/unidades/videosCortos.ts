// Vídeos cortos (verticales) de cada tema. Se escriben en el campo «videosCortos» del archivo de datos del tema.
// El primero de la lista es el primero que se ve. Cada vídeo se publica una sola vez en YouTube Shorts.
//
// Formato de cada vídeo:
//   { tipo: "ejemplo", titulo: "…", url: "https://www.youtube.com/shorts/ID", frase: "…" }
//     frase: la frase en francés, idéntica a una de «ejemplos» del mismo tema. Allí sale «Ver explicación».
//   { tipo: "practica", titulo: "…", url: "https://www.youtube.com/shorts/ID", ejercicio: "p2" }
//     ejercicio: el id del ejercicio de ¿Avoir o être? (data/practicaAvoirEtre.ts). El vídeo sale allí al fallarlo.
//   { tipo: "tip", titulo: "…", url: "https://www.youtube.com/shorts/ID" }
//
// Si un dato está mal, la web no compila y el mensaje dice qué vídeo corregir.
import { practica as ejerciciosAvoirEtre } from "../practicaAvoirEtre";
import type { Unidad } from "./tipos";

// Para añadir un tipo nuevo basta con una línea aquí. «accion» es el texto del botón de la tarjeta.
export const TIPOS_VIDEO_CORTO = {
  ejemplo: { etiqueta: "Ejemplo", accion: "Ver el vídeo", color: "#0055a4" },
  practica: { etiqueta: "Práctica", accion: "Responder", color: "#a32f25" },
  tip: { etiqueta: "Tip", accion: "Ver el vídeo", color: "#7a5700" },
} as const;

export type TipoVideoCorto = keyof typeof TIPOS_VIDEO_CORTO;

export interface VideoCorto {
  tipo: TipoVideoCorto;
  titulo: string;
  url: string;
  frase?: string;
  ejercicio?: string;
  // Vídeo de muestra: se avisa en la tarjeta y en el reproductor. No se pone en los vídeos reales.
  provisional?: boolean;
}

export interface VideoCortoListo extends VideoCorto {
  youtubeId: string;
  // Solo en «practica»: la frase con el hueco (___), que es lo único que enseña la tarjeta.
  enunciado?: string;
}

const PAGINA_EJERCICIOS = "/practica/avoir-o-etre/";
export const enlaceEjercicio = (ejercicio: string) => `${PAGINA_EJERCICIOS}#ejercicio-${ejercicio}`;

const idDeYouTube = (url: string) =>
  url.match(/^https:\/\/(?:www\.)?(?:youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)([\w-]{11})(?:[?&].*)?$/)?.[1];

// Comprueba los vídeos de un tema y los deja listos para mostrar.
export function videosCortosDe(unidad: Unidad): VideoCortoListo[] {
  const vistos = new Set<string>();
  return (unidad.videosCortos ?? []).map((video, i) => {
    const fallo = (motivo: string): never => {
      throw new Error(`Vídeos cortos de «${unidad.slug}», vídeo ${i + 1} («${video.titulo ?? ""}»): ${motivo}`);
    };
    if (!Object.hasOwn(TIPOS_VIDEO_CORTO, video.tipo)) fallo(`el tipo «${video.tipo}» no existe.`);
    if (!video.titulo?.trim()) fallo("falta el título.");
    const youtubeId = idDeYouTube(video.url ?? "") ?? fallo(`la dirección de YouTube no es válida: ${video.url}`);
    if (!video.provisional) {
      if (vistos.has(youtubeId)) fallo("está repetido en este tema.");
      vistos.add(youtubeId);
    }
    if (video.tipo === "ejemplo" && !unidad.ejemplos.items.some((item) => item.fr === video.frase)) {
      fallo(`la frase no coincide con ninguna de «ejemplos»: ${video.frase}`);
    }
    if (video.tipo !== "practica") return { ...video, youtubeId };
    const ejercicio =
      ejerciciosAvoirEtre.find((e) => e.id === video.ejercicio) ?? fallo(`no existe el ejercicio «${video.ejercicio}».`);
    return { ...video, youtubeId, enunciado: ejercicio.enunciado };
  });
}
