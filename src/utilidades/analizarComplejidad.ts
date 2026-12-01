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
  validacionAfd: {
    esDeterminista: boolean;
    esTotal: boolean;
    referenciasValidas: boolean;
    esAfdValido: boolean;
    combinacionesEsperadas: number;
  };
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
  const validacionAfd = validarDefinicionAfd(automata);

  return {
    validacionAfd,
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

export function validarDefinicionAfd(
  automata: DefinicionAutomata
): ResultadoAnalisisComplejidad["validacionAfd"] {
  const cantidadPorPar = new Map<string, number>();

  for (const transicion of automata.transitions) {
    const clave = crearClaveTransicion(transicion.from, transicion.symbol);
    cantidadPorPar.set(clave, (cantidadPorPar.get(clave) ?? 0) + 1);
  }

  const combinacionesEsperadas = automata.states.length * automata.alphabet.length;
  const esDeterminista = Array.from(cantidadPorPar.values()).every(
    (cantidad) => cantidad === 1
  );
  const esTotal = automata.states.every((estado) =>
    automata.alphabet.every(
      (simbolo) => cantidadPorPar.get(crearClaveTransicion(estado, simbolo)) === 1
    )
  );
  const estados = new Set(automata.states);
  const alfabeto = new Set(automata.alphabet);
  const referenciasValidas =
    estados.has(automata.initialState)
    && automata.finalStates.every((estado) => estados.has(estado))
    && automata.transitions.every(
      (transicion) => estados.has(transicion.from)
        && estados.has(transicion.to)
        && alfabeto.has(transicion.symbol)
    );

  return {
    esDeterminista,
    esTotal,
    referenciasValidas,
    esAfdValido: esDeterminista && esTotal && referenciasValidas,
    combinacionesEsperadas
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
