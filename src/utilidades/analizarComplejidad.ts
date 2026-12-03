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
  procesamientoCompleto: boolean;
}

export interface ResultadoAnalisisComplejidad {
  validacionAfd: {
    esDeterminista: boolean;
    esTotal: boolean;
    referenciasValidas: boolean;
    esAfdValido: boolean;
    combinacionesEsperadas: number;
    errores: string[];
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
    memoriaAdicional: "O(m)";
    supuestoAcceso: "O(1) esperado por consulta";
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
      ordenConIndiceReutilizado: "O(n)",
      memoriaAdicional: "O(m)",
      supuestoAcceso: "O(1) esperado por consulta"
    },
    resultadosEquivalentes:
      secuencial.estadoAlcanzado === indexado.estadoAlcanzado
      && secuencial.simbolosProcesados === indexado.simbolosProcesados
      && secuencial.procesamientoCompleto === indexado.procesamientoCompleto
      && secuencial.seDetuvo === indexado.seDetuvo,
    estadoSecuencial: secuencial.estadoAlcanzado,
    estadoIndexado: indexado.estadoAlcanzado
  };
}

export function validarDefinicionAfd(
  automata: DefinicionAutomata
): ResultadoAnalisisComplejidad["validacionAfd"] {
  const cantidadPorPar = new Map<string, number>();
  const errores: string[] = [];

  for (const transicion of automata.transitions) {
    const clave = crearClaveTransicion(transicion.from, transicion.symbol);
    cantidadPorPar.set(clave, (cantidadPorPar.get(clave) ?? 0) + 1);
  }

  const estadosUnicos = new Set(automata.states);
  const alfabetoUnico = new Set(automata.alphabet);
  const finalesUnicos = new Set(automata.finalStates);
  const combinacionesEsperadas = estadosUnicos.size * alfabetoUnico.size;
  const esDeterminista = Array.from(cantidadPorPar.values()).every(
    (cantidad) => cantidad === 1
  );
  const esTotal = Array.from(estadosUnicos).every((estado) =>
    Array.from(alfabetoUnico).every(
      (simbolo) => cantidadPorPar.get(crearClaveTransicion(estado, simbolo)) === 1
    )
  );
  const referenciasValidas =
    estadosUnicos.has(automata.initialState)
    && automata.finalStates.every((estado) => estadosUnicos.has(estado))
    && (!automata.sinkState || estadosUnicos.has(automata.sinkState))
    && automata.transitions.every(
      (transicion) => estadosUnicos.has(transicion.from)
        && estadosUnicos.has(transicion.to)
        && alfabetoUnico.has(transicion.symbol)
    );
  const conjuntosValidos =
    automata.states.length > 0
    && automata.alphabet.length > 0
    && estadosUnicos.size === automata.states.length
    && alfabetoUnico.size === automata.alphabet.length
    && finalesUnicos.size === automata.finalStates.length;

  if (automata.states.length === 0) errores.push("Q debe contener al menos un estado.");
  if (automata.alphabet.length === 0) errores.push("Σ debe contener al menos un símbolo.");
  if (estadosUnicos.size !== automata.states.length) errores.push("Q contiene estados repetidos.");
  if (alfabetoUnico.size !== automata.alphabet.length) errores.push("Σ contiene símbolos repetidos.");
  if (finalesUnicos.size !== automata.finalStates.length) errores.push("F contiene estados repetidos.");
  if (!referenciasValidas) errores.push("El estado inicial, F, el sumidero o alguna transición referencia elementos fuera de Q o Σ.");
  if (!esDeterminista) errores.push("Existe más de una transición para algún par (q, a).");
  if (!esTotal) errores.push("Falta definir δ(q, a) para al menos un par de Q × Σ.");

  return {
    esDeterminista,
    esTotal,
    referenciasValidas,
    esAfdValido: conjuntosValidos && esDeterminista && esTotal && referenciasValidas,
    combinacionesEsperadas,
    errores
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
    seDetuvo: true,
    procesamientoCompleto: simbolosPendientes === 0,
    ...metricas
  };
}
