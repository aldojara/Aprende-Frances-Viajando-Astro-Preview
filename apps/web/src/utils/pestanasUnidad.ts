// Pestañas de un tema. Las usan la página del tema y las de sus prácticas, que muestran la misma barra.
import { tarjetasDePractica, type TarjetaPractica } from "../data/practicas";
import type { Unidad } from "../data/unidades/tipos";
import { videosCortosDe, type VideoCortoListo } from "../data/unidades/videosCortos";

export interface Pestana {
  id: string;
  icon: string;
  nombreDesktop: string;
  nombreMobile: string;
  badge?: number;
}

export interface Pestanas {
  tabs: Pestana[];
  defaultTab: string;
  tieneTeoria: boolean;
  tieneMaterial: boolean;
  teoriaPendiente: boolean;
  materialPendiente: boolean;
  tienePractica: boolean;
  practicas: TarjetaPractica[];
  videos: VideoCortoListo[];
  // «undefined»: el tema no lleva la pestaña de vídeos cortos.
  videosCortos?: "listos" | "pendientes";
}

// mostrarPendientes: incluye también las pestañas opcionales sin contenido, con su aviso «Próximamente».
export function pestanasDe(unidad: Unidad, mostrarPendientes: boolean): Pestanas {
  const videos = videosCortosDe(unidad);
  const practicas = tarjetasDePractica(unidad);
  const tienePractica = practicas.length > 0;
  const tieneTeoria = Boolean(unidad.videoTeoria);
  const tieneMaterial = Boolean(
    unidad.infografia || unidad.mapaMental || unidad.tarjetasDidacticas?.length || unidad.descargas?.length,
  );
  const teoriaPendiente = !tieneTeoria && mostrarPendientes;
  const materialPendiente = !tieneMaterial && mostrarPendientes;
  const videosCortos = videos.length ? "listos" : mostrarPendientes ? "pendientes" : undefined;

  const tabs: Pestana[] = [];
  if (tieneTeoria || teoriaPendiente) {
    tabs.push({ id: "teoria", icon: "▶", nombreDesktop: "Teoría", nombreMobile: "Teoría" });
  }
  if (videosCortos) {
    tabs.push({ id: "videos", icon: "🎬", nombreDesktop: "Vídeos cortos", nombreMobile: "Vídeos", badge: videos.length || undefined });
  }
  tabs.push({ id: "regla", icon: "📘", nombreDesktop: "Aprende la regla", nombreMobile: "Regla" });
  tabs.push({ id: "errores", icon: "⚠️", nombreDesktop: "Errores típicos", nombreMobile: "Errores", badge: unidad.errores?.length });
  // Si el tema aún no tiene práctica, la pestaña no la promete.
  const nombrePractica = tienePractica ? "Práctica" : "Tu turno";
  tabs.push({ id: "practica", icon: "🧳", nombreDesktop: nombrePractica, nombreMobile: nombrePractica });
  if (tieneMaterial || materialPendiente) {
    tabs.push({ id: "material", icon: "📦", nombreDesktop: "Material adicional", nombreMobile: "Material" });
  }

  return {
    tabs,
    defaultTab: tieneTeoria ? "teoria" : "regla",
    tieneTeoria,
    tieneMaterial,
    teoriaPendiente,
    materialPendiente,
    tienePractica,
    practicas,
    videos,
    videosCortos,
  };
}
