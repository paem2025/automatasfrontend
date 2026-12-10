// Modelo didáctico de un bucle de ruteo entre dos routers.
// Sirve para mostrar el problema de la parada: sin TTL una ejecución puede no terminar nunca.

export type NodoBucle = "PC1" | "R1" | "R2" | "PC2";
export type ModoRutas = "correcto" | "bucle";
export type ResultadoBucle = "EN_CURSO" | "ENTREGADO" | "TTL_AGOTADO" | "CICLO_DETECTADO";

export interface FilaTablaRuteo {
  router: "R1" | "R2";
  destino: string;
  siguienteSalto: NodoBucle;
  correcta: boolean;
}

export const RED_DESTINO = "10.0.0.0/24";

export const tablasRuteo: Record<ModoRutas, FilaTablaRuteo[]> = {
  correcto: [
    { router: "R1", destino: RED_DESTINO, siguienteSalto: "R2", correcta: true },
    { router: "R2", destino: RED_DESTINO, siguienteSalto: "PC2", correcta: true }
  ],
  bucle: [
    { router: "R1", destino: RED_DESTINO, siguienteSalto: "R2", correcta: true },
    { router: "R2", destino: RED_DESTINO, siguienteSalto: "R1", correcta: false }
  ]
};

export interface SaltoBucle {
  paso: number;
  desde: NodoBucle;
  hacia: NodoBucle;
  ttl: number | null;
}

export interface EstadoBucle {
  nodo: NodoBucle;
  ttl: number | null;
  paso: number;
  resultado: ResultadoBucle;
  /** Configuraciones (nodo + contenido del paquete) por las que ya pasó la ejecución. */
  configuraciones: string[];
  saltos: SaltoBucle[];
  /** Paso en el que apareció por primera vez la configuración que se repitió. */
  repeticionDe?: number;
}

export function claveConfiguracion(nodo: NodoBucle, ttl: number | null): string {
  return ttl === null ? nodo : `${nodo}|TTL=${ttl}`;
}

export function estadoInicialBucle(ttlInicial: number | null): EstadoBucle {
  return {
    nodo: "PC1",
    ttl: ttlInicial,
    paso: 0,
    resultado: "EN_CURSO",
    configuraciones: [claveConfiguracion("PC1", ttlInicial)],
    saltos: []
  };
}

export function siguienteSalto(nodo: NodoBucle, modo: ModoRutas): NodoBucle | null {
  if (nodo === "PC1") return "R1";
  if (nodo === "PC2") return null;
  const fila = tablasRuteo[modo].find(item => item.router === nodo);
  return fila?.siguienteSalto ?? null;
}

const esRouter = (nodo: NodoBucle) => nodo === "R1" || nodo === "R2";

/**
 * Avanza un salto. Cada router que recibe el paquete decrementa el TTL;
 * si llega a cero lo descarta (ICMP Time Exceeded).
 */
export function avanzarBucle(estado: EstadoBucle, modo: ModoRutas, detectarCiclos: boolean): EstadoBucle {
  if (estado.resultado !== "EN_CURSO") return estado;
  const hacia = siguienteSalto(estado.nodo, modo);
  if (hacia === null) return { ...estado, resultado: "ENTREGADO" };

  const ttl = estado.ttl !== null && esRouter(hacia) ? estado.ttl - 1 : estado.ttl;
  const paso = estado.paso + 1;
  const salto: SaltoBucle = { paso, desde: estado.nodo, hacia, ttl };
  const clave = claveConfiguracion(hacia, ttl);
  const base: EstadoBucle = {
    ...estado,
    nodo: hacia,
    ttl,
    paso,
    saltos: [...estado.saltos, salto],
    configuraciones: [...estado.configuraciones, clave]
  };

  if (hacia === "PC2") return { ...base, resultado: "ENTREGADO" };
  if (ttl !== null && ttl <= 0) return { ...base, resultado: "TTL_AGOTADO" };

  const vistoEn = estado.configuraciones.indexOf(clave);
  if (detectarCiclos && vistoEn >= 0) {
    return { ...base, resultado: "CICLO_DETECTADO", repeticionDe: vistoEn };
  }
  return base;
}

/** Ejecuta hasta terminar o hasta agotar el límite de pasos que el observador está dispuesto a esperar. */
export function ejecutarBucle(modo: ModoRutas, ttlInicial: number | null, detectarCiclos: boolean, limitePasos: number): EstadoBucle {
  let estado = estadoInicialBucle(ttlInicial);
  while (estado.resultado === "EN_CURSO" && estado.paso < limitePasos) {
    estado = avanzarBucle(estado, modo, detectarCiclos);
  }
  return estado;
}
