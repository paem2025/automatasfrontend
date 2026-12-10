import { describe, expect, it } from "vitest";
import type { DefinicionAutomata } from "../tipos/simulacion";
import { compararAutomatas } from "./compararAutomatas";
import { crearVarianteRed } from "./variantesRed";

// La cadena aceptada y los estados siguen el modelo de red revisado del backend.
const palabraCompleta = [
  "IP_ORIGEN_OK", "IP_DESTINO_OK", "MASCARA_OK", "DISTINTA_RED", "GATEWAY_OK",
  "ARP_SOLICITUD", "ARP_RESPUESTA", "RUTA_OK", "DESTINO_ALCANZADO", "RETORNO_OK"
];
const estadosCamino = ["q0", "q1", "q2", "q3", "q4", "q5", "qArpEspera", "q6", "q7", "q8", "qFinal"];

function modeloRed(): DefinicionAutomata {
  const states = [...estadosCamino, "qError"];
  const alphabet = [...palabraCompleta,
    "IP_ORIGEN_INVALIDA", "IP_DESTINO_INVALIDA", "MASCARA_INVALIDA", "ROUTER_IP_INVALIDA",
    "IP_HOST_NO_UTILIZABLE", "IP_DUPLICADA", "MASCARAS_INCOHERENTES", "REDES_SUPERPUESTAS",
    "GATEWAY_FORMATO_INVALIDO", "GATEWAY_FUERA_DE_RED", "GATEWAY_NO_CORRESPONDE_ROUTER",
    "RUTA_NO_ENCONTRADA", "GATEWAY_DESTINO_FORMATO_INVALIDO", "GATEWAY_DESTINO_FUERA_DE_RED",
    "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER"
  ];
  return {
    id: "network-af-revised", name: "AFD de red revisado", states, alphabet,
    initialState: "q0", finalStates: ["qFinal"], sinkState: "qError",
    transitions: states.flatMap((from) => alphabet.map((symbol) => {
      const indice = estadosCamino.indexOf(from);
      const esAvance = indice >= 0 && palabraCompleta[indice] === symbol;
      return { from, symbol, to: esAvance ? estadosCamino[indice + 1] : "qError", implicit: !esAvance };
    }))
  };
}

function acepta(automata: DefinicionAutomata, palabra: string[]): boolean {
  let estado = automata.initialState;
  for (const simbolo of palabra) {
    estado = automata.transitions.find((transicion) => transicion.from === estado && transicion.symbol === simbolo)!.to;
  }
  return automata.finalStates.includes(estado);
}

describe("crearVarianteRed", () => {
  it("renombra todas las referencias sin cambiar símbolos, aceptación ni indicadores implicit", () => {
    const a = modeloRed();
    const b = crearVarianteRed(a, "renombrado");
    expect(b.states).toEqual(a.states.map((_estado, indice) => `b${indice}`));
    expect(b.initialState).toBe("b0");
    expect(b.finalStates).toEqual(["b10"]);
    expect(b.sinkState).toBe("b11");
    expect(b.alphabet).toEqual(a.alphabet);
    expect(b.transitions).toEqual(a.transitions.map((t) => ({
      ...t, from: `b${a.states.indexOf(t.from)}`, to: `b${a.states.indexOf(t.to)}`
    })));
    expect(compararAutomatas(a, b).equivalentes).toBe(true);
  });

  it("agrega únicamente q8 a F y encuentra el prefijo de nueve símbolos como testigo mínimo", () => {
    const a = modeloRed();
    const b = crearVarianteRed(a, "aceptacionPrematura");
    expect(b.finalStates).toEqual(["qFinal", "q8"]);
    expect(b.transitions).toEqual(a.transitions);
    expect(b.states).toEqual(a.states);
    const resultado = compararAutomatas(a, b);
    expect(resultado.palabraTestigo).toEqual(palabraCompleta.slice(0, -1));
    expect(resultado.final).toEqual({ estadoA: "q8", estadoB: "q8" });
    expect(resultado.aceptaA).toBe(false);
    expect(resultado.aceptaB).toBe(true);
    expect(resultado.pasos).toHaveLength(9);
    expect(a.states).toHaveLength(12);
    expect(a.alphabet).toHaveLength(25);
  });

  it("conserva los resultados de las palabras completas aunque cambia el prefijo incompleto", () => {
    const a = modeloRed();
    const b = crearVarianteRed(a, "aceptacionPrematura");
    const retornoInvalido = [...palabraCompleta.slice(0, -1), "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER"];
    expect(acepta(a, palabraCompleta)).toBe(true);
    expect(acepta(b, palabraCompleta)).toBe(true);
    expect(acepta(a, retornoInvalido)).toBe(false);
    expect(acepta(b, retornoInvalido)).toBe(false);
    expect(acepta(a, palabraCompleta.slice(0, -1))).toBe(false);
    expect(acepta(b, palabraCompleta.slice(0, -1))).toBe(true);
  });

  it("crea copias independientes de los arreglos y transiciones", () => {
    for (const tipo of ["renombrado", "aceptacionPrematura"] as const) {
      const a = modeloRed();
      const original = structuredClone(a);
      const b = crearVarianteRed(a, tipo);
      b.states.push("estado-nuevo");
      b.alphabet.push("simbolo-nuevo");
      b.finalStates.push("final-nuevo");
      b.transitions[0].to = "cambio";
      expect(a).toEqual(original);
    }
  });

  it("no presume q8 si el modelo recibido no lo tiene", () => {
    const a = crearVarianteRed(modeloRed(), "renombrado");
    expect(() => crearVarianteRed(a, "aceptacionPrematura")).toThrow(/q8 exista/);
  });

  it("no presenta como cambio agregar q8 si ya era de aceptación", () => {
    const a = crearVarianteRed(modeloRed(), "aceptacionPrematura");
    expect(() => crearVarianteRed(a, "aceptacionPrematura")).toThrow(/no pertenezca a F/);
  });

  it("rechaza referencias de estados inexistentes al renombrar", () => {
    const a = modeloRed();
    a.transitions[0].to = "fantasma";
    expect(() => crearVarianteRed(a, "renombrado")).toThrow(/no pertenece a Q/);
  });

  it("renombra modelos que no declaran estado de rechazo permanente", () => {
    const a = modeloRed();
    delete a.sinkState;
    const b = crearVarianteRed(a, "renombrado");
    expect(b.sinkState).toBeUndefined();
    expect(compararAutomatas(a, b).equivalentes).toBe(true);
  });
});
