// Vídeos de YouTube que se muestran dentro de las páginas (vídeos cortos y vídeos de las frases de práctica).
export interface VideoYouTube {
  titulo: string;
  url: string;
  // Vídeo de muestra: la página avisa de que no es el definitivo. No se pone en los vídeos reales.
  provisional?: boolean;
}

export type VideoListo<T extends VideoYouTube = VideoYouTube> = T & { youtubeId: string };

// Comprueba el título y la dirección, y añade el identificador de YouTube.
export function prepararVideo<T extends VideoYouTube>(video: T, fallo: (motivo: string) => never): VideoListo<T> {
  if (!video.titulo?.trim()) fallo("falta el título del vídeo.");
  const youtubeId = (video.url ?? "").match(
    /^https:\/\/(?:www\.)?(?:youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)([\w-]{11})(?:[?&].*)?$/,
  )?.[1];
  return { ...video, youtubeId: youtubeId ?? fallo(`la dirección de YouTube no es válida: ${video.url}`) };
}

// Detiene la compilación si un dato lleva un campo desconocido (por ejemplo, un nombre mal escrito).
export function soloCampos(dato: object, permitidos: string[], fallo: (motivo: string) => never) {
  const extra = Object.keys(dato).find((campo) => !permitidos.includes(campo));
  if (extra) fallo(`el campo «${extra}» no existe. Campos posibles: ${permitidos.join(", ")}.`);
}
