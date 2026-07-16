import { describe, expect, it } from "vitest";
import { SimulationRequest } from "../types/simulation";
import { validateSimulationInput } from "./validateSimulationInput";

const validRequest: SimulationRequest = {
  pc1: { ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1" },
  pc2: { ip: "10.0.0.20", mask: "255.255.255.0", gateway: "10.0.0.1" },
  router: {
    eth0: { ip: "192.168.1.1", mask: "255.255.255.0" },
    eth1: { ip: "10.0.0.1", mask: "255.255.255.0" }
  },
  packet: { transport: "TCP", destinationPort: "443" }
};

describe("validateSimulationInput", () => {
  it("acepta una configuracion valida", () => {
    expect(validateSimulationInput(validRequest)).toEqual({
      valid: true,
      fieldErrors: {},
      summary: []
    });
  });

  it("rechaza IPv4 y mascaras invalidas", () => {
    const result = validateSimulationInput({
      ...validRequest,
      pc1: { ...validRequest.pc1, ip: "999.1.1.1", mask: "255.0.255.0" }
    });

    expect(result.valid).toBe(false);
    expect(result.fieldErrors["pc1.ip"]).toBeDefined();
    expect(result.fieldErrors["pc1.mask"]).toBeDefined();
  });

  it("rechaza puertos fuera de rango", () => {
    const result = validateSimulationInput({
      ...validRequest,
      packet: { transport: "UDP", destinationPort: "65536" }
    });

    expect(result.valid).toBe(false);
    expect(result.fieldErrors["packet.destinationPort"]).toContain("0 y 65535");
  });

  it("acepta ICMP sin puerto", () => {
    const result = validateSimulationInput({
      ...validRequest,
      packet: { transport: "ICMP", destinationPort: "" }
    });

    expect(result.valid).toBe(true);
  });
});
