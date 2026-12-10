import { describe, expect, it } from "vitest";
import {
  contarCaminosSimples, crearGrafoRouters, dijkstra, formatearGrande, formatearTiempoOperaciones,
  fuerzaBruta, operacionesDijkstra, operacionesFuerzaBruta, caminosSimples,
  trazarFuerzaBruta, contarEvaluacionesCompletas
} from "./complejidadRutas";

describe("Dijkstra frente a fuerza bruta", () => {
  it.each([4, 5, 6, 7, 8])("ambos encuentran la misma distancia mínima con %i routers", n => {
    const grafo = crearGrafoRouters(n);
    const rapido = dijkstra(grafo);
    const lento = fuerzaBruta(grafo);
    expect(rapido.distancia).toBe(lento.mejor.costo);
    expect(rapido.camino[0]).toBe(0);
    expect(rapido.camino.at(-1)).toBe(n - 1);
    expect(BigInt(rapido.operaciones)).toBe(operacionesDijkstra(n));
    expect(BigInt(lento.caminos)).toBe(contarCaminosSimples(n));
    expect(BigInt(lento.operaciones)).toBe(operacionesFuerzaBruta(n));
  });

  it("el camino óptimo no es el enlace directo, así que hay algo que buscar", () => {
    expect(dijkstra(crearGrafoRouters(6)).camino.length).toBeGreaterThan(2);
  });

  it("cuenta caminos simples con la fórmula de permutaciones", () => {
    expect(contarCaminosSimples(2)).toBe(1n);
    expect(operacionesFuerzaBruta(2)).toBe(1n);
    expect(contarCaminosSimples(4)).toBe(5n);
    expect(contarCaminosSimples(7)).toBe(326n);
    expect(operacionesFuerzaBruta(7)).toBe(1631n);
    expect(contarCaminosSimples(10)).toBe(109_601n);
    expect(operacionesDijkstra(10)).toBe(200n);
    expect(contarCaminosSimples(20)).toBe(17_403_456_103_284_421n);
    expect(operacionesFuerzaBruta(20)).toBe(313_262_209_859_119_579n);
  });

  it.each([1, 7, 32, 98765])("coinciden los mínimos y las cuentas con la semilla %i", semilla => {
    for (let n = 2; n <= 8; n++) {
      const grafo = crearGrafoRouters(n, semilla);
      const copia = JSON.stringify(grafo);
      const resultados = [...caminosSimples(grafo)];
      expect(new Set(resultados.map(r => r.camino.join(","))).size).toBe(resultados.length);
      for (const r of resultados) {
        expect(r.camino[0]).toBe(0);
        expect(r.camino.at(-1)).toBe(n - 1);
        expect(new Set(r.camino).size).toBe(r.camino.length);
        const sumaIndependiente = r.camino.slice(1).reduce((costo, v, i) => costo + grafo.pesos[r.camino[i]][v], 0);
        expect(r.costo).toBe(sumaIndependiente);
      }
      expect(dijkstra(grafo).distancia).toBe(Math.min(...resultados.map(r => r.costo)));
      expect(BigInt(resultados.length)).toBe(contarCaminosSimples(n));
      expect(BigInt(resultados.reduce((suma, r) => suma + r.camino.length - 1, 0))).toBe(operacionesFuerzaBruta(n));
      expect(JSON.stringify(grafo)).toBe(copia);
    }
  });

  it("reproduce una traza pura sin consumir ni perder caminos", () => {
    const grafo = crearGrafoRouters(7);
    const traza = trazarFuerzaBruta(grafo);
    expect(traza).toEqual(trazarFuerzaBruta(grafo));
    expect(traza).toHaveLength(326);
    expect(traza.at(-1)?.operacionesAcumuladas).toBe(1631);
    expect(traza.at(-1)?.mejor.costo).toBe(dijkstra(grafo).distancia);
    expect(contarEvaluacionesCompletas(traza, 0)).toBe(0);
    for (const [i, evaluado] of traza.entries()) {
      expect(contarEvaluacionesCompletas(traza, evaluado.operacionesAcumuladas - 1)).toBe(i);
      expect(contarEvaluacionesCompletas(traza, evaluado.operacionesAcumuladas)).toBe(i + 1);
    }
    expect(contarEvaluacionesCompletas(traza, 100000)).toBe(326);
    for (const presupuesto of [-1, 0.5, NaN, Infinity]) {
      expect(() => contarEvaluacionesCompletas(traza, presupuesto)).toThrow();
    }
    expect(() => trazarFuerzaBruta(crearGrafoRouters(10))).toThrow(/hasta 9/);
  });

  it("acepta enlaces de costo cero y rechaza grafos fuera de los supuestos", () => {
    const ceros = { n: 3, pesos: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] };
    expect(dijkstra(ceros).distancia).toBe(0);
    expect(fuerzaBruta(ceros).mejor.costo).toBe(0);
    const invalidos = [
      { n: 3, pesos: [[0, 1], [1, 0]] },
      { n: 2, pesos: [[0, -1], [-1, 0]] },
      { n: 2, pesos: [[0, Infinity], [Infinity, 0]] },
      { n: 2, pesos: [[0, NaN], [NaN, 0]] },
      { n: 2, pesos: [[0, 1], [2, 0]] },
      { n: 2, pesos: [[1, 1], [1, 0]] },
      { n: 2, pesos: [[0, Number.MAX_VALUE], [Number.MAX_VALUE, 0]] },
    ];
    for (const grafo of invalidos) {
      expect(() => dijkstra(grafo)).toThrow();
      expect(() => [...caminosSimples(grafo)]).toThrow();
    }
    expect(() => dijkstra(ceros, 0, 0)).toThrow();
    expect(() => dijkstra(ceros, -1, 2)).toThrow();
    expect(() => dijkstra(ceros, 0, 3)).toThrow();
  });

  it.each([0, 1, -2, 3.5, NaN, Infinity, 1001])("rechaza cantidades de vértices inválidas: %s", n => {
    for (const funcion of [crearGrafoRouters, contarCaminosSimples, operacionesDijkstra, operacionesFuerzaBruta]) {
      expect(() => funcion(n)).toThrow();
    }
  });

  it("protege el formato y la tasa hipotética", () => {
    expect(formatearTiempoOperaciones(0n)).toBe("0 µs");
    expect(formatearTiempoOperaciones(1n, 2_000_000n)).toBe("< 1 µs");
    expect(() => formatearTiempoOperaciones(-1n)).toThrow();
    expect(() => formatearTiempoOperaciones(1n, 0n)).toThrow();
    expect(() => formatearTiempoOperaciones(1n, -1n)).toThrow();
    expect(() => formatearGrande(-1n)).toThrow();
  });

  it("formatea cantidades y tiempos enormes", () => {
    expect(formatearGrande(1234n)).toBe("1.234");
    expect(formatearGrande(10n ** 20n)).toBe("1,00 × 10²⁰");
    expect(formatearTiempoOperaciones(200n)).toBe("200 µs");
    expect(formatearTiempoOperaciones(operacionesFuerzaBruta(30))).toMatch(/edad del universo/);
  });
});
