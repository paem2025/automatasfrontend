import { describe, expect, it } from "vitest";
import { SimulationRequest, SimulationResponse } from "../types/simulation";
import { buildDiagnosis } from "./ExplicacionError";

const request: SimulationRequest = {
  pc1: { ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1" },
  pc2: { ip: "10.0.0.20", mask: "255.255.255.0", gateway: "10.0.0.254" },
  router: {
    eth0: { ip: "192.168.1.1", mask: "255.255.255.0" },
    eth1: { ip: "10.0.0.1", mask: "255.255.255.0" }
  },
  packet: { transport: "TCP", destinationPort: "443" }
};

const rejectedResult: SimulationResponse = {
  delivered: false,
  resultLabel: "Paquete descartado",
  reachedPath: ["PC1", "Switch1", "Router1", "Switch2"],
  fullPath: ["PC1", "Switch1", "Router1", "Switch2", "PC2"],
  detectedProtocol: "HTTPS",
  reason: "El gateway de PC2 no coincide con Router1 eth1.",
  steps: [
    { description: "8. Router1 busca una ruta directamente conectada.", status: "error" }
  ],
  networkAutomataTrace: [
    { from: "q7", symbol: "RUTA_DESTINO_INVALIDA", to: "qError", status: "error" }
  ],
  protocolAutomataTrace: [
    { from: "p0", symbol: "FRAME_READY", to: "pL2", status: "ok" },
    { from: "pArpOk", symbol: "TCP_SYN", to: "pTcpSynSent", status: "ok" },
    { from: "pTcpSynSent", symbol: "TCP_TIMEOUT", to: "pTcpError", status: "error" }
  ]
};

describe("buildDiagnosis", () => {
  it("conserva por separado la causa de red y la consecuencia de protocolo", () => {
    const diagnosis = buildDiagnosis(null, rejectedResult, request);

    expect(diagnosis.failedNetworkTransition?.symbol).toBe("RUTA_DESTINO_INVALIDA");
    expect(diagnosis.failedProtocolTransition?.symbol).toBe("TCP_TIMEOUT");
    expect(diagnosis.failedTransition?.symbol).toBe("RUTA_DESTINO_INVALIDA");
  });

  it("usa el rechazo de protocolo como causa principal cuando no existe uno de red", () => {
    const protocolOnlyResult: SimulationResponse = {
      ...rejectedResult,
      networkAutomataTrace: rejectedResult.networkAutomataTrace.map((transition) => ({
        ...transition,
        status: "ok"
      }))
    };

    const diagnosis = buildDiagnosis(null, protocolOnlyResult, request);

    expect(diagnosis.failedNetworkTransition).toBeNull();
    expect(diagnosis.failedProtocolTransition?.symbol).toBe("TCP_TIMEOUT");
    expect(diagnosis.failedTransition?.symbol).toBe("TCP_TIMEOUT");
  });
});
