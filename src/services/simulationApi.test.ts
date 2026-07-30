import { describe, expect, it } from "vitest";
import { SimulationRequest } from "../types/simulation";
import { inferObservedAcceptingStates } from "../utils/automataAcceptance";
import { normalizeSimulationResponse } from "./simulationApi";

const request: SimulationRequest = {
  pc1: { ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1" },
  pc2: { ip: "10.0.0.20", mask: "255.255.255.0", gateway: "10.0.0.1" },
  router: {
    eth0: { ip: "192.168.1.1", mask: "255.255.255.0" },
    eth1: { ip: "10.0.0.1", mask: "255.255.255.0" }
  },
  packet: { transport: "TCP", destinationPort: "443", destinationService: "AVAILABLE" }
};

describe("normalizeSimulationResponse", () => {
  it.each([
    [false, false],
    ["false", false],
    [0, false],
    ["0", false],
    [true, true],
    ["true", true],
    [1, true],
    ["1", true]
  ])("normaliza el estado %s como %s", (input, expected) => {
    const response = normalizeSimulationResponse({ delivered: input }, request);

    expect(response.delivered).toBe(expected);
  });

  it("acepta los alias documentados del estado de entrega", () => {
    const response = normalizeSimulationResponse({ packet_delivered: "false" }, request);

    expect(response.delivered).toBe(false);
  });

  it("conserva por separado la aceptacion de red y el rechazo de protocolo", () => {
    const response = normalizeSimulationResponse(
      {
        delivered: false,
        networkAccepted: true,
        protocolAccepted: false
      },
      request
    );

    expect(response.networkAccepted).toBe(true);
    expect(response.protocolAccepted).toBe(false);
    expect(
      inferObservedAcceptingStates([
        { from: "pSyn", symbol: "TCP_TIMEOUT", to: "pTcpError", status: "error" }
      ])
    ).toEqual([]);
    expect(
      inferObservedAcceptingStates([
        { from: "pEstablished", symbol: "TCP_CLOSE", to: "pTcpClosed", status: "ok" }
      ])
    ).toEqual(["pTcpClosed"]);
    expect(response.reachedPath).toEqual([
      "PC1",
      "Switch1",
      "Router1",
      "Switch2",
      "PC2"
    ]);
  });

  it("conserva el estado de rechazo permanente y las transiciones implicitas del AFD", () => {
    const response = normalizeSimulationResponse(
      {
        delivered: true,
        networkAutomata: {
          id: "red",
          name: "AF de red",
          states: ["q0", "qFinal", "qError"],
          alphabet: ["OK"],
          initialState: "q0",
          finalStates: ["qFinal"],
          sinkState: "qError",
          transitions: [
            { from: "q0", symbol: "OK", to: "qFinal" },
            { from: "qError", symbol: "OK", to: "qError", implicit: true }
          ]
        }
      },
      request
    );

    expect(response.networkAutomata?.sinkState).toBe("qError");
    expect(response.networkAutomata?.transitions.at(-1)?.implicit).toBe(true);
  });

  it.each([undefined, null, "yes", 2, {}, []])("rechaza el estado invalido %s", (input) => {
    expect(() => normalizeSimulationResponse({ delivered: input }, request)).toThrow(
      "estado de entrega invalido"
    );
  });
});
