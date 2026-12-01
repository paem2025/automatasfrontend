import {
  DefinicionAutomata,
  TransicionDefinicionAutomata
} from "../tipos/simulacion";

export interface FuncionTransicionIndexada {
  indice: Map<string, TransicionDefinicionAutomata>;
  entradasConstruidas: number;
}

export function crearClaveTransicion(estado: string, simbolo: string): string {
  return JSON.stringify([estado, simbolo]);
}

export function indexarFuncionTransicion(
  automata: DefinicionAutomata
): FuncionTransicionIndexada {
  const indice = new Map<string, TransicionDefinicionAutomata>();

  for (const transicion of automata.transitions) {
    indice.set(
      crearClaveTransicion(transicion.from, transicion.symbol),
      transicion
    );
  }

  return {
    indice,
    entradasConstruidas: automata.transitions.length
  };
}
