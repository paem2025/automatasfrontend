import type {
  ConfiguracionPc,
  EstadoServicioDestino,
  RespuestaSimulacion,
  SolicitudSimulacion
} from "../tipos/simulacion";

export interface DestinoVerificacion {
  nombre: string;
  pc2: ConfiguracionPc;
  estadoServicio: EstadoServicioDestino;
}

export type EstadoDestino = "no_evaluado" | "cumple" | "fallo_red" | "fallo_protocolo" | "sin_respuesta";

export interface FilaVerificacion {
  destino: DestinoVerificacion;
  estado: EstadoDestino;
  motivo: string;
}

export interface ResultadoVerificacion {
  decision: "todos_cumplen" | "hay_fallo" | "inconcluso";
  filas: FilaVerificacion[];
  /** Destinos con respuesta del simulador; no incluye peticiones fallidas. */
  evaluados: number;
}

type RespuestaDestino = Pick<RespuestaSimulacion, "networkAccepted" | "protocolAccepted" | "reason">;
type SimularDestino = (solicitud: SolicitudSimulacion, signal?: AbortSignal) => Promise<RespuestaDestino>;

/** Comprueba la misma propiedad para cada destino; el primer contraejemplo basta para responder «no». */
export async function verificarDestinos(
  base: SolicitudSimulacion,
  destinos: readonly DestinoVerificacion[],
  simular: SimularDestino,
  { signal }: { signal?: AbortSignal } = {}
): Promise<ResultadoVerificacion> {
  signal?.throwIfAborted();
  const filas: FilaVerificacion[] = destinos.map(destino => ({ destino, estado: "no_evaluado", motivo: "" }));
  let evaluados = 0;

  for (const fila of filas) {
    signal?.throwIfAborted();
    const { destino } = fila;
    let respuesta: RespuestaDestino;
    try {
      respuesta = await simular({
        ...base,
        pc2: destino.pc2,
        packet: { ...base.packet, destinationService: destino.estadoServicio }
      }, signal);
    } catch (error) {
      signal?.throwIfAborted();
      fila.estado = "sin_respuesta";
      fila.motivo = error instanceof Error ? error.message : "No se obtuvo un resultado del simulador.";
      return { decision: "inconcluso", filas, evaluados };
    }
    signal?.throwIfAborted();
    evaluados++;
    // PC2 es el rol del destino en la simulación original, no el nombre de este equipo.
    fila.motivo = respuesta.reason.replace(/\bPC2\b/g, () => destino.nombre);
    fila.estado = !respuesta.networkAccepted ? "fallo_red"
      : !respuesta.protocolAccepted ? "fallo_protocolo"
      : "cumple";
    if (fila.estado !== "cumple") return { decision: "hay_fallo", filas, evaluados };
  }
  // La interfaz requiere al menos un destino para emitir un diagnóstico práctico.
  return { decision: filas.length ? "todos_cumplen" : "inconcluso", filas, evaluados };
}
