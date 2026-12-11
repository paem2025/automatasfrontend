import type { DefinicionAutomata } from "../tipos/simulacion";

export type TipoVarianteRed = "renombrado" | "retornoIncorrecto";

/** Crea una variante didáctica independiente sin alterar el modelo recibido. */
export function crearVarianteRed(automata: DefinicionAutomata, tipo: TipoVarianteRed): DefinicionAutomata {
  const copia: DefinicionAutomata = {
    ...automata,
    states: [...automata.states],
    alphabet: [...automata.alphabet],
    finalStates: [...automata.finalStates],
    transitions: automata.transitions.map((transicion) => ({ ...transicion }))
  };

  if (tipo === "retornoIncorrecto") {
    const simbolo = "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER";
    const originales = copia.transitions.filter((transicion) => transicion.from === "q8" && transicion.symbol === simbolo);
    if (!["q8", "qError", "qFinal"].every((estado) => automata.states.includes(estado)) ||
        !automata.alphabet.includes(simbolo) || originales.length !== 1 || originales[0].to !== "qError" ||
        automata.finalStates.includes("qError") || !automata.finalStates.includes("qFinal")) {
      throw new Error("La variante requiere δ(q8, GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER) = qError, con qError fuera de F y qFinal en F.");
    }
    // Regresión deliberada: se modifica sólo esta transición, no la aceptación.
    originales[0].to = "qFinal";
    return {
      ...copia,
      id: `${automata.id}-retorno-incorrecto`,
      name: "Variante: aceptar un gateway de retorno incorrecto"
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
