import { describe, expect, it } from "vitest";
import {
  cantidadesSubredes, escenariosEscala, formatearCantidad, formatearDuracion, formatearSegundos,
  prefijosComparacion, proyectarEscala, proyectarSubredes,
  type CantidadSubredes, type IdEscenarioEscala, type PrefijoComparacion
} from "./proyectarEscala";

describe("comparación de subredes IPv4 a capacidad, con PC1 como único origen", () => {
  it.each([
    [24, 1, 256n, 253n, 253n],
    [24, 50, 256n, 253n, 12_650n],
    [24, 100, 256n, 253n, 25_300n],
    [16, 1, 65_536n, 65_533n, 65_533n],
    [16, 50, 65_536n, 65_533n, 3_276_650n],
    [16, 100, 65_536n, 65_533n, 6_553_300n]
  ] as const)("con /%i y %i subred(es), descuenta tres direcciones en CADA subred", (prefijo, cantidad, direcciones, pcs, destinos) => {
    expect(proyectarSubredes(prefijo, cantidad, 1)).toEqual({
      direccionesPorSubred: direcciones, pcsPorSubred: pcs, destinos, pruebas: destinos, milisegundos: destinos * 100n
    });
    const dosServicios = proyectarSubredes(prefijo, cantidad, 2, 150);
    expect(dosServicios.destinos).toBe(destinos);
    expect(dosServicios.pruebas).toBe(destinos * 2n);
    expect(dosServicios.milisegundos).toBe(destinos * 2n * 150n);
  });

  it("recorre primero /24 y luego /16, creciendo linealmente con las subredes a servicios fijos", () => {
    expect(prefijosComparacion).toEqual([24, 16]);
    expect(cantidadesSubredes).toEqual([1, 50, 100]);
    for (const prefijo of prefijosComparacion) {
      const [una, cincuenta, cien] = cantidadesSubredes.map(cantidad => proyectarSubredes(prefijo, cantidad, 3));
      expect(cincuenta.pruebas).toBe(50n * una.pruebas);
      expect(cien.pruebas).toBe(2n * cincuenta.pruebas);
    }
  });

  it.each([0, -1, 8, 23, 32, 24.5, NaN, Infinity])("rechaza un prefijo fuera de la comparación: %s", prefijo => {
    expect(() => proyectarSubredes(prefijo as PrefijoComparacion, 1, 1)).toThrow(RangeError);
  });

  it.each([0, -1, 2, 10, 101, 1.5, NaN, Infinity])("rechaza una cantidad de subredes no admitida: %s", subredes => {
    expect(() => proyectarSubredes(24, subredes as CantidadSubredes, 1)).toThrow(RangeError);
  });
});

describe("cuenta de destinos que se muestra en cada escenario", () => {
  it.each([
    ["actual", "PC1 → PC2: 1 destino."],
    ["ipv4-255", "1 subred × 255 PCs por subred = 255 destinos."],
    ["ipv4-10x255", "10 subredes × 255 PCs por subred = 2.550 destinos."],
    ["ipv4-8", "32 − 8 = 24 bits libres. 2²⁴ = 16.777.216 direcciones. 16.777.216 − 3 = 16.777.213 PCs."],
    ["ipv6-conocidas", "255 PCs en la lista = 255 destinos."],
    ["ipv6-64", "128 − 64 = 64 bits libres. 2⁶⁴ = 18.446.744.073.709.551.616 direcciones."]
  ])("%s explica tanto el origen como el resultado", (id, esperado) => {
    const escenario = escenariosEscala.find(opcion => opcion.id === id);
    if (!escenario) throw new Error("Falta el escenario");
    expect(escenario.cuentaDestinos).toBe(esperado);
    expect(escenario.cuentaDestinos).toContain(formatearCantidad(escenario.destinos));
  });
});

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
    expect(proyectarSubredes(16, 1, 1).destinos).toBe(65_533n);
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
    expect(() => proyectarSubredes(24, 1, n)).toThrow(RangeError);
    expect(() => proyectarSubredes(24, 1, 1, n)).toThrow(RangeError);
  });

  it("rechaza un escenario desconocido en lugar de inventar un resultado", () => {
    expect(() => proyectarEscala("inexistente" as IdEscenarioEscala, 1)).toThrow(RangeError);
  });
});

describe("duraciones de las proyecciones", () => {
  it("permite una duración cero, pero rechaza duraciones negativas", () => {
    expect(formatearSegundos(0n)).toBe("0 s");
    expect(formatearDuracion(0n)).toBe("0 ms");
    expect(() => formatearSegundos(-1n)).toThrow(RangeError);
    expect(() => formatearDuracion(-1n)).toThrow(RangeError);
  });

  it("convierte ms a segundos exactos, incluso para una /64 con tres servicios", () => {
    expect(formatearSegundos(100n)).toBe("0,1 s");
    expect(formatearSegundos(510_000n)).toBe("510 s");
    expect(formatearSegundos(proyectarEscala("ipv6-64", 3).milisegundos)).toBe("5.534.023.222.112.865.484,8 s");
  });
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
    expect(formatearDuracion(proyectarEscala("ipv6-64", 1).milisegundos)).toBe("≈ 58,5 mil millones de años");
  });
});
