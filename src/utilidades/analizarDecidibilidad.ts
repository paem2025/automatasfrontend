import { DefinicionAutomata, TransicionAutomata } from "../tipos/simulacion";

export interface PasoDecisor {
  paso: number;
  estadoActual: string;
  simboloLeido: string;
  nuevoEstado: string;
}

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
}

export function analizarDecidibilidad(
  automata: DefinicionAutomata,
  traza: TransicionAutomata[]
): ResultadoAnalisisDecidibilidad {
  const palabra = traza.map((transicion) => transicion.symbol);
  const pasos: PasoDecisor[] = [];
  let estadoAlcanzado = automata.initialState;

  for (const simbolo of palabra) {
    const transicion = automata.transitions.find(
      (candidata) => candidata.from === estadoAlcanzado && candidata.symbol === simbolo
    );
    if (!transicion) {
      break;
    }

    pasos.push({
      paso: pasos.length + 1,
      estadoActual: estadoAlcanzado,
      simboloLeido: simbolo,
      nuevoEstado: transicion.to
    });
    estadoAlcanzado = transicion.to;
  }

  const perteneceAFinales = automata.finalStates.includes(estadoAlcanzado);
  const cantidadPasos = pasos.length;
  const simbolosProcesados = cantidadPasos;
  const simbolosPendientes = Math.max(0, palabra.length - simbolosProcesados);
  const seDetuvo = simbolosPendientes === 0;
  const produjoRespuesta = seDetuvo;

  return {
    palabra,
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
    conclusionTerminacion:
      "La entrada es finita y el procedimiento procesa un símbolo por paso. Después de procesar todos los símbolos alcanza un estado y produce una respuesta. Por lo tanto, el procedimiento siempre termina."
  };
}
