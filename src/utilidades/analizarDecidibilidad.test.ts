import { describe, expect, it } from "vitest";
import { DefinicionAutomata, TransicionAutomata } from "../tipos/simulacion";
import { analizarDecidibilidad } from "./analizarDecidibilidad";

const automata: DefinicionAutomata = {
  id: "red-prueba",
  name: "AFD de red de prueba",
  states: ["q0", "q1", "qFinal", "qError"],
  alphabet: ["IP_OK", "RUTA_OK", "IP_INVALIDA"],
  initialState: "q0",
  finalStates: ["qFinal"],
  sinkState: "qError",
  transitions: [
    { from: "q0", symbol: "IP_OK", to: "q1" },
    { from: "q0", symbol: "RUTA_OK", to: "qError", implicit: true },
    { from: "q1", symbol: "RUTA_OK", to: "qFinal" },
    { from: "q1", symbol: "IP_OK", to: "qError", implicit: true },
    { from: "q1", symbol: "IP_INVALIDA", to: "qError", implicit: true },
    { from: "q0", symbol: "IP_INVALIDA", to: "qError" },
    { from: "qFinal", symbol: "IP_OK", to: "qError", implicit: true },
    { from: "qFinal", symbol: "RUTA_OK", to: "qError", implicit: true },
    { from: "qFinal", symbol: "IP_INVALIDA", to: "qError", implicit: true },
    { from: "qError", symbol: "IP_OK", to: "qError", implicit: true },
    { from: "qError", symbol: "RUTA_OK", to: "qError", implicit: true },
    { from: "qError", symbol: "IP_INVALIDA", to: "qError", implicit: true }
  ]
};

describe("analizarDecidibilidad", () => {
  it("acepta cuando el ultimo estado pertenece a F y el decisor termina", () => {
    const resultado = analizarDecidibilidad(automata, ["IP_OK", "RUTA_OK"]);

    expect(resultado.palabra).toEqual(["IP_OK", "RUTA_OK"]);
    expect(resultado.estadoAlcanzado).toBe("qFinal");
    expect(resultado.perteneceAFinales).toBe(true);
    expect(resultado.decision).toBe("ACEPTAR");
    expect(resultado.seDetuvo).toBe(true);
    expect(resultado.procesamientoCompleto).toBe(true);
    expect(resultado.problemaDecidible).toBe(true);
    expect(resultado.entradaValida).toBe(true);
    expect(resultado.simbolosPendientes).toBe(0);
    expect(resultado.complejidad.resultadosEquivalentes).toBe(true);
    expect(resultado.complejidad.tamanioEntrada.n).toBe(2);
    expect(resultado.complejidad.secuencial.comparaciones).toBeGreaterThan(0);
    expect(resultado.conclusionTerminacion).toContain("A_AFD es decidible");
  });

  it("rechaza fuera de F sin confundir rechazo con indecidibilidad", () => {
    const resultado = analizarDecidibilidad(automata, ["IP_INVALIDA"]);

    expect(resultado.estadoAlcanzado).toBe("qError");
    expect(resultado.perteneceAFinales).toBe(false);
    expect(resultado.decision).toBe("RECHAZAR");
    expect(resultado.seDetuvo).toBe(true);
    expect(resultado.produjoRespuesta).toBe(true);
    expect(resultado.problemaDecidible).toBe(true);
    expect(resultado.cantidadPasos).toBe(1);
    expect(resultado.complejidad.estadoSecuencial).toBe("qError");
    expect(resultado.complejidad.estadoIndexado).toBe("qError");
  });

  it("analiza epsilon comprobando directamente si el estado inicial pertenece a F", () => {
    const resultado = analizarDecidibilidad(automata, []);

    expect(resultado.palabra).toEqual([]);
    expect(resultado.estadoInicial).toBe("q0");
    expect(resultado.estadoAlcanzado).toBe("q0");
    expect(resultado.pasos).toEqual([]);
    expect(resultado.decision).toBe("RECHAZAR");
    expect(resultado.seDetuvo).toBe(true);
    expect(resultado.problemaDecidible).toBe(true);
    expect(resultado.complejidad.secuencial.comparaciones).toBe(0);
    expect(resultado.complejidad.indexado.consultas).toBe(0);
  });

  it("procesa una palabra personalizada con varios simbolos usando delta", () => {
    const resultado = analizarDecidibilidad(automata, ["IP_INVALIDA", "IP_OK", "RUTA_OK"]);

    expect(resultado.pasos).toEqual([
      { paso: 1, estadoActual: "q0", simboloLeido: "IP_INVALIDA", nuevoEstado: "qError" },
      { paso: 2, estadoActual: "qError", simboloLeido: "IP_OK", nuevoEstado: "qError" },
      { paso: 3, estadoActual: "qError", simboloLeido: "RUTA_OK", nuevoEstado: "qError" }
    ]);
    expect(resultado.estadoAlcanzado).toBe("qError");
    expect(resultado.decision).toBe("RECHAZAR");
    expect(resultado.seDetuvo).toBe(true);
    expect(resultado.problemaDecidible).toBe(true);
  });

  it("convierte la traza existente en palabra y usa el mismo decisor", () => {
    const traza: TransicionAutomata[] = [
      { from: "estado-ignorado", symbol: "IP_OK", to: "estado-ignorado", status: "ok" },
      { from: "estado-ignorado", symbol: "RUTA_OK", to: "estado-ignorado", status: "ok" }
    ];

    const resultado = analizarDecidibilidad(automata, traza.map((paso) => paso.symbol));

    expect(resultado.palabra).toEqual(["IP_OK", "RUTA_OK"]);
    expect(resultado.pasos[0]).toMatchObject({ estadoActual: "q0", nuevoEstado: "q1" });
    expect(resultado.estadoAlcanzado).toBe("qFinal");
    expect(resultado.decision).toBe("ACEPTAR");
  });

  it("rechaza una codificacion donde B no es una definicion valida de AFD", () => {
    const automataParcial: DefinicionAutomata = {
      id: "parcial",
      name: "Definicion parcial",
      states: ["q0"],
      alphabet: ["A"],
      initialState: "q0",
      finalStates: ["q0"],
      transitions: []
    };

    const resultado = analizarDecidibilidad(automataParcial, ["A"]);

    expect(resultado.seDetuvo).toBe(true);
    expect(resultado.procesamientoCompleto).toBe(false);
    expect(resultado.entradaValida).toBe(false);
    expect(resultado.perteneceAFinales).toBeNull();
    expect(resultado.decision).toBe("RECHAZAR");
    expect(resultado.produjoRespuesta).toBe(true);
    expect(resultado.problemaDecidible).toBe(true);
    expect(resultado.erroresEntrada).toContain("Falta definir δ(q, a) para al menos un par de Q × Σ.");
    expect(resultado.conclusionTerminacion).toContain("El decisor responde RECHAZAR");

    const epsilonSobreAutomataInvalido = analizarDecidibilidad(automataParcial, []);
    expect(epsilonSobreAutomataInvalido.procesamientoCompleto).toBe(true);
    expect(epsilonSobreAutomataInvalido.decision).toBe("RECHAZAR");
    expect(epsilonSobreAutomataInvalido.perteneceAFinales).toBeNull();
  });

  it("rechaza una codificacion donde w contiene un simbolo fuera de Sigma", () => {
    const resultado = analizarDecidibilidad(automata, ["FUERA_DE_SIGMA"]);

    expect(resultado.seDetuvo).toBe(true);
    expect(resultado.procesamientoCompleto).toBe(false);
    expect(resultado.entradaValida).toBe(false);
    expect(resultado.decision).toBe("RECHAZAR");
    expect(resultado.produjoRespuesta).toBe(true);
    expect(resultado.problemaDecidible).toBe(true);
    expect(resultado.erroresEntrada).toEqual([
      "w contiene símbolos que no pertenecen a Σ: FUERA_DE_SIGMA."
    ]);
  });
});
