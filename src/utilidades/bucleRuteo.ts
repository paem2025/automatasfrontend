// Modelo didáctico estático y determinista. Decidir entrega, descarte o ciclo
// es posible porque sus configuraciones son finitas, incluso sin TTL.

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
export const MAX_SALTOS_VISIBLES = 7;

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
  /** Un descarte es un paso de procesamiento, no un salto a otro nodo. */
  descartado: boolean;
}

export interface EstadoBucle {
  nodo: NodoBucle;
  ttl: number | null;
  /** Pasos de procesamiento, incluido el eventual descarte sin movimiento. */
  paso: number;
  saltosRealizados: number;
  vueltas: number;
  resultado: ResultadoBucle;
  /** Primer paso de cada configuración única. No se guardan las repeticiones. */
  configuraciones: Readonly<Record<string, number>>;
  /** Sólo el historial visible; los contadores acumulados no dependen de él. */
  saltos: SaltoBucle[];
  repeticionDe?: number;
}

export function claveConfiguracion(nodo: NodoBucle, ttl: number | null): string {
  return ttl === null ? nodo : `${nodo}|TTL=${ttl}`;
}

export function estadoInicialBucle(ttlInicial: number | null): EstadoBucle {
  if (ttlInicial !== null && (!Number.isInteger(ttlInicial) || ttlInicial < 1 || ttlInicial > 255)) {
    throw new Error("El TTL inicial debe ser un entero entre 1 y 255, o null para el modelo hipotético sin TTL.");
  }
  return {
    nodo: "PC1",
    ttl: ttlInicial,
    paso: 0,
    saltosRealizados: 0,
    vueltas: 0,
    resultado: "EN_CURSO",
    configuraciones: { [claveConfiguracion("PC1", ttlInicial)]: 0 },
    saltos: []
  };
}

export function siguienteSalto(nodo: NodoBucle, modo: ModoRutas): NodoBucle | null {
  if (nodo === "PC1") return "R1";
  if (nodo === "PC2") return null;
  return tablasRuteo[modo].find(item => item.router === nodo)?.siguienteSalto ?? null;
}

const esRouter = (nodo: NodoBucle) => nodo === "R1" || nodo === "R2";

/**
 * Cada router decrementa el TTL ANTES de reenviar. Si se agota, el paquete
 * permanece en ese router y se descarta: no hubo un salto adicional.
 * PC1 → R1 no decrementa TTL. Las rutas y los demás datos del paquete son fijos.
 */
export function avanzarBucle(estado: EstadoBucle, modo: ModoRutas, detectarCiclos: boolean): EstadoBucle {
  if (estado.resultado !== "EN_CURSO") return estado;
  const siguiente = siguienteSalto(estado.nodo, modo);
  if (siguiente === null) return { ...estado, resultado: "ENTREGADO" };

  const ttl = estado.ttl !== null && esRouter(estado.nodo) ? estado.ttl - 1 : estado.ttl;
  const descartado = ttl === 0;
  const hacia = descartado ? estado.nodo : siguiente;
  const paso = estado.paso + 1;
  const salto: SaltoBucle = { paso, desde: estado.nodo, hacia, ttl, descartado };
  const clave = claveConfiguracion(hacia, ttl);
  const vistoEn = estado.configuraciones[clave];
  const base: EstadoBucle = {
    ...estado,
    nodo: hacia,
    ttl,
    paso,
    saltosRealizados: estado.saltosRealizados + (descartado ? 0 : 1),
    vueltas: estado.vueltas + (!descartado && estado.nodo === "R2" && hacia === "R1" ? 1 : 0),
    saltos: [...estado.saltos, salto].slice(-MAX_SALTOS_VISIBLES),
    configuraciones: vistoEn === undefined ? { ...estado.configuraciones, [clave]: paso } : estado.configuraciones
  };

  if (descartado) return { ...base, resultado: "TTL_AGOTADO" };
  if (hacia === "PC2") return { ...base, resultado: "ENTREGADO" };
  if (detectarCiclos && vistoEn !== undefined) {
    return { ...base, resultado: "CICLO_DETECTADO", repeticionDe: vistoEn };
  }
  return base;
}

/**
 * Ayuda de pruebas: un presupuesto de pasos detiene la observación, no decide
 * el resultado. Si se agota ese presupuesto, el estado sigue siendo EN_CURSO.
 */
export function ejecutarBucle(modo: ModoRutas, ttlInicial: number | null, detectarCiclos: boolean, limitePasos: number): EstadoBucle {
  if (!Number.isSafeInteger(limitePasos) || limitePasos < 0) {
    throw new Error("El límite de observación debe ser un entero no negativo.");
  }
  let estado = estadoInicialBucle(ttlInicial);
  while (estado.resultado === "EN_CURSO" && estado.paso < limitePasos) {
    estado = avanzarBucle(estado, modo, detectarCiclos);
  }
  return estado;
}
