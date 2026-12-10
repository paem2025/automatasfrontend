import type { DefinicionAutomata } from "../tipos/simulacion";

export interface ParEstados {
  estadoA: string;
  estadoB: string;
}

export interface PasoTestigo {
  paso: number;
  simbolo: string;
  desde: ParEstados;
  hasta: ParEstados;
}

export interface ResultadoEquivalencia {
  equivalentes: boolean;
  /** null si no existe testigo; [] representa la palabra vacía ε. */
  palabraTestigo: string[] | null;
  inicial: ParEstados;
  final: ParEstados | null;
  aceptaA: boolean | null;
  aceptaB: boolean | null;
  pasos: PasoTestigo[];
  /** Pares descubiertos por la búsqueda, incluidos los que quedan en la cola. */
  paresVisitados: ParEstados[];
}

interface AutomataIndexado {
  finales: Set<string>;
  delta: Map<string, Map<string, string>>;
}

interface NodoBusqueda {
  par: ParEstados;
  anterior: number | null;
  simbolo: string | null;
}

function indexarAutomata(automata: DefinicionAutomata, nombre: string): AutomataIndexado {
  const fallar = (mensaje: string): never => {
    throw new Error(`El autómata ${nombre} no es un AFD válido: ${mensaje}`);
  };
  const estados = new Set(automata.states);
  const alfabeto = new Set(automata.alphabet);
  const finales = new Set(automata.finalStates);

  if (estados.size === 0) fallar("debe tener al menos un estado.");
  if (estados.size !== automata.states.length) fallar("hay estados duplicados.");
  if (alfabeto.size !== automata.alphabet.length) fallar("hay símbolos duplicados en el alfabeto.");
  if (finales.size !== automata.finalStates.length) fallar("hay estados de aceptación duplicados.");
  if (!estados.has(automata.initialState)) fallar("el estado inicial no pertenece a Q.");
  for (const estado of finales) {
    if (!estados.has(estado)) fallar(`el estado de aceptación «${estado}» no pertenece a Q.`);
  }
  if (automata.sinkState !== undefined && !estados.has(automata.sinkState)) {
    fallar("el estado de rechazo permanente no pertenece a Q.");
  }

  const delta = new Map<string, Map<string, string>>(
    automata.states.map((estado) => [estado, new Map<string, string>()])
  );
  for (const transicion of automata.transitions) {
    const fila = delta.get(transicion.from);
    if (!fila) fallar(`el origen «${transicion.from}» de una transición no pertenece a Q.`);
    if (!estados.has(transicion.to)) fallar(`el destino «${transicion.to}» de una transición no pertenece a Q.`);
    if (!alfabeto.has(transicion.symbol)) fallar(`el símbolo «${transicion.symbol}» de una transición no pertenece a Σ.`);
    if (fila!.has(transicion.symbol)) {
      fallar(`hay más de una transición para (${transicion.from}, ${transicion.symbol}).`);
    }
    // Las transiciones implicit completan δ y tienen el mismo efecto formal.
    fila!.set(transicion.symbol, transicion.to);
  }
  for (const estado of automata.states) {
    const fila = delta.get(estado)!;
    for (const simbolo of automata.alphabet) {
      if (!fila.has(simbolo)) fallar(`la función δ está incompleta: falta (${estado}, ${simbolo}).`);
    }
  }
  return { finales, delta };
}

/**
 * Decide L(A) = L(B) buscando un estado de aceptación en el producto de
 * diferencia simétrica. Ambos AFD deben ser completos y compartir Σ.
 * BFS devuelve un testigo de longitud mínima cuando existe una diferencia.
 */
export function compararAutomatas(a: DefinicionAutomata, b: DefinicionAutomata): ResultadoEquivalencia {
  const modeloA = indexarAutomata(a, "A");
  const modeloB = indexarAutomata(b, "B");
  const alfabetoB = new Set(b.alphabet);
  if (a.alphabet.length !== b.alphabet.length || a.alphabet.some((simbolo) => !alfabetoB.has(simbolo))) {
    throw new Error("Los autómatas deben compartir el mismo conjunto de símbolos Σ para compararlos.");
  }

  const inicial = { estadoA: a.initialState, estadoB: b.initialState };
  const clave = (par: ParEstados): string => JSON.stringify([par.estadoA, par.estadoB]);
  const nodos: NodoBusqueda[] = [{ par: inicial, anterior: null, simbolo: null }];
  const visitados = new Set([clave(inicial)]);

  for (let indice = 0; indice < nodos.length; indice += 1) {
    const { par } = nodos[indice];
    const aceptaA = modeloA.finales.has(par.estadoA);
    const aceptaB = modeloB.finales.has(par.estadoB);
    if (aceptaA !== aceptaB) {
      const recorrido: Omit<PasoTestigo, "paso">[] = [];
      let posicion = indice;
      while (nodos[posicion].anterior !== null) {
        const nodo = nodos[posicion];
        const anterior = nodo.anterior!;
        recorrido.push({ simbolo: nodo.simbolo!, desde: nodos[anterior].par, hasta: nodo.par });
        posicion = anterior;
      }
      recorrido.reverse();
      const pasos = recorrido.map((paso, orden) => ({ ...paso, paso: orden + 1 }));
      return {
        equivalentes: false,
        palabraTestigo: pasos.map((paso) => paso.simbolo),
        inicial,
        final: par,
        aceptaA,
        aceptaB,
        pasos,
        paresVisitados: nodos.map((nodo) => nodo.par)
      };
    }

    for (const simbolo of a.alphabet) {
      const siguiente = {
        estadoA: modeloA.delta.get(par.estadoA)!.get(simbolo)!,
        estadoB: modeloB.delta.get(par.estadoB)!.get(simbolo)!
      };
      const identificador = clave(siguiente);
      if (!visitados.has(identificador)) {
        visitados.add(identificador);
        nodos.push({ par: siguiente, anterior: indice, simbolo });
      }
    }
  }

  return {
    equivalentes: true,
    palabraTestigo: null,
    inicial,
    final: null,
    aceptaA: null,
    aceptaB: null,
    pasos: [],
    paresVisitados: nodos.map((nodo) => nodo.par)
  };
}
