import { DefinicionAutomata } from "../tipos/simulacion";
import {
  crearClaveTransicion,
  indexarFuncionTransicion
} from "./indexarFuncionTransicion";

export interface PasoDecisor {
  paso: number;
  estadoActual: string;
  simboloLeido: string;
  nuevoEstado: string;
}

export interface EjecucionDecisor {
  estadoAlcanzado: string;
  pasos: PasoDecisor[];
  simbolosProcesados: number;
  simbolosPendientes: number;
  seDetuvo: boolean;
}

export interface ResultadoAnalisisComplejidad {
  tamanioEntrada: {
    n: number;
    estados: number;
    alfabeto: number;
    transiciones: number;
  };
  secuencial: {
    comparaciones: number;
    cotaSuperiorComparaciones: number;
    orden: "O(n·m)";
  };
  indexado: {
    entradasConstruidas: number;
    consultas: number;
    operacionesPrimeraEjecucion: number;
    operacionesConIndiceReutilizado: number;
    ordenPrimeraEjecucion: "O(m+n)";
    ordenConIndiceReutilizado: "O(n)";
  };
  resultadosEquivalentes: boolean;
  estadoSecuencial: string;
  estadoIndexado: string;
}

export interface EjecucionSecuencial extends EjecucionDecisor {
  comparaciones: number;
}

export interface EjecucionIndexada extends EjecucionDecisor {
  entradasConstruidas: number;
  consultas: number;
}

export function ejecutarDecisorSecuencial(
  automata: DefinicionAutomata,
  palabra: string[]
): EjecucionSecuencial {
  const pasos: PasoDecisor[] = [];
  let estadoAlcanzado = automata.initialState;
  let comparaciones = 0;

  for (const simbolo of palabra) {
    let transicionEncontrada = null;

    for (const candidata of automata.transitions) {
      comparaciones += 1;
      if (candidata.from === estadoAlcanzado && candidata.symbol === simbolo) {
        transicionEncontrada = candidata;
        break;
      }
    }

    if (!transicionEncontrada) {
      break;
    }

    pasos.push({
      paso: pasos.length + 1,
      estadoActual: estadoAlcanzado,
      simboloLeido: simbolo,
      nuevoEstado: transicionEncontrada.to
    });
    estadoAlcanzado = transicionEncontrada.to;
  }

  return completarEjecucion(
    palabra.length,
    estadoAlcanzado,
    pasos,
    { comparaciones }
  );
}

export function ejecutarDecisorIndexado(
  automata: DefinicionAutomata,
  palabra: string[]
): EjecucionIndexada {
  const { indice, entradasConstruidas } = indexarFuncionTransicion(automata);
  const pasos: PasoDecisor[] = [];
  let estadoAlcanzado = automata.initialState;
  let consultas = 0;

  for (const simbolo of palabra) {
    consultas += 1;
    const transicion = indice.get(crearClaveTransicion(estadoAlcanzado, simbolo));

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

  return completarEjecucion(
    palabra.length,
    estadoAlcanzado,
    pasos,
    { entradasConstruidas, consultas }
  );
}

export function analizarComplejidadDecisor(
  automata: DefinicionAutomata,
  palabra: string[],
  ejecucionSecuencial?: EjecucionSecuencial
): ResultadoAnalisisComplejidad {
  const secuencial = ejecucionSecuencial ?? ejecutarDecisorSecuencial(automata, palabra);
  const indexado = ejecutarDecisorIndexado(automata, palabra);
  const n = palabra.length;
  const m = automata.transitions.length;

  return {
    tamanioEntrada: {
      n,
      estados: automata.states.length,
      alfabeto: automata.alphabet.length,
      transiciones: m
    },
    secuencial: {
      comparaciones: secuencial.comparaciones,
      cotaSuperiorComparaciones: n * m,
      orden: "O(n·m)"
    },
    indexado: {
      entradasConstruidas: indexado.entradasConstruidas,
      consultas: indexado.consultas,
      operacionesPrimeraEjecucion: indexado.entradasConstruidas + indexado.consultas,
      operacionesConIndiceReutilizado: indexado.consultas,
      ordenPrimeraEjecucion: "O(m+n)",
      ordenConIndiceReutilizado: "O(n)"
    },
    resultadosEquivalentes:
      secuencial.estadoAlcanzado === indexado.estadoAlcanzado
      && secuencial.simbolosProcesados === indexado.simbolosProcesados
      && secuencial.seDetuvo === indexado.seDetuvo,
    estadoSecuencial: secuencial.estadoAlcanzado,
    estadoIndexado: indexado.estadoAlcanzado
  };
}

function completarEjecucion<T extends object>(
  longitudPalabra: number,
  estadoAlcanzado: string,
  pasos: PasoDecisor[],
  metricas: T
): EjecucionDecisor & T {
  const simbolosProcesados = pasos.length;
  const simbolosPendientes = Math.max(0, longitudPalabra - simbolosProcesados);

  return {
    estadoAlcanzado,
    pasos,
    simbolosProcesados,
    simbolosPendientes,
    seDetuvo: simbolosPendientes === 0,
    ...metricas
  };
}
