import { describe, expect, it } from "vitest";
import { SolicitudSimulacion, RespuestaSimulacion } from "../tipos/simulacion";
import { construirDiagnostico } from "./ExplicacionError";

const request: SolicitudSimulacion = {
  pc1: { ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1" },
  pc2: { ip: "10.0.0.20", mask: "255.255.255.0", gateway: "10.0.0.254" },
  router: {
    eth0: { ip: "192.168.1.1", mask: "255.255.255.0" },
    eth1: { ip: "10.0.0.1", mask: "255.255.255.0" }
  },
  packet: { transport: "TCP", destinationPort: "443", destinationService: "AVAILABLE" }
};

const rejectedResult: RespuestaSimulacion = {
  delivered: false,
  networkAccepted: false,
  protocolAccepted: false,
  resultLabel: "Paquete descartado",
  reachedPath: ["PC1", "Switch1", "Router1", "Switch2", "PC2"],
  fullPath: ["PC1", "Switch1", "Router1", "Switch2", "PC2"],
  detectedProtocol: "HTTPS",
  reason: "El gateway de PC2 no coincide con Router1 eth1.",
  steps: [
    { description: "10. PC2 envia la respuesta hacia una puerta de enlace incorrecta.", status: "error" }
  ],
  networkAutomataTrace: [
    { from: "q9", symbol: "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER", to: "qError", status: "error" }
  ],
  protocolAutomataTrace: [
    { from: "p0", symbol: "FRAME_READY", to: "pL2", status: "ok" },
    { from: "pArpOk", symbol: "TCP_SYN", to: "pTcpSynSent", status: "ok" },
    { from: "pTcpSynSent", symbol: "TCP_TIMEOUT", to: "pTcpError", status: "error" }
  ]
};

describe("construirDiagnostico", () => {
  it("conserva por separado la causa de red y la consecuencia de protocolo", () => {
    const diagnosis = construirDiagnostico(null, rejectedResult, request);

    expect(diagnosis.failedNetworkTransition?.symbol).toBe("GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER");
    expect(diagnosis.failedProtocolTransition?.symbol).toBe("TCP_TIMEOUT");
    expect(diagnosis.failedTransition?.symbol).toBe("GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER");
  });

  it("usa el rechazo de protocolo como causa principal cuando no existe uno de red", () => {
    const protocolOnlyResult: RespuestaSimulacion = {
      ...rejectedResult,
      networkAccepted: true,
      reachedPath: rejectedResult.fullPath,
      networkAutomataTrace: [
        { from: "q9", symbol: "RETORNO_OK", to: "qFinal", status: "ok" }
      ],
      protocolAutomataTrace: [
        { from: "pArpOk", symbol: "TCP_SYN", to: "pTcpSynSent", status: "ok" },
        { from: "pTcpSynSent", symbol: "TCP_RST", to: "pTcpError", status: "error" }
      ],
      reason: "PC2 fue alcanzado, pero no hay un servicio escuchando en el puerto 443."
    };

    const diagnosis = construirDiagnostico(null, protocolOnlyResult, request);

    expect(diagnosis.failedNetworkTransition).toBeNull();
    expect(diagnosis.failedProtocolTransition?.symbol).toBe("TCP_RST");
    expect(diagnosis.failedTransition?.symbol).toBe("TCP_RST");
    expect(diagnosis.summary).toContain("red alcanzo correctamente");
  });
});
