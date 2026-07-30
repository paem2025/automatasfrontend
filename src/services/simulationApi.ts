import axios from "axios";
import { canonicalPath } from "../data/configuracionPredeterminada";
import {
  AutomataDefinition,
  AutomataTransition,
  PacketConfig,
  SimulationRequest,
  SimulationResponse,
  SimulationStep,
  StepStatus
} from "../types/simulation";
import { formatProtocolName } from "../utils/displayLabels";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? "" : "http://localhost:8080");
const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

export async function simulatePacket(request: SimulationRequest): Promise<SimulationResponse> {
  if (USE_MOCK) {
    return mockSimulation(request);
  }

  try {
    const response = await axios.post<unknown>(`${API_BASE_URL}/api/simulate`, request);
    return normalizeSimulationResponse(response.data, request);
  } catch (error) {
    if (!axios.isAxiosError(error)) {
      throw error;
    }

    const message = extractErrorMessage(error.response?.data) ?? error.message ?? "No se pudo conectar con el backend.";
    throw new Error(message, { cause: error });
  }
}

function extractErrorMessage(payload: unknown): string | null {
  const record = asRecord(payload);
  if (!record) {
    return null;
  }

  if (typeof record.message === "string") {
    return record.message;
  }

  if (typeof record.error === "string") {
    return record.error;
  }

  return null;
}

export function normalizeSimulationResponse(
  payload: unknown,
  request: SimulationRequest
): SimulationResponse {
  const record = asRecord(payload);
  if (!record) {
    throw new Error("El servicio devolvio una respuesta invalida.");
  }

  const deliveredRaw =
    record.delivered ?? record.success ?? record.packetDelivered ?? record.packet_delivered;
  const delivered = readBoolean(deliveredRaw);
  if (delivered === null) {
    throw new Error("El servicio devolvio un estado de entrega invalido.");
  }
  const networkAccepted = readBoolean(
    record.networkAccepted ?? record.network_accepted
  ) ?? delivered;
  const protocolAccepted = readBoolean(
    record.protocolAccepted ?? record.protocol_accepted
  ) ?? delivered;

  const reachedPath =
    readStringArray(
      record.reachedPath ?? record.reached_path ?? record.pathReached ?? record.path_reached
    ) ?? (networkAccepted ? canonicalPath : ["PC1"]);

  const fullPath =
    readStringArray(record.fullPath ?? record.full_path ?? record.path ?? record.expectedPath) ??
    canonicalPath;

  const resultLabel =
    readString(record.resultLabel ?? record.result ?? record.status) ??
    (delivered ? "Paquete entregado correctamente" : "Paquete descartado");

  const detectedProtocol =
    readString(record.detectedProtocol ?? record.protocol ?? record.applicationProtocol) ??
    detectApplicationProtocol(request.packet);

  const reason =
    readString(record.reason ?? record.motivo ?? record.message) ??
    (delivered
      ? "El paquete recorrio toda la topologia y alcanzo PC2."
      : "El servicio indico que el paquete no pudo ser entregado.");

  const steps =
    readSteps(record.steps) ??
    defaultSteps(request, networkAccepted, protocolAccepted, reason);

  const networkAutomataTrace =
    readTransitions(record.networkAutomataTrace ?? record.network_automata_trace) ??
    defaultNetworkTransitions(networkAccepted);

  const protocolAutomataTrace =
    readTransitions(record.protocolAutomataTrace ?? record.protocol_automata_trace) ??
    defaultProtocolTransitions(
      request.packet,
      detectedProtocol,
      networkAccepted,
      protocolAccepted,
      reason
    );

  return {
    delivered,
    networkAccepted,
    protocolAccepted,
    resultLabel,
    reachedPath,
    fullPath,
    detectedProtocol,
    reason,
    steps,
    networkAutomata: readAutomataDefinition(record.networkAutomata ?? record.network_automata),
    networkAutomataTrace,
    protocolAutomata: readAutomataDefinition(record.protocolAutomata ?? record.protocol_automata),
    protocolAutomataTrace
  };
}

function readAutomataDefinition(value: unknown): AutomataDefinition | undefined {
  const record = asRecord(value);
  if (!record) {
    return undefined;
  }

  const id = readString(record.id) ?? "automata";
  const name = readString(record.name) ?? id;
  const states = readStringArray(record.states);
  const alphabet = readStringArray(record.alphabet);
  const initialState = readString(record.initialState ?? record.initial_state);
  const finalStates = readStringArray(record.finalStates ?? record.final_states);
  const sinkState = readString(record.sinkState ?? record.sink_state) ?? undefined;

  if (!states || !alphabet || !initialState || !finalStates) {
    return undefined;
  }

  const transitionsValue = record.transitions;
  if (!Array.isArray(transitionsValue)) {
    return undefined;
  }

  const transitions = transitionsValue
    .map((item) => {
      const transition = asRecord(item);
      if (!transition) {
        return null;
      }

      const from = readString(transition.from);
      const symbol = readString(transition.symbol);
      const to = readString(transition.to);
      if (!from || !symbol || !to) {
        return null;
      }

      return {
        from,
        symbol,
        to,
        implicit: transition.implicit === true
      };
    })
    .filter((item): item is { from: string; symbol: string; to: string; implicit: boolean } => item !== null);

  if (transitions.length === 0) {
    return undefined;
  }

  return {
    id,
    name,
    states,
    alphabet,
    initialState,
    finalStates,
    transitions,
    sinkState
  };
}

function readSteps(value: unknown): SimulationStep[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const steps = value
    .map((item): SimulationStep | null => {
      if (typeof item === "string") {
        return { description: item, status: "info" };
      }

      const record = asRecord(item);
      if (!record) {
        return null;
      }

      const description =
        readString(record.description ?? record.label ?? record.text ?? record.step) ?? null;

      if (!description) {
        return null;
      }

      return {
        description,
        status: coerceStepStatus(readString(record.status) ?? "info")
      };
    })
    .filter((item): item is SimulationStep => item !== null);

  return steps.length > 0 ? steps : null;
}

function readTransitions(value: unknown): AutomataTransition[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const transitions = value
    .map((item): AutomataTransition | null => {
      const record = asRecord(item);
      if (!record) {
        return null;
      }

      const from = readString(record.from ?? record.origin ?? record.stateFrom);
      const to = readString(record.to ?? record.destination ?? record.stateTo);
      const symbol = readString(record.symbol ?? record.input ?? record.event);
      if (!from || !to || !symbol) {
        return null;
      }

      const statusValue = readString(record.status) ?? "neutral";
      const status = statusValue === "ok" || statusValue === "error" ? statusValue : "neutral";

      return {
        from,
        to,
        symbol,
        status
      };
    })
    .filter((item): item is AutomataTransition => item !== null);

  return transitions.length > 0 ? transitions : null;
}

function coerceStepStatus(value: string): StepStatus {
  if (value === "ok" || value === "warn" || value === "error" || value === "info") {
    return value;
  }

  return "info";
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") {
    return value;
  }

  if (value === 1 || value === "1" || value === "true") {
    return true;
  }

  if (value === 0 || value === "0" || value === "false") {
    return false;
  }

  return null;
}

function readStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const output = value.filter((item): item is string => typeof item === "string" && item.length > 0);
  return output.length > 0 ? output : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function defaultSteps(
  request: SimulationRequest,
  networkAccepted: boolean,
  protocolAccepted: boolean,
  reason: string
): SimulationStep[] {
  const protocol = detectApplicationProtocol(request.packet);
  if (networkAccepted && protocolAccepted) {
    return [
      { description: "1. PC1 valida su direccion IP.", status: "ok" },
      { description: "2. PC1 valida la IP de destino.", status: "ok" },
      { description: "3. Se validan las mascaras.", status: "ok" },
      { description: `4. Se valida el transporte ${request.packet.transport}.`, status: "ok" },
      { description: "5. Se valida el puerto de destino.", status: "ok" },
      { description: "6. Se comprueba la coherencia de las dos LAN.", status: "ok" },
      { description: "7. PC1 envia el paquete a la puerta de enlace.", status: "ok" },
      { description: "8. El enrutador encuentra una ruta directamente conectada.", status: "ok" },
      { description: "9. PC2 recibe la solicitud.", status: "ok" },
      { description: "10. PC2 dispone de una ruta de retorno valida.", status: "ok" },
      { description: `11. Se infiere el servicio ${formatProtocolName(protocol)}.`, status: "ok" }
    ];
  }

  if (networkAccepted) {
    return [
      { description: "1. PC1 valida su direccion IP.", status: "ok" },
      { description: "2. Se validan la red, la puerta de enlace y la ruta.", status: "ok" },
      { description: "3. PC2 recibe el paquete.", status: "ok" },
      { description: `4. Error de protocolo: ${reason}`, status: "error" }
    ];
  }

  return [
    { description: "1. PC1 valida su IP de origen.", status: "ok" },
    { description: "2. PC1 valida su mascara de red.", status: "ok" },
    { description: "3. PC1 intenta enrutar el paquete.", status: "info" },
    { description: `4. Error detectado: ${reason}`, status: "error" }
  ];
}

function defaultNetworkTransitions(delivered: boolean): AutomataTransition[] {
  const portTransition: AutomataTransition = {
    from: "q4",
    symbol: "PUERTO_OK",
    to: "q5",
    status: "ok"
  };

  if (delivered) {
    return [
      { from: "q0", symbol: "IP_ORIGEN_OK", to: "q1", status: "ok" },
      { from: "q1", symbol: "IP_DESTINO_OK", to: "q2", status: "ok" },
      { from: "q2", symbol: "MASCARA_OK", to: "q3", status: "ok" },
      { from: "q3", symbol: "TRANSPORTE_OK", to: "q4", status: "ok" },
      portTransition,
      { from: "q5", symbol: "DISTINTA_RED", to: "q6", status: "ok" },
      { from: "q6", symbol: "GATEWAY_OK", to: "q7", status: "ok" },
      { from: "q7", symbol: "RUTA_OK", to: "q8", status: "ok" },
      { from: "q8", symbol: "DESTINO_ALCANZADO", to: "q9", status: "ok" },
      { from: "q9", symbol: "RETORNO_OK", to: "qFinal", status: "ok" }
    ];
  }

  return [
    { from: "q0", symbol: "IP_ORIGEN_OK", to: "q1", status: "ok" },
    { from: "q1", symbol: "IP_DESTINO_OK", to: "q2", status: "ok" },
    { from: "q2", symbol: "MASCARA_OK", to: "q3", status: "ok" },
    { from: "q3", symbol: "TRANSPORTE_OK", to: "q4", status: "ok" },
    portTransition,
    { from: "q5", symbol: "DISTINTA_RED", to: "q6", status: "ok" },
    { from: "q6", symbol: "GATEWAY_FUERA_DE_RED", to: "qError", status: "error" }
  ];
}

function defaultProtocolTransitions(
  packet: PacketConfig,
  detectedProtocol: string,
  networkAccepted: boolean,
  protocolAccepted: boolean,
  reason?: string
): AutomataTransition[] {
  const failureReason = reason?.toLowerCase() ?? "";
  const normalizedProtocol = normalizeProtocolState(detectedProtocol);

  if (!networkAccepted && isPrecheckFailure(failureReason)) {
    return [{ from: "p0", symbol: "PRECHECK_FAILED", to: "pProtocolError", status: "error" }];
  }

  const transitions = buildArpPhase(networkAccepted, failureReason);
  const lastState = transitions[transitions.length - 1]?.to ?? "p0";
  if (lastState === "pArpError") {
    return transitions;
  }

  if (packet.transport === "TCP") {
    return transitions.concat(
      buildTcpPhase(lastState, normalizedProtocol, protocolAccepted, packet.destinationService)
    );
  }

  return transitions.concat(
    buildUdpPhase(lastState, detectedProtocol, normalizedProtocol, protocolAccepted)
  );
}

function detectApplicationProtocol(packet: PacketConfig): string {
  const port = Number(packet.destinationPort);
  const tcpMap: Record<number, string> = {
    80: "HTTP",
    443: "HTTPS"
  };

  const udpMap: Record<number, string> = {
    53: "DNS",
    67: "DHCP"
  };

  if (packet.transport === "TCP" && tcpMap[port]) {
    return tcpMap[port];
  }

  if (packet.transport === "UDP" && udpMap[port]) {
    return udpMap[port];
  }

  return `${packet.transport} puerto ${packet.destinationPort || "desconocido"}`;
}

function normalizeProtocolState(protocol: string): string {
  const normalized = protocol
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return normalized || "UNKNOWN_PROTOCOL";
}

async function mockSimulation(request: SimulationRequest): Promise<SimulationResponse> {
  await wait(650);

  const pc1Ip = parseIpv4(request.pc1.ip);
  const pc1Mask = parseIpv4(request.pc1.mask);
  const pc1Gw = parseIpv4(request.pc1.gateway);

  if (!pc1Ip || !pc1Mask || !pc1Gw) {
    return droppedMockResponse(
      request,
      "IP, mascara o puerta de enlace de PC1 no tienen formato valido.",
      ["PC1"]
    );
  }

  if (!isSameNetwork(pc1Ip, pc1Gw, pc1Mask)) {
    return droppedMockResponse(
      request,
      "La puerta de enlace configurada en PC1 no pertenece a la misma red que PC1.",
      ["PC1"]
    );
  }

  const destinationPort = Number(request.packet.destinationPort);
  if (
    !/^\d+$/.test(request.packet.destinationPort) ||
    !Number.isInteger(destinationPort) ||
    destinationPort < 1 ||
    destinationPort > 65535
  ) {
    return droppedMockResponse(
      request,
      "El puerto destino debe estar entre 1 y 65535.",
      ["PC1"],
      { networkTrace: defaultPortFailureTransitions() }
    );
  }

  if (request.pc1.gateway !== request.router.eth0.ip) {
    return droppedMockResponse(
      request,
      "PC1 envia a la puerta de enlace, pero el enrutador no coincide con esa direccion.",
      ["PC1", "Switch1"]
    );
  }

  if (request.pc2.gateway !== request.router.eth1.ip) {
    return droppedMockResponse(
      request,
      "PC2 recibio la solicitud, pero envia la respuesta a un gateway que no coincide con Router1 eth1.",
      canonicalPath,
      {
        resultLabel: "PC2 alcanzado; respuesta sin retorno",
        networkTrace: defaultNetworkReturnFailureTransitions()
      }
    );
  }

  if (request.packet.transport === "UDP" && destinationPort === 67) {
    return mockDhcpSimulation(request);
  }

  const protocol = detectApplicationProtocol(request.packet);
  if (
    request.packet.transport === "TCP" &&
    request.packet.destinationService === "TCP_PORT_CLOSED"
  ) {
    const reason = `PC2 fue alcanzado correctamente, pero rechazo la conexion con TCP RST porque no hay un servicio escuchando en el puerto ${request.packet.destinationPort}.`;
    return {
      delivered: false,
      networkAccepted: true,
      protocolAccepted: false,
      resultLabel: "Red alcanzada; puerto TCP cerrado",
      reachedPath: canonicalPath,
      fullPath: canonicalPath,
      detectedProtocol: protocol,
      reason,
      steps: defaultSteps(request, true, false, reason),
      networkAutomata: defaultNetworkAutomataDefinition,
      networkAutomataTrace: defaultNetworkTransitions(true),
      protocolAutomata: buildDefaultProtocolAutomataDefinition(request.packet, protocol, false),
      protocolAutomataTrace: defaultProtocolTransitions(
        request.packet,
        protocol,
        true,
        false,
        reason
      )
    };
  }

  return {
    delivered: true,
    networkAccepted: true,
    protocolAccepted: true,
    resultLabel: "Paquete entregado correctamente",
    reachedPath: canonicalPath,
    fullPath: canonicalPath,
    detectedProtocol: protocol,
    reason: `Transporte ${request.packet.transport} con puerto ${request.packet.destinationPort} se infiere como ${formatProtocolName(
      protocol
    )} mediante puertos convencionales con fines didacticos.`,
    steps: defaultSteps(request, true, true, ""),
    networkAutomata: defaultNetworkAutomataDefinition,
    networkAutomataTrace: defaultNetworkTransitions(true),
    protocolAutomata: buildDefaultProtocolAutomataDefinition(request.packet, protocol, true),
    protocolAutomataTrace: defaultProtocolTransitions(request.packet, protocol, true, true)
  };
}

function mockDhcpSimulation(request: SimulationRequest): SimulationResponse {
  const protocolAccepted = request.packet.destinationService !== "DHCP_NO_RESPONSE";
  const reason = protocolAccepted
    ? `PC1 obtuvo ${request.pc1.ip}/${request.pc1.mask} y gateway ${request.pc1.gateway} mediante DHCP Relay.`
    : "Router1 entrego DHCPDISCOVER al servidor, pero no se recibio DHCPOFFER antes del tiempo limite.";

  return {
    delivered: protocolAccepted,
    networkAccepted: true,
    protocolAccepted,
    resultLabel: protocolAccepted
      ? "Configuracion DHCP asignada correctamente"
      : "Relay operativo; servidor DHCP sin respuesta",
    reachedPath: canonicalPath,
    fullPath: canonicalPath,
    detectedProtocol: "DHCP",
    reason,
    steps: [
      { description: "1. PC1 comienza como cliente DHCP sin una IP activa.", status: "ok" },
      { description: "2. Switch1 difunde DHCPDISCOVER en la LAN de PC1.", status: "ok" },
      { description: "3. Router1 actua como DHCP Relay hacia PC2.", status: "ok" },
      {
        description: protocolAccepted
          ? "4. PC2 responde y PC1 aplica la configuracion entregada mediante DHCPACK."
          : "4. El cliente agota el tiempo de espera sin recibir DHCPOFFER.",
        status: protocolAccepted ? "ok" : "error"
      }
    ],
    networkAutomata: defaultDhcpNetworkAutomataDefinition,
    networkAutomataTrace: defaultDhcpNetworkTrace,
    protocolAutomata: defaultDhcpProtocolAutomataDefinition,
    protocolAutomataTrace: defaultDhcpProtocolTrace(protocolAccepted)
  };
}

function droppedMockResponse(
  request: SimulationRequest,
  reason: string,
  reachedPath: string[],
  options?: {
    networkTrace?: AutomataTransition[];
    resultLabel?: string;
  }
): SimulationResponse {
  const protocol = detectApplicationProtocol(request.packet);
  return {
    delivered: false,
    networkAccepted: false,
    protocolAccepted: false,
    resultLabel: options?.resultLabel ?? "Paquete descartado",
    reachedPath,
    fullPath: canonicalPath,
    detectedProtocol: protocol,
    reason,
    steps: defaultSteps(request, false, false, reason),
    networkAutomata: defaultNetworkAutomataDefinition,
    networkAutomataTrace: options?.networkTrace ?? defaultNetworkTransitions(false),
    protocolAutomata: buildDefaultProtocolAutomataDefinition(request.packet, protocol, false),
    protocolAutomataTrace: defaultProtocolTransitions(
      request.packet,
      protocol,
      false,
      false,
      reason
    )
  };
}

function defaultNetworkReturnFailureTransitions(): AutomataTransition[] {
  const successfulPrefix = defaultNetworkTransitions(true).slice(0, -1);
  return successfulPrefix.concat({
    from: "q9",
    symbol: "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER",
    to: "qError",
    status: "error"
  });
}

function defaultPortFailureTransitions(): AutomataTransition[] {
  return [
    { from: "q0", symbol: "IP_ORIGEN_OK", to: "q1", status: "ok" },
    { from: "q1", symbol: "IP_DESTINO_OK", to: "q2", status: "ok" },
    { from: "q2", symbol: "MASCARA_OK", to: "q3", status: "ok" },
    { from: "q3", symbol: "TRANSPORTE_OK", to: "q4", status: "ok" },
    { from: "q4", symbol: "PUERTO_INVALIDO", to: "qError", status: "error" }
  ];
}

const defaultNetworkStates = ["q0", "q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "qFinal", "qError"];
const defaultNetworkAlphabet = [
  "IP_ORIGEN_OK",
  "IP_ORIGEN_INVALIDA",
  "IP_DESTINO_OK",
  "IP_DESTINO_INVALIDA",
  "MASCARA_OK",
  "MASCARA_INVALIDA",
  "TRANSPORTE_OK",
  "TRANSPORTE_INVALIDO",
  "PUERTO_OK",
  "PUERTO_INVALIDO",
  "ROUTER_IP_INVALIDA",
  "IP_HOST_NO_UTILIZABLE",
  "IP_DUPLICADA",
  "MASCARAS_INCOHERENTES",
  "REDES_SUPERPUESTAS",
  "DISTINTA_RED",
  "GATEWAY_FORMATO_INVALIDO",
  "GATEWAY_FUERA_DE_RED",
  "GATEWAY_NO_CORRESPONDE_ROUTER",
  "GATEWAY_OK",
  "RUTA_OK",
  "RUTA_NO_ENCONTRADA",
  "DESTINO_ALCANZADO",
  "GATEWAY_DESTINO_FORMATO_INVALIDO",
  "GATEWAY_DESTINO_FUERA_DE_RED",
  "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER",
  "RETORNO_OK"
];
const defaultNetworkExplicitTransitions = [
  { from: "q0", symbol: "IP_ORIGEN_OK", to: "q1" },
  { from: "q0", symbol: "IP_ORIGEN_INVALIDA", to: "qError" },
  { from: "q1", symbol: "IP_DESTINO_OK", to: "q2" },
  { from: "q1", symbol: "IP_DESTINO_INVALIDA", to: "qError" },
  { from: "q2", symbol: "MASCARA_OK", to: "q3" },
  { from: "q2", symbol: "MASCARA_INVALIDA", to: "qError" },
  { from: "q3", symbol: "TRANSPORTE_OK", to: "q4" },
  { from: "q3", symbol: "TRANSPORTE_INVALIDO", to: "qError" },
  { from: "q4", symbol: "PUERTO_OK", to: "q5" },
  { from: "q4", symbol: "PUERTO_INVALIDO", to: "qError" },
  { from: "q5", symbol: "ROUTER_IP_INVALIDA", to: "qError" },
  { from: "q5", symbol: "IP_HOST_NO_UTILIZABLE", to: "qError" },
  { from: "q5", symbol: "IP_DUPLICADA", to: "qError" },
  { from: "q5", symbol: "MASCARAS_INCOHERENTES", to: "qError" },
  { from: "q5", symbol: "REDES_SUPERPUESTAS", to: "qError" },
  { from: "q5", symbol: "DISTINTA_RED", to: "q6" },
  { from: "q6", symbol: "GATEWAY_FORMATO_INVALIDO", to: "qError" },
  { from: "q6", symbol: "GATEWAY_FUERA_DE_RED", to: "qError" },
  { from: "q6", symbol: "GATEWAY_NO_CORRESPONDE_ROUTER", to: "qError" },
  { from: "q6", symbol: "GATEWAY_OK", to: "q7" },
  { from: "q7", symbol: "RUTA_OK", to: "q8" },
  { from: "q7", symbol: "RUTA_NO_ENCONTRADA", to: "qError" },
  { from: "q8", symbol: "DESTINO_ALCANZADO", to: "q9" },
  { from: "q9", symbol: "GATEWAY_DESTINO_FORMATO_INVALIDO", to: "qError" },
  { from: "q9", symbol: "GATEWAY_DESTINO_FUERA_DE_RED", to: "qError" },
  { from: "q9", symbol: "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER", to: "qError" },
  { from: "q9", symbol: "RETORNO_OK", to: "qFinal" }
];

const defaultNetworkAutomataDefinition: AutomataDefinition = {
  id: "network-routing-af",
  name: "AF de red",
  states: defaultNetworkStates,
  alphabet: defaultNetworkAlphabet,
  initialState: "q0",
  finalStates: ["qFinal"],
  transitions: completeDefinitionTransitions(
    defaultNetworkStates,
    defaultNetworkAlphabet,
    defaultNetworkExplicitTransitions,
    "qError"
  ),
  sinkState: "qError"
};

const defaultDhcpNetworkStates = [
  "d0",
  "dClientReady",
  "dBroadcast",
  "dRelay",
  "dServer",
  "dFinal",
  "dError"
];
const defaultDhcpNetworkAlphabet = [
  "DHCP_CONFIG_OK",
  "DHCP_CONFIG_INVALIDA",
  "DHCP_BROADCAST_LAN1",
  "DHCP_RELAY_A_SERVIDOR",
  "DHCP_SERVIDOR_ALCANZADO",
  "DHCP_RUTA_RELAY_OK"
];
const defaultDhcpNetworkExplicitTransitions = [
  { from: "d0", symbol: "DHCP_CONFIG_OK", to: "dClientReady" },
  { from: "d0", symbol: "DHCP_CONFIG_INVALIDA", to: "dError" },
  { from: "dClientReady", symbol: "DHCP_BROADCAST_LAN1", to: "dBroadcast" },
  { from: "dBroadcast", symbol: "DHCP_RELAY_A_SERVIDOR", to: "dRelay" },
  { from: "dRelay", symbol: "DHCP_SERVIDOR_ALCANZADO", to: "dServer" },
  { from: "dServer", symbol: "DHCP_RUTA_RELAY_OK", to: "dFinal" }
];
const defaultDhcpNetworkTrace: AutomataTransition[] = defaultDhcpNetworkExplicitTransitions
  .filter((transition) => transition.symbol !== "DHCP_CONFIG_INVALIDA")
  .map((transition) => ({ ...transition, status: "ok" }));
const defaultDhcpNetworkAutomataDefinition: AutomataDefinition = {
  id: "network-dhcp-relay-af",
  name: "AF de red para DHCP Relay",
  states: defaultDhcpNetworkStates,
  alphabet: defaultDhcpNetworkAlphabet,
  initialState: "d0",
  finalStates: ["dFinal"],
  transitions: completeDefinitionTransitions(
    defaultDhcpNetworkStates,
    defaultDhcpNetworkAlphabet,
    defaultDhcpNetworkExplicitTransitions,
    "dError"
  ),
  sinkState: "dError"
};

const defaultDhcpProtocolStates = [
  "p0",
  "pDhcpReady",
  "pDhcpDiscoverSent",
  "pDhcpRelayed",
  "pDhcpOfferReceived",
  "pDhcpRequestSent",
  "pDhcpRequestRelayed",
  "pDhcpAckReceived",
  "pDhcpBound",
  "pDhcpError",
  "pProtocolError",
  "pSink"
];
const defaultDhcpProtocolAlphabet = [
  "PRECHECK_FAILED",
  "DHCP_CLIENT_START",
  "DHCP_DISCOVER_BROADCAST",
  "DHCP_RELAY_FORWARD",
  "DHCP_OFFER_RELAYED",
  "DHCP_TIMEOUT",
  "DHCP_REQUEST_BROADCAST",
  "DHCP_RELAY_REQUEST",
  "DHCP_ACK_RELAYED",
  "DHCP_CONFIG_APPLIED"
];
const defaultDhcpProtocolExplicitTransitions = [
  { from: "p0", symbol: "PRECHECK_FAILED", to: "pProtocolError" },
  { from: "p0", symbol: "DHCP_CLIENT_START", to: "pDhcpReady" },
  { from: "pDhcpReady", symbol: "DHCP_DISCOVER_BROADCAST", to: "pDhcpDiscoverSent" },
  { from: "pDhcpDiscoverSent", symbol: "DHCP_RELAY_FORWARD", to: "pDhcpRelayed" },
  { from: "pDhcpRelayed", symbol: "DHCP_OFFER_RELAYED", to: "pDhcpOfferReceived" },
  { from: "pDhcpRelayed", symbol: "DHCP_TIMEOUT", to: "pDhcpError" },
  { from: "pDhcpOfferReceived", symbol: "DHCP_REQUEST_BROADCAST", to: "pDhcpRequestSent" },
  { from: "pDhcpRequestSent", symbol: "DHCP_RELAY_REQUEST", to: "pDhcpRequestRelayed" },
  { from: "pDhcpRequestRelayed", symbol: "DHCP_ACK_RELAYED", to: "pDhcpAckReceived" },
  { from: "pDhcpAckReceived", symbol: "DHCP_CONFIG_APPLIED", to: "pDhcpBound" }
];
const defaultDhcpProtocolAutomataDefinition: AutomataDefinition = {
  id: "protocol-dhcp-relay-af",
  name: "AF de protocolo DHCP con Relay",
  states: defaultDhcpProtocolStates,
  alphabet: defaultDhcpProtocolAlphabet,
  initialState: "p0",
  finalStates: ["pDhcpBound"],
  transitions: completeDefinitionTransitions(
    defaultDhcpProtocolStates,
    defaultDhcpProtocolAlphabet,
    defaultDhcpProtocolExplicitTransitions,
    "pSink"
  ),
  sinkState: "pSink"
};

function defaultDhcpProtocolTrace(accepted: boolean): AutomataTransition[] {
  const start: AutomataTransition[] = [
    { from: "p0", symbol: "DHCP_CLIENT_START", to: "pDhcpReady", status: "ok" },
    { from: "pDhcpReady", symbol: "DHCP_DISCOVER_BROADCAST", to: "pDhcpDiscoverSent", status: "ok" },
    { from: "pDhcpDiscoverSent", symbol: "DHCP_RELAY_FORWARD", to: "pDhcpRelayed", status: "ok" }
  ];

  if (!accepted) {
    return start.concat({
      from: "pDhcpRelayed",
      symbol: "DHCP_TIMEOUT",
      to: "pDhcpError",
      status: "error"
    });
  }

  return start.concat([
    { from: "pDhcpRelayed", symbol: "DHCP_OFFER_RELAYED", to: "pDhcpOfferReceived", status: "ok" },
    { from: "pDhcpOfferReceived", symbol: "DHCP_REQUEST_BROADCAST", to: "pDhcpRequestSent", status: "ok" },
    { from: "pDhcpRequestSent", symbol: "DHCP_RELAY_REQUEST", to: "pDhcpRequestRelayed", status: "ok" },
    { from: "pDhcpRequestRelayed", symbol: "DHCP_ACK_RELAYED", to: "pDhcpAckReceived", status: "ok" },
    { from: "pDhcpAckReceived", symbol: "DHCP_CONFIG_APPLIED", to: "pDhcpBound", status: "ok" }
  ]);
}

function buildDefaultProtocolAutomataDefinition(
  packet: PacketConfig,
  detectedProtocol: string,
  protocolAccepted: boolean
): AutomataDefinition {
  const transitions = defaultProtocolTransitions(
    packet,
    detectedProtocol,
    protocolAccepted,
    protocolAccepted
  );
  const states: string[] = [];
  const alphabet: string[] = [];

  transitions.forEach((transition) => {
    appendUnique(states, transition.from);
    appendUnique(states, transition.to);
    appendUnique(alphabet, transition.symbol);
  });

  return {
    id: `protocol-af-${packet.transport.toLowerCase()}`,
    name: `AF de protocolo ${detectedProtocol}`,
    states: [...states, "pSink"],
    alphabet,
    initialState: transitions[0]?.from ?? "p0",
    finalStates: protocolAccepted ? [transitions[transitions.length - 1]?.to ?? "pProtocolError"] : [],
    transitions: completeDefinitionTransitions(
      [...states, "pSink"],
      alphabet,
      transitions.map(({ from, symbol, to }) => ({ from, symbol, to })),
      "pSink"
    ),
    sinkState: "pSink"
  };
}

function buildArpPhase(delivered: boolean, failureReason: string): AutomataTransition[] {
  const transitions: AutomataTransition[] = [
    { from: "p0", symbol: "FRAME_READY", to: "pL2", status: "ok" },
    { from: "pL2", symbol: "ARP_REQUEST_GATEWAY", to: "pArpWait", status: "ok" }
  ];

  if (!delivered && isArpFailure(failureReason)) {
    transitions.push({
      from: "pArpWait",
      symbol: "ARP_TIMEOUT_GATEWAY",
      to: "pArpError",
      status: "error"
    });
    return transitions;
  }

  transitions.push({
    from: "pArpWait",
    symbol: "ARP_REPLY_GATEWAY",
    to: "pArpOk",
    status: "ok"
  });

  return transitions;
}

function buildTcpPhase(
  startState: string,
  normalizedProtocol: string,
  protocolAccepted: boolean,
  destinationService: PacketConfig["destinationService"]
): AutomataTransition[] {
  const handshake: AutomataTransition[] = [
    { from: startState, symbol: "TCP_SYN", to: "pTcpSynSent", status: "ok" }
  ];

  if (!protocolAccepted) {
    handshake.push({
      from: "pTcpSynSent",
      symbol: destinationService === "TCP_PORT_CLOSED" ? "TCP_RST" : "TCP_TIMEOUT",
      to: "pTcpError",
      status: "error"
    });
    return handshake;
  }

  return handshake.concat([
    { from: "pTcpSynSent", symbol: "TCP_SYN_ACK", to: "pTcpSynReceived", status: "ok" },
    { from: "pTcpSynReceived", symbol: "TCP_ACK", to: "pTcpEstablished", status: "ok" },
    {
      from: "pTcpEstablished",
      symbol: `APP_${normalizedProtocol}`,
      to: `p${normalizedProtocol}`,
      status: "ok"
    },
    { from: `p${normalizedProtocol}`, symbol: "TCP_FIN", to: "pTcpFinWait", status: "ok" },
    { from: "pTcpFinWait", symbol: "TCP_FIN_ACK", to: "pTcpClosed", status: "ok" }
  ]);
}

function buildUdpPhase(
  startState: string,
  detectedProtocol: string,
  normalizedProtocol: string,
  delivered: boolean
): AutomataTransition[] {
  if (detectedProtocol === "DNS") {
    return [
      { from: startState, symbol: "UDP_DATAGRAM_OUT", to: "pUdpTx", status: "ok" },
      { from: "pUdpTx", symbol: "DNS_QUERY", to: "pDnsWait", status: "ok" },
      {
        from: "pDnsWait",
        symbol: delivered ? "DNS_RESPONSE" : "DNS_TIMEOUT",
        to: delivered ? "pDnsOk" : "pDnsError",
        status: delivered ? ("ok" as const) : ("error" as const)
      }
    ];
  }

  return [
    { from: startState, symbol: "UDP_DATAGRAM_OUT", to: "pUdpTx", status: "ok" },
    {
      from: "pUdpTx",
      symbol: `APP_${normalizedProtocol}`,
      to: delivered ? `p${normalizedProtocol}` : "pUdpError",
      status: delivered ? ("ok" as const) : ("error" as const)
    }
  ];
}

function isPrecheckFailure(failureReason: string): boolean {
  return (
    failureReason.includes("ip de pc1 invalida") ||
    failureReason.includes("ip de pc2 invalida") ||
    failureReason.includes("mascara") ||
    failureReason.includes("quedaron en la misma red") ||
    failureReason.includes("puerto")
  );
}

function isArpFailure(failureReason: string): boolean {
  return (
    failureReason.includes("pc1") &&
    (failureReason.includes("gateway") || failureReason.includes("puerta de enlace"))
  );
}

function parseIpv4(value: string): number[] | null {
  const parts = value.split(".");
  if (parts.length !== 4) {
    return null;
  }

  if (parts.some((part) => !/^\d+$/.test(part))) {
    return null;
  }

  const octets = parts.map((part) => Number(part));
  if (octets.some((octet) => Number.isNaN(octet) || octet < 0 || octet > 255)) {
    return null;
  }

  return octets;
}

function isSameNetwork(ipA: number[], ipB: number[], mask: number[]): boolean {
  return ipA.every((octet, index) => (octet & mask[index]) === (ipB[index] & mask[index]));
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function appendUnique(values: string[], value: string) {
  if (!values.includes(value)) {
    values.push(value);
  }
}

function completeDefinitionTransitions(
  states: string[],
  alphabet: string[],
  explicitTransitions: AutomataDefinition["transitions"],
  sinkState: string
): AutomataDefinition["transitions"] {
  const completed = [...explicitTransitions];
  const defined = new Set(explicitTransitions.map((transition) => `${transition.from}::${transition.symbol}`));

  states.forEach((state) => {
    alphabet.forEach((symbol) => {
      if (!defined.has(`${state}::${symbol}`)) {
        completed.push({
          from: state,
          symbol,
          to: sinkState,
          implicit: true
        });
      }
    });
  });

  return completed;
}
