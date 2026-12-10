import type { DefinicionAutomata } from "../tipos/simulacion";

export type TipoVarianteRed = "renombrado" | "aceptacionPrematura";

/** Crea una variante didáctica independiente sin alterar el modelo recibido. */
export function crearVarianteRed(automata: DefinicionAutomata, tipo: TipoVarianteRed): DefinicionAutomata {
  const copia: DefinicionAutomata = {
    ...automata,
    states: [...automata.states],
    alphabet: [...automata.alphabet],
    finalStates: [...automata.finalStates],
    transitions: automata.transitions.map((transicion) => ({ ...transicion }))
  };

  if (tipo === "aceptacionPrematura") {
    if (!automata.states.includes("q8") || automata.finalStates.includes("q8")) {
      throw new Error("La variante de aceptación prematura requiere que q8 exista y no pertenezca a F en el modelo de referencia.");
    }
    return {
      ...copia,
      id: `${automata.id}-aceptacion-prematura`,
      name: "Variante: aceptación antes de comprobar el retorno",
      finalStates: [...automata.finalStates, "q8"]
    };
  }

  if (tipo === "renombrado") {
    const nombres = new Map(automata.states.map((estado, indice) => [estado, `b${indice}`]));
    if (nombres.size !== automata.states.length) {
      throw new Error("No se pueden renombrar los estados: la definición contiene estados duplicados.");
    }
    const renombrar = (estado: string): string => {
      const nombre = nombres.get(estado);
      if (nombre === undefined) throw new Error(`No se puede renombrar «${estado}»: no pertenece a Q.`);
      return nombre;
    };
    return {
      ...copia,
      id: `${automata.id}-renombrado`,
      name: "Variante: mismos estados con otros nombres",
      states: copia.states.map(renombrar),
      initialState: renombrar(copia.initialState),
      finalStates: copia.finalStates.map(renombrar),
      transitions: copia.transitions.map((transicion) => ({
        ...transicion,
        from: renombrar(transicion.from),
        to: renombrar(transicion.to)
      })),
      ...(copia.sinkState === undefined ? {} : { sinkState: renombrar(copia.sinkState) })
    };
  }
  throw new Error("La variante de autómata solicitada no está disponible.");
}
