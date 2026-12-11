import { describe, expect, it } from "vitest";
import type { DefinicionAutomata } from "../tipos/simulacion";
import { compararAutomatas } from "./compararAutomatas";
import { crearVarianteRed } from "./variantesRed";

function crearAutomata(
  states: string[],
  alphabet: string[],
  finalStates: string[],
  destino: (estado: string, simbolo: string) => string,
  initialState = states[0]
): DefinicionAutomata {
  return {
    id: "prueba", name: "AFD de prueba", states, alphabet, initialState, finalStates,
    transitions: states.flatMap((from) => alphabet.map((symbol) => ({ from, symbol, to: destino(from, symbol) })))
  };
}

function acepta(automata: DefinicionAutomata, palabra: string[]): boolean {
  let estado = automata.initialState;
  for (const simbolo of palabra) {
    const transicion = automata.transitions.find((paso) => paso.from === estado && paso.symbol === simbolo);
    if (!transicion) throw new Error("El caso de prueba contiene una transición inexistente.");
    estado = transicion.to;
  }
  return automata.finalStates.includes(estado);
}

function modeloBase(): DefinicionAutomata {
  return crearAutomata(["s", "f"], ["x"], ["f"], () => "f");
}

describe("compararAutomatas", () => {
  it("reconoce el mismo lenguaje aunque cambien los nombres de todos los estados", () => {
    const a = modeloBase();
    const b = crearVarianteRed(a, "renombrado");
    expect(compararAutomatas(a, b)).toMatchObject({
      equivalentes: true, palabraTestigo: null, final: null,
      aceptaA: null, aceptaB: null, pasos: [],
      paresVisitados: [{ estadoA: "s", estadoB: "b0" }, { estadoA: "f", estadoB: "b1" }]
    });
  });

  it("reconoce el mismo lenguaje con distinta cantidad de estados y estados inalcanzables", () => {
    const a = crearAutomata(["unico"], ["x"], ["unico"], () => "unico");
    const b = crearAutomata(["par", "impar", "inalcanzable"], ["x"], ["par", "impar"],
      (estado) => estado === "par" ? "impar" : estado === "impar" ? "par" : "inalcanzable");
    const resultado = compararAutomatas(a, b);
    expect(resultado.equivalentes).toBe(true);
    expect(resultado.paresVisitados).toHaveLength(2);
  });

  it("termina frente a ciclos sin volver a visitar los mismos pares", () => {
    const a = crearAutomata(["a0", "a1"], ["x", "y"], [], (estado) => estado === "a0" ? "a1" : "a0");
    const resultado = compararAutomatas(a, a);
    expect(resultado.equivalentes).toBe(true);
    expect(resultado.paresVisitados).toEqual([
      { estadoA: "a0", estadoB: "a0" }, { estadoA: "a1", estadoB: "a1" }
    ]);
  });

  it("devuelve ε si los estados iniciales difieren en su aceptación", () => {
    const a = crearAutomata(["s"], ["x"], ["s"], () => "s");
    const b = crearAutomata(["s"], ["x"], [], () => "s");
    expect(compararAutomatas(a, b)).toEqual({
      equivalentes: false, palabraTestigo: [], inicial: { estadoA: "s", estadoB: "s" },
      final: { estadoA: "s", estadoB: "s" }, aceptaA: true, aceptaB: false,
      pasos: [], paresVisitados: [{ estadoA: "s", estadoB: "s" }]
    });
  });

  it("admite el alfabeto vacío y decide sobre ε", () => {
    const a = crearAutomata(["s"], [], [], () => "s");
    expect(compararAutomatas(a, a).equivalentes).toBe(true);
    expect(compararAutomatas(a, { ...a, finalStates: ["s"] }).palabraTestigo).toEqual([]);
  });

  it("entrega el testigo más corto aunque otra rama ofrezca uno más largo", () => {
    const a = crearAutomata(["s", "medio", "f", "error"], ["x", "y"], ["f"], (estado, simbolo) => {
      if (estado === "s") return simbolo === "x" ? "medio" : "f";
      if (estado === "medio" && simbolo === "x") return "f";
      return "error";
    });
    const b = crearAutomata(["rechazo"], ["x", "y"], [], () => "rechazo");
    const resultado = compararAutomatas(a, b);
    expect(resultado.palabraTestigo).toEqual(["y"]);
    expect(resultado.pasos).toEqual([{
      paso: 1, simbolo: "y", desde: { estadoA: "s", estadoB: "rechazo" },
      hasta: { estadoA: "f", estadoB: "rechazo" }
    }]);
    expect(acepta(a, resultado.palabraTestigo!)).not.toBe(acepta(b, resultado.palabraTestigo!));
  });

  it("no confunde un estado intermedio con un estado de aceptación", () => {
    const a = crearAutomata(["s", "medio", "f"], ["x"], ["f"],
      (estado) => estado === "s" ? "medio" : "f");
    const b = { ...a, finalStates: [] };
    const resultado = compararAutomatas(a, b);
    expect(resultado.palabraTestigo).toEqual(["x", "x"]);
    expect(resultado.pasos.map((paso) => paso.paso)).toEqual([1, 2]);
    expect(resultado.final).toEqual({ estadoA: "f", estadoB: "f" });
  });

  it("considera también las transiciones marcadas como implícitas", () => {
    const a = modeloBase();
    a.transitions = a.transitions.map((transicion) => ({ ...transicion, implicit: true }));
    const b = { ...a, finalStates: [] };
    expect(compararAutomatas(a, b).palabraTestigo).toEqual(["x"]);
  });

  it("acepta alfabetos con el mismo conjunto de símbolos en distinto orden", () => {
    const a = crearAutomata(["s"], ["x", "y"], [], () => "s");
    expect(compararAutomatas(a, { ...a, alphabet: ["y", "x"] }).equivalentes).toBe(true);
  });

  it("rechaza la comparación de alfabetos diferentes", () => {
    const a = modeloBase();
    const b = crearAutomata(["s"], ["y"], [], () => "s");
    expect(() => compararAutomatas(a, b)).toThrow(/mismo conjunto de símbolos/);
  });

  it("no colisiona pares cuyos identificadores contienen separadores", () => {
    const a = crearAutomata(["a|b", "a"], ["x"], ["a"], () => "a");
    const b = crearAutomata(["c", "b|c"], ["x"], [], () => "b|c");
    expect(compararAutomatas(a, b).palabraTestigo).toEqual(["x"]);
  });

  it("no modifica ninguna definición de entrada", () => {
    const a = modeloBase();
    const b = crearVarianteRed(a, "renombrado");
    const originalA = structuredClone(a);
    const originalB = structuredClone(b);
    for (const automata of [a, b]) {
      Object.freeze(automata.states);
      Object.freeze(automata.alphabet);
      Object.freeze(automata.finalStates);
      automata.transitions.forEach(Object.freeze);
      Object.freeze(automata.transitions);
      Object.freeze(automata);
    }
    compararAutomatas(a, b);
    expect(a).toEqual(originalA);
    expect(b).toEqual(originalB);
  });

  it("coincide con enumeración exhaustiva en 300 pares pequeños reproducibles", () => {
    let semilla = 1729;
    const aleatorio = (limite: number) => {
      semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0;
      return semilla % limite;
    };
    const generar = () => {
      const estados = Array.from({ length: 1 + aleatorio(3) }, (_valor, indice) => `r${indice}`);
      return crearAutomata(estados, ["x", "y"], estados.filter(() => aleatorio(3) === 0),
        () => estados[aleatorio(estados.length)], estados[aleatorio(estados.length)]);
    };
    // Un testigo mínimo no repite pares: basta enumerar longitudes < |QA|·|QB|.
    // El oráculo reproduce palabras, sin reutilizar la búsqueda de pares del motor.
    const testigoPorEnumeracion = (a: DefinicionAutomata, b: DefinicionAutomata) => {
      let palabras: string[][] = [[]];
      for (let longitud = 0; longitud < a.states.length * b.states.length; longitud += 1) {
        for (const palabra of palabras) {
          if (acepta(a, palabra) !== acepta(b, palabra)) return palabra;
        }
        palabras = palabras.flatMap((palabra) => a.alphabet.map((simbolo) => [...palabra, simbolo]));
      }
      return null;
    };
    for (let caso = 0; caso < 300; caso += 1) {
      const a = generar();
      const b = caso % 5 === 0 ? crearVarianteRed(a, "renombrado") : generar();
      const esperado = testigoPorEnumeracion(a, b);
      const resultado = compararAutomatas(a, b);
      expect(resultado.equivalentes, `par ${caso}`).toBe(esperado === null);
      expect(resultado.paresVisitados.length).toBeLessThanOrEqual(a.states.length * b.states.length);
      if (esperado === null) {
        expect(resultado.palabraTestigo).toBeNull();
      } else {
        expect(resultado.palabraTestigo).toHaveLength(esperado.length);
        expect(acepta(a, resultado.palabraTestigo!)).not.toBe(acepta(b, resultado.palabraTestigo!));
      }
    }
  });

  const invalidos: [string, (modelo: DefinicionAutomata) => void, RegExp][] = [
    ["sin estados", (a) => { a.states = []; }, /al menos un estado/],
    ["estado duplicado", (a) => { a.states.push("s"); }, /estados duplicados/],
    ["símbolo duplicado", (a) => { a.alphabet.push("x"); }, /símbolos duplicados/],
    ["inicial inexistente", (a) => { a.initialState = "inexistente"; }, /estado inicial/],
    ["final inexistente", (a) => { a.finalStates.push("inexistente"); }, /aceptación.*no pertenece/],
    ["final duplicado", (a) => { a.finalStates.push("f"); }, /aceptación duplicados/],
    ["rechazo inexistente", (a) => { a.sinkState = "inexistente"; }, /rechazo permanente/],
    ["origen inexistente", (a) => { a.transitions[0].from = "inexistente"; }, /origen/],
    ["destino inexistente", (a) => { a.transitions[0].to = "inexistente"; }, /destino/],
    ["símbolo fuera del alfabeto", (a) => { a.transitions[0].symbol = "y"; }, /símbolo.*no pertenece/],
    ["transición duplicada", (a) => { a.transitions.push({ ...a.transitions[0] }); }, /más de una transición/],
    ["no determinismo", (a) => { a.transitions.push({ from: "s", symbol: "x", to: "s" }); }, /más de una transición/],
    ["función incompleta", (a) => { a.transitions.pop(); }, /incompleta/]
  ];

  it.each(invalidos)("informa una definición inválida: %s", (_nombre, modificar, mensaje) => {
    const invalido = modeloBase();
    modificar(invalido);
    expect(() => compararAutomatas(invalido, modeloBase())).toThrow(mensaje);
    expect(() => compararAutomatas(modeloBase(), invalido)).toThrow(mensaje);
  });
});
