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
  perteneceAFinales: boolean | null;
  entradaValida: boolean;
  erroresEntrada: string[];
  cantidadPasos: number;
  simbolosProcesados: number;
  simbolosPendientes: number;
  seDetuvo: boolean;
  procesamientoCompleto: boolean;
  produjoRespuesta: boolean;
  decision: "ACEPTAR" | "RECHAZAR";
  problemaDecidible: true;
  pasos: PasoDecisor[];
  conclusionTerminacion: string;
  complejidad: ResultadoAnalisisComplejidad;
}

export function analizarDecidibilidad(
  automata: DefinicionAutomata,
  palabra: string[]
): ResultadoAnalisisDecidibilidad {
  const ejecucion = ejecutarDecisorSecuencial(automata, palabra);
  const {
    estadoAlcanzado,
    pasos,
    simbolosProcesados,
    simbolosPendientes,
    seDetuvo,
    procesamientoCompleto
  } = ejecucion;
  const complejidad = analizarComplejidadDecisor(automata, palabra, ejecucion);
  const simbolosFueraAlfabeto = Array.from(
    new Set(palabra.filter((simbolo) => !automata.alphabet.includes(simbolo)))
  );
  const erroresEntrada = [...complejidad.validacionAfd.errores];

  if (simbolosFueraAlfabeto.length > 0) {
    erroresEntrada.push(
      `w contiene símbolos que no pertenecen a Σ: ${simbolosFueraAlfabeto.join(", ")}.`
    );
  }

  const entradaValida = complejidad.validacionAfd.esAfdValido && simbolosFueraAlfabeto.length === 0;
  const puedeEvaluarEstadoFinal = entradaValida && procesamientoCompleto;
  const perteneceAFinales = puedeEvaluarEstadoFinal
    ? automata.finalStates.includes(estadoAlcanzado)
    : null;
  const cantidadPasos = pasos.length;
  const produjoRespuesta = seDetuvo;
  const decision = puedeEvaluarEstadoFinal && perteneceAFinales
    ? "ACEPTAR"
    : "RECHAZAR";

  return {
    palabra: [...palabra],
    estadoInicial: automata.initialState,
    estadoAlcanzado,
    estadosFinales: [...automata.finalStates],
    perteneceAFinales,
    entradaValida,
    erroresEntrada,
    cantidadPasos,
    simbolosProcesados,
    simbolosPendientes,
    seDetuvo,
    procesamientoCompleto,
    produjoRespuesta,
    decision,
    problemaDecidible: true,
    pasos,
    complejidad,
    conclusionTerminacion: construirConclusionTerminacion(
      entradaValida,
      procesamientoCompleto,
      palabra.length,
      simbolosProcesados
    )
  };
}

function construirConclusionTerminacion(
  entradaValida: boolean,
  procesamientoCompleto: boolean,
  longitudPalabra: number,
  simbolosProcesados: number
): string {
  if (!entradaValida) {
    return "La validación de ⟨B, w⟩ terminó y detectó una codificación inválida o un símbolo fuera de Σ. El decisor responde RECHAZAR porque la entrada no pertenece a A_AFD. Por lo tanto, también termina sobre entradas mal formadas.";
  }

  if (!procesamientoCompleto) {
    return `La ejecución se detuvo de forma controlada después de procesar ${simbolosProcesados} de ${longitudPalabra} símbolos. Como no consumió toda w, la entrada se rechaza de forma segura.`;
  }

  return `Para toda entrada válida ⟨B, w⟩, la palabra w es finita y el AFD procesa exactamente un símbolo por paso. Esta ejecución consumió sus ${longitudPalabra} símbolos y alcanzó un estado. Por lo tanto, el procedimiento siempre termina y A_AFD es decidible.`;
}
