import { describe, expect, it } from "vitest";
import { avanzarBucle, claveConfiguracion, ejecutarBucle, estadoInicialBucle, MAX_SALTOS_VISIBLES } from "./bucleRuteo";

describe("rutas fijas: entrega, TTL y observación de ciclos", () => {
  it.each([null, 3, 8, 255])("la ruta correcta entrega en tres saltos con TTL %s", ttl => {
    const final = ejecutarBucle("correcto", ttl, false, 1000);
    expect(final.resultado).toBe("ENTREGADO");
    expect(final.saltos.map(s => s.hacia)).toEqual(["R1", "R2", "PC2"]);
    expect(final.ttl).toBe(ttl === null ? null : ttl - 2);
    expect(final.paso).toBe(3);
    expect(final.saltosRealizados).toBe(3);
    expect(final.vueltas).toBe(0);
  });

  it("PC1 no decrementa TTL; cada router lo decrementa antes de reenviar", () => {
    const inicial = estadoInicialBucle(3);
    const primero = avanzarBucle(inicial, "correcto", false);
    const segundo = avanzarBucle(primero, "correcto", false);
    const tercero = avanzarBucle(segundo, "correcto", false);
    expect([primero.nodo, primero.ttl]).toEqual(["R1", 3]);
    expect([segundo.nodo, segundo.ttl]).toEqual(["R2", 2]);
    expect([tercero.nodo, tercero.ttl]).toEqual(["PC2", 1]);
  });

  it.each([{ ttl: 1, nodo: "R1" }, { ttl: 2, nodo: "R2" }])("TTL $ttl se descarta en $nodo, sin un salto ficticio", ({ ttl, nodo }) => {
    const final = ejecutarBucle("correcto", ttl, true, 100);
    expect(final.resultado).toBe("TTL_AGOTADO");
    expect(final.nodo).toBe(nodo);
    expect(final.ttl).toBe(0);
    expect(final.saltosRealizados).toBe(ttl);
    expect(final.paso).toBe(ttl + 1);
    expect(final.saltos.at(-1)).toMatchObject({ desde: nodo, hacia: nodo, descartado: true, ttl: 0 });
    expect(final.vueltas).toBe(0);
  });

  it("sin TTL y sin observador, agotar el presupuesto no produce una falsa decisión", () => {
    const final = ejecutarBucle("bucle", null, false, 10000);
    expect(final.resultado).toBe("EN_CURSO");
    expect(final.paso).toBe(10000);
    expect(final.saltosRealizados).toBe(10000);
    expect(final.vueltas).toBe(4999);
    expect(final.saltos).toHaveLength(MAX_SALTOS_VISIBLES);
    expect(final.saltos[0].paso).toBe(9994);
    expect(final.configuraciones).toEqual({ PC1: 0, R1: 1, R2: 2 });
  });

  it("guarda el primer paso real de cada configuración, aunque se recorte el historial", () => {
    const largo = ejecutarBucle("bucle", null, false, 10000);
    const observado = avanzarBucle(largo, "bucle", true);
    expect(observado.resultado).toBe("CICLO_DETECTADO");
    expect(observado.nodo).toBe("R1");
    expect(observado.repeticionDe).toBe(1);
    expect(observado.vueltas).toBe(5000);
    expect(observado.configuraciones).toEqual({ PC1: 0, R1: 1, R2: 2 });
  });

  it("sin TTL, el observador termina al repetir la primera configuración", () => {
    const final = ejecutarBucle("bucle", null, true, 1000);
    expect(final.resultado).toBe("CICLO_DETECTADO");
    expect(final.nodo).toBe("R1");
    expect(final.repeticionDe).toBe(1);
    expect(final.paso).toBe(3);
    expect(final.vueltas).toBe(1);
  });

  it("con TTL, repetir un router con otro TTL NO es repetir la configuración", () => {
    const tercero = ejecutarBucle("bucle", 8, true, 3);
    expect(tercero.resultado).toBe("EN_CURSO");
    expect(tercero.nodo).toBe("R1");
    expect(tercero.ttl).toBe(6);
    expect(tercero.configuraciones).toHaveProperty("R1|TTL=8", 1);
    expect(tercero.configuraciones).toHaveProperty("R1|TTL=6", 3);
    expect(claveConfiguracion("R1", 8)).not.toBe(claveConfiguracion("R1", 6));
  });

  it("para cada TTL IPv4 válido, un bucle termina en descarte y conserva contadores exactos", () => {
    for (let ttl = 1; ttl <= 255; ttl++) {
      for (const observador of [false, true]) {
        const final = ejecutarBucle("bucle", ttl, observador, 300);
        expect(final.resultado).toBe("TTL_AGOTADO");
        expect(final.ttl).toBe(0);
        expect(final.paso).toBe(ttl + 1);
        expect(final.saltosRealizados).toBe(ttl);
        expect(final.vueltas).toBe(Math.floor((ttl - 1) / 2));
        expect(final.nodo).toBe(ttl % 2 ? "R1" : "R2");
        expect(final.saltos.length).toBeLessThanOrEqual(MAX_SALTOS_VISIBLES);
        expect(Object.keys(final.configuraciones)).toHaveLength(ttl + 2);
      }
    }
  });

  it("el observador no marca ciclos falsos en la ruta correcta", () => {
    for (const ttl of [null, 1, 2, 3, 255]) {
      const final = ejecutarBucle("correcto", ttl, true, 300);
      expect(final.resultado).toBe(ttl !== null && ttl < 3 ? "TTL_AGOTADO" : "ENTREGADO");
      expect(final.repeticionDe).toBeUndefined();
    }
  });

  it("la función de avance es pura y tolera la doble invocación de React StrictMode", () => {
    const anterior = ejecutarBucle("bucle", null, false, 10);
    const copia = structuredClone(anterior);
    Object.freeze(anterior.configuraciones);
    Object.freeze(anterior.saltos);
    Object.freeze(anterior);
    const a = avanzarBucle(anterior, "bucle", false);
    const b = avanzarBucle(anterior, "bucle", false);
    expect(a).toEqual(b);
    expect(anterior).toEqual(copia);
    expect(a.paso).toBe(11);
    expect(a.vueltas).toBe(5);
  });

  it("no avanza ni cambia un resultado final de ninguna clase", () => {
    for (const final of [
      ejecutarBucle("correcto", null, false, 100),
      ejecutarBucle("bucle", 1, false, 100),
      ejecutarBucle("bucle", null, true, 100)
    ]) {
      expect(avanzarBucle(final, "bucle", false)).toBe(final);
    }
  });

  it("cero pasos de presupuesto no afirma entrega, descarte ni ciclo", () => {
    expect(ejecutarBucle("bucle", null, true, 0)).toEqual(estadoInicialBucle(null));
  });

  it.each([0, -1, 256, 1.2, NaN, Infinity])("rechaza el TTL inválido %s", ttl => {
    expect(() => estadoInicialBucle(ttl)).toThrow(/TTL inicial/);
  });

  it.each([-1, 1.5, Infinity, NaN])("rechaza un presupuesto inválido %s", limite => {
    expect(() => ejecutarBucle("bucle", null, false, limite)).toThrow(/límite de observación/);
  });
});
