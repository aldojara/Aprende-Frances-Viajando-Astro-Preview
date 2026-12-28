// Contenido de la columna lateral «En esta pestaña»: qué secciones tiene cada pestaña de un tema.
import type { Pestanas } from "./pestanasUnidad";
import type { Unidad } from "../data/unidades/tipos";

function formaCortaError(mal: string): string {
  const palabras = mal.trim().replace(/[.!?]+$/, "").split(/\s+/);
  if (palabras.length >= 4 && (palabras[1].includes("n'") || palabras[1] === "ne")) {
    return palabras.slice(0, 4).join(" ") + "…";
  }
  const cant = (palabras[0].includes("'") || palabras.length <= 2) ? 2 : 3;
  return palabras.slice(0, Math.min(cant, palabras.length)).join(" ") + "…";
}

interface TocItem {
  id: string;
  label: string;
  badge?: string;
  isError?: boolean;
  // El enlace solo se muestra mientras su sección esté visible en la página.
  soloSiExiste?: boolean;
}

interface TocSubGrupo {
  id: string;
  titulo: string;
  items: TocItem[];
}

export interface TabToc {
  tabId: string;
  tabLabel: string;
  items?: TocItem[];
  subGrupos?: TocSubGrupo[];
  itemFinal?: TocItem;
}

export function indiceDe(unidad: Unidad, pestanas: Pestanas): TabToc[] {
  const { tieneTeoria, tieneMaterial, teoriaPendiente, materialPendiente, tienePractica, videosCortos } = pestanas;
  const tabTocs: TabToc[] = [];

  // 1. Pestaña Teoría
  if (tieneTeoria) {
    const itemsTeoria: TocItem[] = [];
    if (unidad.ideaClave) {
      itemsTeoria.push({ id: "idea-clave", label: "Idea clave" });
    }
    if (unidad.videoTeoria) {
      itemsTeoria.push({ id: "video-teoria", label: "Vídeo de la teoría" });
    }
    if (unidad.audioResumen) {
      itemsTeoria.push({ id: "audio-resumen", label: "¿Prefieres escucharlo?" });
    }
    tabTocs.push({ tabId: "teoria", tabLabel: "Teoría", items: itemsTeoria });
  }

  if (teoriaPendiente) {
    tabTocs.push({ tabId: "teoria", tabLabel: "Teoría", items: [{ id: "teoria-pendiente", label: "Próximamente" }] });
  }

  // Pestaña Vídeos cortos
  if (videosCortos) {
    tabTocs.push({
      tabId: "videos",
      tabLabel: "Vídeos cortos",
      items: [videosCortos === "listos" ? { id: "videos-cortos", label: "Vídeos cortos" } : { id: "videos-pendiente", label: "Próximamente" }],
    });
  }

  // 2. Pestaña Aprende la regla
  const itemsRegla: TocItem[] = [];
  if (!tieneTeoria && unidad.ideaClave) {
    itemsRegla.push({ id: "idea-clave", label: "Idea clave" });
  }
  if (unidad.usos && unidad.usos.length > 0) {
    itemsRegla.push({ id: "usos", label: "Cuándo se usa" });
  }
  if (unidad.formacion) {
    itemsRegla.push({ id: "formacion", label: "Cómo se forma" });
  }
  if (unidad.consulta && unidad.consulta.length > 0) {
    itemsRegla.push({ id: "consulta", label: "Tablas de consulta rápida" });
  }
  if (unidad.ejemplos?.items?.length > 0) {
    itemsRegla.push({ id: "ejemplos", label: unidad.ejemplos.titulo || "Ejemplos en contexto" });
  }
  tabTocs.push({ tabId: "regla", tabLabel: "Aprende la regla", items: itemsRegla });

  // 3. Pestaña Errores típicos (Ronda 6: Agrupados si existen gruposErrores)
  if (unidad.gruposErrores && unidad.gruposErrores.length > 0 && unidad.errores && unidad.errores.length > 0) {
    const subGrupos: TocSubGrupo[] = [];
    const erroresConIndice = unidad.errores.map((item, idx) => ({ ...item, globalIdx: idx + 1 }));

    unidad.gruposErrores.forEach((grupo) => {
      const erroresGrupo = erroresConIndice.filter((e) => e.grupo === grupo.id);
      if (erroresGrupo.length > 0) {
        subGrupos.push({
          id: `grupo-${grupo.id}`,
          titulo: grupo.titulo,
          items: erroresGrupo.map((err) => ({
            id: `error-${err.globalIdx}`,
            label: err.corto || formaCortaError(err.mal),
            isError: true,
          })),
        });
      }
    });

    const itemFinal: TocItem | undefined =
      unidad.resumen && unidad.resumen.length > 0
        ? { id: "resumen", label: "Para recordar" }
        : undefined;

    tabTocs.push({
      tabId: "errores",
      tabLabel: "Errores típicos",
      subGrupos,
      itemFinal,
    });
  } else {
    // Fallback sin grupos (Ronda 5)
    const itemsErrores: TocItem[] = [];
    if (unidad.errores && unidad.errores.length > 0) {
      unidad.errores.forEach((err, idx) => {
        itemsErrores.push({
          id: `error-${idx + 1}`,
          label: err.corto || formaCortaError(err.mal),
          badge: `#${String(idx + 1).padStart(2, "0")}`,
          isError: true,
        });
      });
    }
    if (unidad.resumen && unidad.resumen.length > 0) {
      itemsErrores.push({ id: "resumen", label: "Para recordar" });
    }
    tabTocs.push({ tabId: "errores", tabLabel: "Errores típicos", items: itemsErrores });
  }

  // 4. Pestaña Práctica
  const itemsPractica: TocItem[] = [];
  if (tienePractica) {
    itemsPractica.push({ id: "practica", label: "Práctica interactiva" });
  }
  if (unidad.aplicacion) {
    itemsPractica.push({ id: "aplicacion", label: "Tu turno" });
  }
  if (unidad.captacion) {
    itemsPractica.push({ id: "captacion", label: unidad.captacion.titulo || "Recursos adicionales" });
  }
  if (unidad.relacionados && unidad.relacionados.length > 0) {
    itemsPractica.push({ id: "relacionados", label: "Sigue aprendiendo" });
  }
  tabTocs.push({ tabId: "practica", tabLabel: tienePractica ? "Práctica" : "Tu turno", items: itemsPractica });

  // 5. Pestaña Material adicional
  if (tieneMaterial) {
    const itemsMaterial: TocItem[] = [];
    if (unidad.infografia) {
      itemsMaterial.push({ id: "subpanel-infografia", label: "Infografía visual" });
    }
    if (unidad.mapaMental) {
      itemsMaterial.push({ id: "subpanel-mapa", label: "Mapa mental" });
    }
    if (unidad.tarjetasDidacticas && unidad.tarjetasDidacticas.length > 0) {
      itemsMaterial.push({ id: "subpanel-tarjetas", label: "Tarjetas didácticas" });
    }
    if (unidad.descargas && unidad.descargas.length > 0) {
      itemsMaterial.push({ id: "subpanel-descargas", label: "Descargas (PDF / Ficha)" });
    }
    tabTocs.push({ tabId: "material", tabLabel: "Material adicional", items: itemsMaterial });
  }
  if (materialPendiente) {
    tabTocs.push({ tabId: "material", tabLabel: "Material adicional", items: [{ id: "material-pendiente", label: "Próximamente" }] });
  }

  return tabTocs;
}
