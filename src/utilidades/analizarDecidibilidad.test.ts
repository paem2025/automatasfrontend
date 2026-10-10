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
    { from: "q1", symbol: "RUTA_OK", to: "qFinal" },
    { from: "q0", symbol: "IP_INVALIDA", to: "qError" }
  ]
};

describe("analizarDecidibilidad", () => {
  it("acepta cuando el ultimo estado pertenece a F y el decisor termina", () => {
    const traza: TransicionAutomata[] = [
      { from: "q0", symbol: "IP_OK", to: "q1", status: "ok" },
      { from: "q1", symbol: "RUTA_OK", to: "qFinal", status: "ok" }
    ];

    const resultado = analizarDecidibilidad(automata, traza);

    expect(resultado.palabra).toEqual(["IP_OK", "RUTA_OK"]);
    expect(resultado.estadoAlcanzado).toBe("qFinal");
    expect(resultado.perteneceAFinales).toBe(true);
    expect(resultado.decision).toBe("ACEPTAR");
    expect(resultado.seDetuvo).toBe(true);
    expect(resultado.decidible).toBe(true);
    expect(resultado.simbolosPendientes).toBe(0);
  });

  it("rechaza fuera de F sin confundir rechazo con indecidibilidad", () => {
    const traza: TransicionAutomata[] = [
      { from: "q0", symbol: "IP_INVALIDA", to: "qError", status: "error" }
    ];

    const resultado = analizarDecidibilidad(automata, traza);

    expect(resultado.estadoAlcanzado).toBe("qError");
    expect(resultado.perteneceAFinales).toBe(false);
    expect(resultado.decision).toBe("RECHAZAR");
    expect(resultado.seDetuvo).toBe(true);
    expect(resultado.produjoRespuesta).toBe(true);
    expect(resultado.decidible).toBe(true);
    expect(resultado.cantidadPasos).toBe(1);
  });
});
