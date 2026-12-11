import { describe, expect, it } from "vitest";
import {
  contarCaminosSimples, crearGrafoRouters, dijkstra, formatearGrande, formatearTiempoOperaciones,
  fuerzaBruta, operacionesDijkstra, operacionesFuerzaBruta, caminosSimples,
  trazarFuerzaBruta, contarEvaluacionesCompletas, type GrafoRouters
} from "./complejidadRutas";

// Oráculo independiente: programación dinámica de todos los pares, sin usar
// Dijkstra, su traza ni el generador/enumerador de caminos del producto.
function floydWarshall(grafo: GrafoRouters): number[][] {
  const distancias = grafo.pesos.map(fila => [...fila]);
  for (let k = 0; k < grafo.n; k++) {
    for (let i = 0; i < grafo.n; i++) {
      for (let j = 0; j < grafo.n; j++) {
        distancias[i][j] = Math.min(distancias[i][j], distancias[i][k] + distancias[k][j]);
      }
    }
  }
  return distancias;
}

function contrastarTodosLosPares(grafo: GrafoRouters) {
  const esperado = floydWarshall(grafo);
  for (let origen = 0; origen < grafo.n; origen++) {
    for (let destino = 0; destino < grafo.n; destino++) {
      if (origen === destino) continue;
      const rapido = dijkstra(grafo, origen, destino);
      const candidatos = [...caminosSimples(grafo, origen, destino)];
      const costoReconstruido = rapido.camino.slice(1).reduce((suma, v, i) => suma + grafo.pesos[rapido.camino[i]][v], 0);
      expect({
        dijkstra: rapido.distancia,
        exhaustivo: Math.min(...candidatos.map(candidato => candidato.costo)),
        costoReconstruido,
        origen: rapido.camino[0], destino: rapido.camino.at(-1),
        caminoSimple: new Set(rapido.camino).size === rapido.camino.length,
      }, JSON.stringify({ grafo, origen, destino })).toEqual({
        dijkstra: esperado[origen][destino], exhaustivo: esperado[origen][destino],
        costoReconstruido: esperado[origen][destino], origen, destino, caminoSimple: true,
      });
    }
  }
}

describe("Dijkstra frente a fuerza bruta", () => {
  it("coincide con Floyd-Warshall en todos los K4 con pesos 0, 1 o 2, para cualquier par de extremos", () => {
    for (let codificacion = 0; codificacion < 3 ** 6; codificacion++) {
      let restante = codificacion;
      const pesos = Array.from({ length: 4 }, () => Array<number>(4).fill(0));
      for (let i = 0; i < 4; i++) {
        for (let j = i + 1; j < 4; j++) {
          pesos[i][j] = pesos[j][i] = restante % 3;
          restante = Math.floor(restante / 3);
        }
      }
      contrastarTodosLosPares({ n: 4, pesos });
    }
  });

  it("contrasta grafos deterministas ajenos al generador visual y extremos alternativos", () => {
    let estado = 123456789;
    const siguiente = () => (estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0);
    for (let n = 2; n <= 7; n++) {
      for (let caso = 0; caso < 4; caso++) {
        const pesos = Array.from({ length: n }, () => Array<number>(n).fill(0));
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) pesos[i][j] = pesos[j][i] = siguiente() % 31;
        }
        contrastarTodosLosPares({ n, pesos });
      }
    }
  });

  it("registra las relajaciones reales y puede fijar vértices fuera del orden numérico", () => {
    const grafo = { n: 4, pesos: [[0, 10, 1, 20], [10, 0, 1, 2], [1, 1, 0, 8], [20, 2, 8, 0]] };
    const resultado = dijkstra(grafo);
    expect(resultado.orden).toEqual([0, 2, 1, 3]);
    expect(resultado.camino).toEqual([0, 2, 1, 3]);
    expect(resultado.distancia).toBe(4);
    expect(resultado.rondas).toEqual([
      { vertice: 0, distancia: 0, operacionesAcumuladas: 8, mejoras: [
        { destino: 1, anterior: Infinity, nueva: 10 },
        { destino: 2, anterior: Infinity, nueva: 1 },
        { destino: 3, anterior: Infinity, nueva: 20 },
      ] },
      { vertice: 2, distancia: 1, operacionesAcumuladas: 16, mejoras: [
        { destino: 1, anterior: 10, nueva: 2 }, { destino: 3, anterior: 20, nueva: 9 },
      ] },
      { vertice: 1, distancia: 2, operacionesAcumuladas: 24, mejoras: [{ destino: 3, anterior: 9, nueva: 4 }] },
      { vertice: 3, distancia: 4, operacionesAcumuladas: 32, mejoras: [] },
    ]);
    expect(resultado.rondas.at(-1)?.operacionesAcumuladas).toBe(resultado.operaciones);
    expect(resultado.rondas.map(ronda => ronda.vertice)).toEqual(resultado.orden);
  });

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

  it("acota toda enumeración explícita, pero conserva las proyecciones y Dijkstra para tamaños mayores", () => {
    const grande = crearGrafoRouters(10);
    expect(() => [...caminosSimples(grande)]).toThrow(/hasta 9/);
    expect(() => fuerzaBruta(grande)).toThrow(/hasta 9/);
    expect(() => trazarFuerzaBruta(grande)).toThrow(/hasta 9/);
    expect(dijkstra(grande).operaciones).toBe(200);
    expect(contarCaminosSimples(1000)).toBeGreaterThan(0n);
    expect(operacionesFuerzaBruta(1000)).toBe(998n * contarCaminosSimples(1000) + 1n);
  });

  it("mantiene exactos los costos enteros en el límite y rechaza fracciones que pueden ocultar un mínimo", () => {
    for (const n of [2, 3, 4, 9]) {
      const maximo = Number(BigInt(Number.MAX_SAFE_INTEGER) / BigInt(n - 1));
      const grafo = { n, pesos: Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 0 : maximo)) };
      expect(dijkstra(grafo).distancia).toBe(maximo);
      for (const candidato of caminosSimples(grafo)) {
        expect(BigInt(candidato.costo)).toBe(BigInt(maximo) * BigInt(candidato.camino.length - 1));
      }
      grafo.pesos[0][1] = grafo.pesos[1][0] = maximo + 1;
      expect(() => dijkstra(grafo)).toThrow(/enteros no negativos/);
      expect(() => fuerzaBruta(grafo)).toThrow(/enteros no negativos/);
    }
    // La ruta indirecta cuesta exactamente 1−2^-54, pero number redondea su
    // suma a 1: ambos algoritmos coincidirían en el costo sin ser exactos.
    const fracciones = { n: 3, pesos: [[0, 0.5, 1], [0.5, 0, 0.49999999999999994], [1, 0.49999999999999994, 0]] };
    expect(() => dijkstra(fracciones)).toThrow(/enteros no negativos/);
    expect(() => [...caminosSimples(fracciones)]).toThrow(/enteros no negativos/);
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
