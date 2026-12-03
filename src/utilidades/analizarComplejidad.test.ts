import { describe, expect, it } from "vitest";
import { DefinicionAutomata } from "../tipos/simulacion";
import {
  analizarComplejidadDecisor,
  ejecutarDecisorIndexado,
  ejecutarDecisorSecuencial,
  validarDefinicionAfd
} from "./analizarComplejidad";

const automata: DefinicionAutomata = {
  id: "complejidad-prueba",
  name: "AFD para probar complejidad",
  states: ["q0", "q1", "qFinal", "qError"],
  alphabet: ["A", "B", "ERROR"],
  initialState: "q0",
  finalStates: ["qFinal"],
  transitions: [
    { from: "q0", symbol: "A", to: "q1" },
    { from: "q1", symbol: "B", to: "qFinal" },
    { from: "q0", symbol: "ERROR", to: "qError" },
    { from: "qError", symbol: "A", to: "qError" },
    { from: "qError", symbol: "B", to: "qError" },
    { from: "qError", symbol: "ERROR", to: "qError" }
  ]
};

describe("análisis de complejidad del decisor", () => {
  it("instrumenta la búsqueda secuencial contando cada candidato inspeccionado", () => {
    const resultado = ejecutarDecisorSecuencial(automata, ["A", "B"]);

    expect(resultado.estadoAlcanzado).toBe("qFinal");
    expect(resultado.comparaciones).toBe(3);
    expect(resultado.simbolosProcesados).toBe(2);
    expect(resultado.seDetuvo).toBe(true);
    expect(resultado.procesamientoCompleto).toBe(true);
  });

  it("construye el índice una vez y hace una consulta por símbolo", () => {
    const resultado = ejecutarDecisorIndexado(automata, ["A", "B"]);

    expect(resultado.estadoAlcanzado).toBe("qFinal");
    expect(resultado.entradasConstruidas).toBe(automata.transitions.length);
    expect(resultado.consultas).toBe(2);
    expect(resultado.seDetuvo).toBe(true);
    expect(resultado.procesamientoCompleto).toBe(true);
  });

  it("compara ambas estrategias sobre una palabra aceptada", () => {
    const resultado = analizarComplejidadDecisor(automata, ["A", "B"]);

    expect(resultado.tamanioEntrada).toEqual({
      n: 2,
      estados: 4,
      alfabeto: 3,
      transiciones: 6
    });
    expect(resultado.secuencial).toEqual({
      comparaciones: 3,
      cotaSuperiorComparaciones: 12,
      orden: "O(n·m)"
    });
    expect(resultado.indexado).toEqual({
      entradasConstruidas: 6,
      consultas: 2,
      operacionesPrimeraEjecucion: 8,
      operacionesConIndiceReutilizado: 2,
      ordenPrimeraEjecucion: "O(m+n)",
      ordenConIndiceReutilizado: "O(n)",
      memoriaAdicional: "O(m)",
      supuestoAcceso: "O(1) esperado por consulta"
    });
    expect(resultado.resultadosEquivalentes).toBe(true);
    expect(resultado.validacionAfd).toMatchObject({
      esDeterminista: true,
      esTotal: false,
      referenciasValidas: true,
      esAfdValido: false,
      combinacionesEsperadas: 12
    });
  });

  it("mantiene la equivalencia cuando la palabra es rechazada", () => {
    const resultado = analizarComplejidadDecisor(automata, ["ERROR", "A"]);

    expect(resultado.estadoSecuencial).toBe("qError");
    expect(resultado.estadoIndexado).toBe("qError");
    expect(resultado.resultadosEquivalentes).toBe(true);
  });

  it("analiza epsilon sin comparaciones ni consultas", () => {
    const resultado = analizarComplejidadDecisor(automata, []);

    expect(resultado.secuencial.comparaciones).toBe(0);
    expect(resultado.secuencial.cotaSuperiorComparaciones).toBe(0);
    expect(resultado.indexado.consultas).toBe(0);
    expect(resultado.indexado.operacionesPrimeraEjecucion).toBe(6);
    expect(resultado.indexado.operacionesConIndiceReutilizado).toBe(0);
    expect(resultado.resultadosEquivalentes).toBe(true);
  });

  it("finaliza de forma controlada ante un símbolo sin transición", () => {
    const resultado = analizarComplejidadDecisor(automata, ["B"]);

    expect(resultado.secuencial.comparaciones).toBe(6);
    expect(resultado.indexado.consultas).toBe(1);
    expect(resultado.estadoSecuencial).toBe("q0");
    expect(resultado.estadoIndexado).toBe("q0");
    expect(resultado.resultadosEquivalentes).toBe(true);
    expect(ejecutarDecisorSecuencial(automata, ["B"])).toMatchObject({
      seDetuvo: true,
      procesamientoCompleto: false,
      simbolosPendientes: 1
    });
  });

  it("valida una función delta determinista y total", () => {
    const afdCompleto: DefinicionAutomata = {
      id: "afd-completo",
      name: "AFD completo",
      states: ["q0", "qFinal"],
      alphabet: ["A"],
      initialState: "q0",
      finalStates: ["qFinal"],
      transitions: [
        { from: "q0", symbol: "A", to: "qFinal" },
        { from: "qFinal", symbol: "A", to: "qFinal" }
      ]
    };

    expect(validarDefinicionAfd(afdCompleto)).toEqual({
      esDeterminista: true,
      esTotal: true,
      referenciasValidas: true,
      esAfdValido: true,
      combinacionesEsperadas: 2,
      errores: []
    });
  });

  it("detecta pares repetidos y referencias fuera de Q", () => {
    const afdInvalido: DefinicionAutomata = {
      id: "afd-invalido",
      name: "AFD inválido",
      states: ["q0"],
      alphabet: ["A"],
      initialState: "q0",
      finalStates: [],
      transitions: [
        { from: "q0", symbol: "A", to: "q0" },
        { from: "q0", symbol: "A", to: "estado-inexistente" }
      ]
    };

    expect(validarDefinicionAfd(afdInvalido)).toMatchObject({
      esDeterminista: false,
      esTotal: false,
      referenciasValidas: false,
      esAfdValido: false
    });
    expect(validarDefinicionAfd(afdInvalido).errores.length).toBeGreaterThan(0);
  });

  it("rechaza colecciones que no representan conjuntos formales", () => {
    const afdConDuplicados: DefinicionAutomata = {
      id: "afd-duplicado",
      name: "AFD con elementos repetidos",
      states: ["q0", "q0"],
      alphabet: ["A", "A"],
      initialState: "q0",
      finalStates: ["q0", "q0"],
      transitions: [{ from: "q0", symbol: "A", to: "q0" }]
    };

    const validacion = validarDefinicionAfd(afdConDuplicados);

    expect(validacion.esAfdValido).toBe(false);
    expect(validacion.errores).toEqual(expect.arrayContaining([
      "Q contiene estados repetidos.",
      "Σ contiene símbolos repetidos.",
      "F contiene estados repetidos."
    ]));
  });
});
