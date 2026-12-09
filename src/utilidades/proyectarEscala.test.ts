import { describe, expect, it } from "vitest";
import { formatearCantidad, formatearDuracion, proyectarEscala } from "./proyectarEscala";

describe("proyección de una PC hacia muchos destinos y servicios", () => {
  it("parte de PC1 → PC2 con un servicio y una prueba", () => {
    expect(proyectarEscala("actual", 1)).toEqual({ destinos: 1n, pruebas: 1n, milisegundos: 100n });
  });

  it("multiplica destinos por servicios, no por cantidad de pares entre todas las PCs", () => {
    const unaSubred = proyectarEscala("ipv4-255", 1);
    const diezSubredes = proyectarEscala("ipv4-10x255", 1);
    expect(diezSubredes.pruebas).toBe(10n * unaSubred.pruebas);
    expect(proyectarEscala("ipv4-10x255", 2, 10)).toEqual({
      destinos: 2_550n, pruebas: 5_100n, milisegundos: 51_000n
    });
  });

  it("al proyectar ocupación completa IPv4 excluye red, broadcast y puerta de enlace", () => {
    expect(proyectarEscala("ipv4-16", 1).destinos).toBe(65_533n);
    expect(proyectarEscala("ipv4-8", 1).destinos).toBe(16_777_213n);
  });

  it("en IPv6, el mismo listado exige las mismas pruebas que en IPv4", () => {
    expect(proyectarEscala("ipv6-conocidas", 2)).toEqual(proyectarEscala("ipv4-255", 2));
  });

  it("cuenta toda una /64 sin perder precisión ni convertir los candidatos en PCs", () => {
    const r = proyectarEscala("ipv6-64", 3, 100);
    expect(r.destinos).toBe(18_446_744_073_709_551_616n);
    expect(r.pruebas).toBe(55_340_232_221_128_654_848n);
    expect(r.milisegundos).toBe(5_534_023_222_112_865_484_800n);
    expect(formatearCantidad(r.destinos).replace(/\D/g, "")).toBe("18446744073709551616");
  });

  it("el tiempo supuesto cambia la duración, no el número de pruebas", () => {
    const corto = proyectarEscala("ipv6-64", 2, 10);
    const largo = proyectarEscala("ipv6-64", 2, 1000);
    expect(largo.pruebas).toBe(corto.pruebas);
    expect(largo.milisegundos).toBe(100n * corto.milisegundos);
  });

  it.each([0, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("descarta un parámetro inválido: %s", n => {
    expect(() => proyectarEscala("actual", n)).toThrow(RangeError);
    expect(() => proyectarEscala("actual", 1, n)).toThrow(RangeError);
  });
});

describe("duraciones de las proyecciones", () => {
  it("presenta tiempos cortos con unidades y fracciones legibles", () => {
    expect(formatearDuracion(100n)).toBe("100 ms");
    expect(formatearDuracion(25_500n)).toBe("25,5 s");
    expect(formatearDuracion(255_000n)).toBe("4 min 15 s");
    expect(formatearDuracion(6_553_300n)).toBe("1 h 49 min 13,3 s");
  });

  it("distingue unidades exactas de redondeadas y permite estimar la escala IPv6", () => {
    expect(formatearDuracion(86_400_000n)).toBe("1 día");
    expect(formatearDuracion(31_557_600_000n)).toBe("1 año");
    expect(formatearDuracion(proyectarEscala("ipv4-8", 1).milisegundos)).toBe("≈ 19,4 días");
    expect(formatearDuracion(proyectarEscala("ipv6-64", 1).milisegundos)).toBe("≈ 58.454.204.609,1 años");
  });
});
