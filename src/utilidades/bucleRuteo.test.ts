import { describe, expect, it } from "vitest";
import { avanzarBucle, ejecutarBucle, estadoInicialBucle } from "./bucleRuteo";

describe("bucle de ruteo y terminación", () => {
  it("con rutas correctas entrega el paquete en tres saltos", () => {
    const final = ejecutarBucle("correcto", 8, false, 100);
    expect(final.resultado).toBe("ENTREGADO");
    expect(final.saltos.map(s => s.hacia)).toEqual(["R1", "R2", "PC2"]);
    expect(final.ttl).toBe(6);
  });

  it("sin TTL y sin detector, el bucle nunca termina: solo se corta por el límite del observador", () => {
    const final = ejecutarBucle("bucle", null, false, 1000);
    expect(final.resultado).toBe("EN_CURSO");
    expect(final.paso).toBe(1000);
  });

  it("con TTL toda ejecución termina: el router descarta el paquete cuando llega a cero", () => {
    const final = ejecutarBucle("bucle", 8, false, 1000);
    expect(final.resultado).toBe("TTL_AGOTADO");
    expect(final.ttl).toBe(0);
    expect(final.paso).toBe(8);
  });

  it("un TTL demasiado bajo rechaza una ruta que era válida", () => {
    expect(ejecutarBucle("correcto", 2, false, 100).resultado).toBe("TTL_AGOTADO");
    expect(ejecutarBucle("correcto", 3, false, 100).resultado).toBe("ENTREGADO");
  });

  it("sin TTL, el modelo es finito: la primera configuración repetida demuestra el ciclo", () => {
    const final = ejecutarBucle("bucle", null, true, 1000);
    expect(final.resultado).toBe("CICLO_DETECTADO");
    expect(final.nodo).toBe("R1");
    expect(final.repeticionDe).toBe(1);
    expect(final.paso).toBe(3);
  });

  it("no avanza una ejecución terminada", () => {
    const final = ejecutarBucle("correcto", null, false, 100);
    expect(avanzarBucle(final, "correcto", false)).toBe(final);
    expect(estadoInicialBucle(null).configuraciones).toEqual(["PC1"]);
  });
});
