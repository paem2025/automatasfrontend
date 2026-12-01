import { DefinicionAutomata } from "../tipos/simulacion";
import {
  analizarComplejidadDecisor,
  ejecutarDecisorSecuencial,
  PasoDecisor,
  ResultadoAnalisisComplejidad
} from "./analizarComplejidad";

export type { PasoDecisor } from "./analizarComplejidad";

export interface ResultadoAnalisisDecidibilidad {
  palabra: string[];
  estadoInicial: string;
  estadoAlcanzado: string;
  estadosFinales: string[];
  perteneceAFinales: boolean;
  cantidadPasos: number;
  simbolosProcesados: number;
  simbolosPendientes: number;
  seDetuvo: boolean;
  produjoRespuesta: boolean;
  decision: "ACEPTAR" | "RECHAZAR";
  decidible: boolean;
  pasos: PasoDecisor[];
  conclusionTerminacion: string;
  complejidad: ResultadoAnalisisComplejidad;
}

export function analizarDecidibilidad(
  automata: DefinicionAutomata,
  palabra: string[]
): ResultadoAnalisisDecidibilidad {
  const ejecucion = ejecutarDecisorSecuencial(automata, palabra);
  const { estadoAlcanzado, pasos, simbolosProcesados, simbolosPendientes, seDetuvo } = ejecucion;
  const complejidad = analizarComplejidadDecisor(automata, palabra, ejecucion);

  const perteneceAFinales = automata.finalStates.includes(estadoAlcanzado);
  const cantidadPasos = pasos.length;
  const produjoRespuesta = seDetuvo;

  return {
    palabra: [...palabra],
    estadoInicial: automata.initialState,
    estadoAlcanzado,
    estadosFinales: [...automata.finalStates],
    perteneceAFinales,
    cantidadPasos,
    simbolosProcesados,
    simbolosPendientes,
    seDetuvo,
    produjoRespuesta,
    decision: perteneceAFinales ? "ACEPTAR" : "RECHAZAR",
    decidible: seDetuvo && produjoRespuesta,
    pasos,
    complejidad,
    conclusionTerminacion:
      "La entrada es finita y el procedimiento procesa un símbolo por paso. Después de procesar todos los símbolos alcanza un estado y produce una respuesta. Por lo tanto, el procedimiento siempre termina."
  };
}
