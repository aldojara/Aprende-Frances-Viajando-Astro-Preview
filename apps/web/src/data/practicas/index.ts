// Prácticas interactivas por tema. Cada archivo data/practicas/<tema>/<nombre>.json crea la página
// /gramatica/<tema>/<nombre>/ y su tarjeta en el tema. No hay que tocar nada más.
//   <tema>: el nombre del tema en data/unidades/ (por ejemplo, imparfait).
//   <nombre>: «ejercicios» para la práctica general del tema; las de una dificultad concreta llevan el suyo, como
//   avoir-o-etre. No se cambia una vez publicada.
//
// {
//   "titulo": "…", "descripcion": "…",      título de la página y texto de la tarjeta
//   "grupos": [{ "id": "tiempo", "titulo": "…", "descripcion"?, "mensajeAcierto"?, "mensajeRepaso"? }],
//     Si el id coincide con un grupo de errores del tema, la práctica enlaza a él y el tema a la práctica.
//   "frases": [{ "id": "t1", "grupo": "tiempo", "enunciado": "… ___ …", "opciones": ["…", "…"], "correcta": "…",
//                "explicacion": "…", "pista"?: "…", "video"?: { "titulo", "url" } }],
//     correcta: el texto de la opción, idéntico. video: sale solo cuando se falla la frase.
//   "refuerzos"?: [{ "grupo", "enunciado", "opciones", "correcta", "explicacion", "pista"? }],
//     ejercicio extra que se ofrece al fallar una frase de su grupo, sin repetirse.
//   "ficha"?: { "titulo", "descripcion", "archivo": "/descargas/….pdf" },
//   "reto"?: { "titulo", "descripcion", "url" }
// }
//
// Admite cualquier número de grupos, frases y opciones. Sin ficha o sin reto, la página no los ofrece.
// «provisional: true» (en un vídeo o en la ficha) es solo para muestras: la página lo avisa.
// Si un dato está mal, la web no compila y el mensaje dice qué corregir.
import { prepararVideo, soloCampos, type VideoListo, type VideoYouTube } from "../youtube";
import type { Unidad } from "../unidades/tipos";

export interface Ejercicio {
  grupo: string;
  enunciado: string;
  pista?: string;
  opciones: string[];
  correcta: string;
  explicacion: string;
}

export interface Frase extends Ejercicio {
  id: string;
  video?: VideoYouTube;
}

export interface Practica {
  titulo: string;
  descripcion: string;
  grupos: { id: string; titulo: string; descripcion?: string; mensajeAcierto?: string; mensajeRepaso?: string }[];
  frases: Frase[];
  refuerzos?: Ejercicio[];
  ficha?: { titulo: string; descripcion: string; archivo?: string; provisional?: boolean };
  reto?: { titulo: string; descripcion: string; url: string };
}

export interface PracticaLista extends Practica {
  id: string;
  tema: string;
  url: string;
  unidad: Unidad;
  frases: (Omit<Frase, "video"> & { video?: VideoListo })[];
  refuerzos: Ejercicio[];
}

const unidades = new Map<string, Unidad>();
for (const archivo of Object.values(import.meta.glob<Record<string, unknown>>("../unidades/*.ts", { eager: true }))) {
  for (const valor of Object.values(archivo)) {
    if (valor && typeof valor === "object" && "slug" in valor) unidades.set((valor as Unidad).slug, valor as Unidad);
  }
}

// Prácticas con página propia, fuera de esta plantilla.
const PAGINAS_PROPIAS = ["/gramatica/passe-compose/avoir-o-etre/"];

const CAMPOS_EJERCICIO = ["grupo", "enunciado", "pista", "opciones", "correcta", "explicacion"];
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function preparar(ruta: string, datos: Practica): PracticaLista {
  const falloEn =
    (donde: string) =>
    (motivo: string): never => {
      throw new Error(`Práctica «${ruta}»${donde}: ${motivo}`);
    };
  const fallo: (motivo: string) => never = falloEn("");
  const textos = (dato: object, campos: string[], avisar: (motivo: string) => never) => {
    for (const campo of campos) {
      const valor = (dato as Record<string, unknown>)[campo];
      if (typeof valor !== "string" || !valor.trim()) avisar(`falta «${campo}».`);
    }
  };

  const [tema, id, ...resto] = ruta.split("/");
  if (!id || resto.length) fallo("el archivo va en la carpeta de su tema: practicas/<tema>/<nombre>.json.");
  if (!ID.test(id)) fallo("el nombre del archivo solo admite minúsculas sin tilde, números y guiones.");
  soloCampos(datos, ["titulo", "descripcion", "grupos", "frases", "refuerzos", "ficha", "reto"], fallo);
  textos(datos, ["titulo", "descripcion"], fallo);
  const unidad = unidades.get(tema) ?? fallo(`no existe el tema «${tema}».`);
  const url = `/gramatica/${unidad.slug}/${id}/`;
  if (PAGINAS_PROPIAS.includes(url)) fallo(`la dirección ${url} ya está en uso.`);

  const grupos = new Set<string>();
  for (const grupo of datos.grupos ?? []) {
    const avisar: (motivo: string) => never = falloEn(`, grupo «${grupo.id}»`);
    soloCampos(grupo, ["id", "titulo", "descripcion", "mensajeAcierto", "mensajeRepaso"], avisar);
    textos(grupo, ["id", "titulo"], avisar);
    if (!ID.test(grupo.id)) avisar("el id solo admite minúsculas sin tilde, números y guiones.");
    if (grupos.has(grupo.id)) avisar("está repetido.");
    grupos.add(grupo.id);
    if (!datos.frases?.some((frase) => frase.grupo === grupo.id)) avisar("no tiene ninguna frase.");
  }
  if (!grupos.size) fallo("no tiene grupos.");

  const comprobar = (ejercicio: Ejercicio, avisar: (motivo: string) => never) => {
    textos(ejercicio, ["grupo", "enunciado", "correcta", "explicacion"], avisar);
    if (!grupos.has(ejercicio.grupo)) avisar(`no existe el grupo «${ejercicio.grupo}».`);
    if (ejercicio.enunciado.split("___").length !== 2) avisar("el enunciado debe llevar un hueco (___) y solo uno.");
    const opciones = ejercicio.opciones ?? [];
    if (opciones.length < 2 || new Set(opciones).size !== opciones.length) avisar("necesita dos o más opciones distintas.");
    if (!opciones.includes(ejercicio.correcta)) avisar(`«${ejercicio.correcta}» no está entre las opciones.`);
  };

  const vistas = new Set<string>();
  const frases = datos.frases.map((frase) => {
    const avisar: (motivo: string) => never = falloEn(`, frase «${frase.id}»`);
    soloCampos(frase, ["id", ...CAMPOS_EJERCICIO, "video"], avisar);
    if (!ID.test(frase.id ?? "")) avisar("el id solo admite minúsculas sin tilde, números y guiones.");
    if (vistas.has(frase.id)) avisar("el id está repetido.");
    vistas.add(frase.id);
    comprobar(frase, avisar);
    if (frase.video) soloCampos(frase.video, ["titulo", "url", "provisional"], avisar);
    return { ...frase, video: frase.video && prepararVideo(frase.video, avisar) };
  });
  const refuerzos = datos.refuerzos ?? [];
  refuerzos.forEach((refuerzo, i) => {
    const avisar: (motivo: string) => never = falloEn(`, refuerzo ${i + 1}`);
    soloCampos(refuerzo, CAMPOS_EJERCICIO, avisar);
    comprobar(refuerzo, avisar);
  });

  if (datos.ficha) {
    const avisar: (motivo: string) => never = falloEn(", ficha");
    soloCampos(datos.ficha, ["titulo", "descripcion", "archivo", "provisional"], avisar);
    textos(datos.ficha, datos.ficha.provisional ? ["titulo", "descripcion"] : ["titulo", "descripcion", "archivo"], avisar);
  }
  if (datos.reto) {
    const avisar: (motivo: string) => never = falloEn(", reto");
    soloCampos(datos.reto, ["titulo", "descripcion", "url"], avisar);
    textos(datos.reto, ["titulo", "descripcion", "url"], avisar);
  }

  return { ...datos, id, tema, url, unidad, frases, refuerzos };
}

export const practicas = Object.entries(import.meta.glob<Practica>("./**/*.json", { eager: true, import: "default" })).map(
  ([ruta, datos]) => preparar(ruta.replace(/^\.\/|\.json$/g, ""), datos),
);

export interface TarjetaPractica {
  // Solo en las prácticas propias del tema, que se abren dentro de su pestaña «Práctica».
  id?: string;
  titulo: string;
  texto: string;
  url: string;
  numFrases?: number;
  // Grupos de errores que trabaja: el tema enlaza cada uno directamente.
  grupos: string[];
}

// Tarjetas de práctica de un tema: las suyas o, si no tiene ninguna, la provisional de su archivo de datos.
export function tarjetasDePractica(unidad: Unidad): TarjetaPractica[] {
  const nuevas = practicas
    .filter((practica) => practica.tema === unidad.slug)
    .map(({ id, titulo, descripcion, url, frases, grupos }) => ({
      id,
      titulo,
      texto: descripcion,
      url,
      numFrases: frases.length,
      grupos: grupos.map((grupo) => grupo.id),
    }));
  const { practica } = unidad;
  if (!practica || (!practica.propia && nuevas.length)) return nuevas;
  const id = practica.propia ? practica.url.split("/").at(-2) : undefined;
  return [{ ...practica, id, grupos: [] }, ...nuevas];
}
