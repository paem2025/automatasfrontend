import { describe, expect, it } from "vitest";
import {
  contarCaminosSimples, crearGrafoRouters, dijkstra, formatearGrande, formatearTiempoOperaciones,
  fuerzaBruta, operacionesDijkstra, operacionesFuerzaBruta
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
    expect(contarCaminosSimples(4)).toBe(5n);
    expect(contarCaminosSimples(10)).toBe(109_601n);
    expect(operacionesDijkstra(10)).toBe(200n);
  });

  it("formatea cantidades y tiempos enormes", () => {
    expect(formatearGrande(1234n)).toBe("1.234");
    expect(formatearGrande(10n ** 20n)).toBe("1,00 × 10²⁰");
    expect(formatearTiempoOperaciones(200n)).toBe("200 µs");
    expect(formatearTiempoOperaciones(operacionesFuerzaBruta(30))).toMatch(/edad del universo/);
  });
});
