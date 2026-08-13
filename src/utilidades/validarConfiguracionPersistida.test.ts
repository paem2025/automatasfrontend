import { describe, expect, it } from "vitest";
import { escenarioDemostracionCorrecto } from "../datos/configuracionPredeterminada";
import { esConfiguracionPersistida } from "./validarConfiguracionPersistida";

describe("esConfiguracionPersistida", () => {
  it("acepta una configuracion TCP completa", () => {
    expect(esConfiguracionPersistida(escenarioDemostracionCorrecto)).toBe(true);
  });

  it("acepta ICMP sin puerto", () => {
    expect(
      esConfiguracionPersistida({
        ...escenarioDemostracionCorrecto,
        packet: { transport: "ICMP", destinationPort: "", destinationService: "ICMP_TIMEOUT" }
      })
    ).toBe(true);
  });

  it("rechaza direcciones IPv4 incompletas guardadas durante la edicion", () => {
    expect(
      esConfiguracionPersistida({
        ...escenarioDemostracionCorrecto,
        pc1: { ...escenarioDemostracionCorrecto.pc1, ip: "192.168.1." }
      })
    ).toBe(false);
  });

  it("rechaza servicios incompatibles con el protocolo", () => {
    expect(
      esConfiguracionPersistida({
        ...escenarioDemostracionCorrecto,
        packet: { transport: "UDP", destinationPort: "53", destinationService: "ICMP_TIMEOUT" }
      })
    ).toBe(false);
  });
});
