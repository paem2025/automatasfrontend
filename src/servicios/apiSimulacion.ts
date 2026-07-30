import axios from "axios";
import { recorridoCanonico } from "../datos/configuracionPredeterminada";
import {
  DefinicionAutomata,
  TransicionAutomata,
  ConfiguracionPaquete,
  SolicitudSimulacion,
  RespuestaSimulacion,
  PasoSimulacion,
  EstadoPaso
} from "../tipos/simulacion";
import { formatearNombreProtocolo } from "../utilidades/etiquetasVisuales";

const URL_BASE_API = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? "" : "http://localhost:8080");
const USAR_MODO_SIMULADO = import.meta.env.VITE_USE_MOCK === "true";

export async function simularPaquete(request: SolicitudSimulacion): Promise<RespuestaSimulacion> {
  if (USAR_MODO_SIMULADO) {
    return simularLocalmente(request);
  }

  try {
    const response = await axios.post<unknown>(`${URL_BASE_API}/api/simulate`, request);
    return normalizarRespuestaSimulacion(response.data, request);
  } catch (error) {
    if (!axios.isAxiosError(error)) {
      throw error;
    }

    const message = extraerMensajeError(error.response?.data) ?? error.message ?? "No se pudo conectar con el backend.";
    throw new Error(message, { cause: error });
  }
}

function extraerMensajeError(payload: unknown): string | null {
  const record = comoRegistro(payload);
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

export function normalizarRespuestaSimulacion(
  payload: unknown,
  request: SolicitudSimulacion
): RespuestaSimulacion {
  const record = comoRegistro(payload);
  if (!record) {
    throw new Error("El servicio devolvio una respuesta invalida.");
  }

  const deliveredRaw =
    record.delivered ?? record.success ?? record.packetDelivered ?? record.packet_delivered;
  const delivered = leerBooleano(deliveredRaw);
  if (delivered === null) {
    throw new Error("El servicio devolvio un estado de entrega invalido.");
  }
  const networkAccepted = leerBooleano(
    record.networkAccepted ?? record.network_accepted
  ) ?? delivered;
  const protocolAccepted = leerBooleano(
    record.protocolAccepted ?? record.protocol_accepted
  ) ?? delivered;

  const reachedPath =
    leerArregloTextos(
      record.reachedPath ?? record.reached_path ?? record.pathReached ?? record.path_reached
    ) ?? (networkAccepted ? recorridoCanonico : ["PC1"]);

  const fullPath =
    leerArregloTextos(record.fullPath ?? record.full_path ?? record.path ?? record.expectedPath) ??
    recorridoCanonico;

  const resultLabel =
    leerTexto(record.resultLabel ?? record.result ?? record.status) ??
    (delivered ? "Paquete entregado correctamente" : "Paquete descartado");

  const detectedProtocol =
    leerTexto(record.detectedProtocol ?? record.protocol ?? record.applicationProtocol) ??
    detectarProtocoloAplicacion(request.packet);

  const reason =
    leerTexto(record.reason ?? record.motivo ?? record.message) ??
    (delivered
      ? "El paquete recorrio toda la topologia y alcanzo PC2."
      : "El servicio indico que el paquete no pudo ser entregado.");

  const steps =
    leerPasos(record.steps) ??
    crearPasosPredeterminados(request, networkAccepted, protocolAccepted, reason);

  const networkAutomataTrace =
    leerTransiciones(record.networkAutomataTrace ?? record.network_automata_trace) ??
    crearTransicionesRedPredeterminadas(networkAccepted);

  const protocolAutomataTrace =
    leerTransiciones(record.protocolAutomataTrace ?? record.protocol_automata_trace) ??
    crearTransicionesProtocoloPredeterminadas(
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
    networkAutomata: leerDefinicionAutomata(record.networkAutomata ?? record.network_automata),
    networkAutomataTrace,
    protocolAutomata: leerDefinicionAutomata(record.protocolAutomata ?? record.protocol_automata),
    protocolAutomataTrace
  };
}

function leerDefinicionAutomata(value: unknown): DefinicionAutomata | undefined {
  const record = comoRegistro(value);
  if (!record) {
    return undefined;
  }

  const id = leerTexto(record.id) ?? "automata";
  const name = leerTexto(record.name) ?? id;
  const states = leerArregloTextos(record.states);
  const alphabet = leerArregloTextos(record.alphabet);
  const initialState = leerTexto(record.initialState ?? record.initial_state);
  const finalStates = leerArregloTextos(record.finalStates ?? record.final_states);
  const sinkState = leerTexto(record.sinkState ?? record.sink_state) ?? undefined;

  if (!states || !alphabet || !initialState || !finalStates) {
    return undefined;
  }

  const transitionsValue = record.transitions;
  if (!Array.isArray(transitionsValue)) {
    return undefined;
  }

  const transitions = transitionsValue
    .map((item) => {
      const transition = comoRegistro(item);
      if (!transition) {
        return null;
      }

      const from = leerTexto(transition.from);
      const symbol = leerTexto(transition.symbol);
      const to = leerTexto(transition.to);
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

function leerPasos(value: unknown): PasoSimulacion[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const steps = value
    .map((item): PasoSimulacion | null => {
      if (typeof item === "string") {
        return { description: item, status: "info" };
      }

      const record = comoRegistro(item);
      if (!record) {
        return null;
      }

      const description =
        leerTexto(record.description ?? record.label ?? record.text ?? record.step) ?? null;

      if (!description) {
        return null;
      }

      return {
        description,
        status: normalizarEstadoPaso(leerTexto(record.status) ?? "info")
      };
    })
    .filter((item): item is PasoSimulacion => item !== null);

  return steps.length > 0 ? steps : null;
}

function leerTransiciones(value: unknown): TransicionAutomata[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const transitions = value
    .map((item): TransicionAutomata | null => {
      const record = comoRegistro(item);
      if (!record) {
        return null;
      }

      const from = leerTexto(record.from ?? record.origin ?? record.stateFrom);
      const to = leerTexto(record.to ?? record.destination ?? record.stateTo);
      const symbol = leerTexto(record.symbol ?? record.input ?? record.event);
      if (!from || !to || !symbol) {
        return null;
      }

      const statusValue = leerTexto(record.status) ?? "neutral";
      const status = statusValue === "ok" || statusValue === "error" ? statusValue : "neutral";

      return {
        from,
        to,
        symbol,
        status
      };
    })
    .filter((item): item is TransicionAutomata => item !== null);

  return transitions.length > 0 ? transitions : null;
}

function normalizarEstadoPaso(value: string): EstadoPaso {
  if (value === "ok" || value === "warn" || value === "error" || value === "info") {
    return value;
  }

  return "info";
}

function leerTexto(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function leerBooleano(value: unknown): boolean | null {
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

function leerArregloTextos(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const output = value.filter((item): item is string => typeof item === "string" && item.length > 0);
  return output.length > 0 ? output : null;
}

function comoRegistro(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function crearPasosPredeterminados(
  request: SolicitudSimulacion,
  networkAccepted: boolean,
  protocolAccepted: boolean,
  reason: string
): PasoSimulacion[] {
  const protocol = detectarProtocoloAplicacion(request.packet);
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
      { description: `11. Se infiere el servicio ${formatearNombreProtocolo(protocol)}.`, status: "ok" }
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

function crearTransicionesRedPredeterminadas(delivered: boolean): TransicionAutomata[] {
  const portTransition: TransicionAutomata = {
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

function crearTransicionesProtocoloPredeterminadas(
  packet: ConfiguracionPaquete,
  detectedProtocol: string,
  networkAccepted: boolean,
  protocolAccepted: boolean,
  reason?: string
): TransicionAutomata[] {
  const failureReason = reason?.toLowerCase() ?? "";
  const normalizedProtocol = normalizarEstadoProtocolo(detectedProtocol);

  if (!networkAccepted && esFallaPrevia(failureReason)) {
    return [{ from: "p0", symbol: "PRECHECK_FAILED", to: "pProtocolError", status: "error" }];
  }

  const transitions = crearFaseArp(networkAccepted, failureReason);
  const lastState = transitions[transitions.length - 1]?.to ?? "p0";
  if (lastState === "pArpError") {
    return transitions;
  }

  if (packet.transport === "TCP") {
    return transitions.concat(
      crearFaseTcp(lastState, normalizedProtocol, protocolAccepted, packet.destinationService)
    );
  }

  return transitions.concat(
    crearFaseUdp(lastState, detectedProtocol, normalizedProtocol, protocolAccepted)
  );
}

function detectarProtocoloAplicacion(packet: ConfiguracionPaquete): string {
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

function normalizarEstadoProtocolo(protocol: string): string {
  const normalized = protocol
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return normalized || "UNKNOWN_PROTOCOL";
}

async function simularLocalmente(request: SolicitudSimulacion): Promise<RespuestaSimulacion> {
  await esperar(650);

  const pc1Ip = analizarIpv4(request.pc1.ip);
  const pc1Mask = analizarIpv4(request.pc1.mask);
  const pc1Gw = analizarIpv4(request.pc1.gateway);

  if (!pc1Ip || !pc1Mask || !pc1Gw) {
    return crearRespuestaDescartadaLocal(
      request,
      "IP, mascara o puerta de enlace de PC1 no tienen formato valido.",
      ["PC1"]
    );
  }

  if (!pertenecenMismaRed(pc1Ip, pc1Gw, pc1Mask)) {
    return crearRespuestaDescartadaLocal(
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
    return crearRespuestaDescartadaLocal(
      request,
      "El puerto destino debe estar entre 1 y 65535.",
      ["PC1"],
      { networkTrace: crearTransicionesPuertoInvalido() }
    );
  }

  if (request.pc1.gateway !== request.router.eth0.ip) {
    return crearRespuestaDescartadaLocal(
      request,
      "PC1 envia a la puerta de enlace, pero el enrutador no coincide con esa direccion.",
      ["PC1", "Switch1"]
    );
  }

  if (request.pc2.gateway !== request.router.eth1.ip) {
    return crearRespuestaDescartadaLocal(
      request,
      "PC2 recibio la solicitud, pero envia la respuesta a un gateway que no coincide con Router1 eth1.",
      recorridoCanonico,
      {
        resultLabel: "PC2 alcanzado; respuesta sin retorno",
        networkTrace: crearTransicionesFallaRetorno()
      }
    );
  }

  if (request.packet.transport === "UDP" && destinationPort === 67) {
    return simularDhcpLocalmente(request);
  }

  const protocol = detectarProtocoloAplicacion(request.packet);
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
      reachedPath: recorridoCanonico,
      fullPath: recorridoCanonico,
      detectedProtocol: protocol,
      reason,
      steps: crearPasosPredeterminados(request, true, false, reason),
      networkAutomata: definicionAutomataRedPredeterminada,
      networkAutomataTrace: crearTransicionesRedPredeterminadas(true),
      protocolAutomata: crearDefinicionAutomataProtocoloPredeterminada(request.packet, protocol, false),
      protocolAutomataTrace: crearTransicionesProtocoloPredeterminadas(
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
    reachedPath: recorridoCanonico,
    fullPath: recorridoCanonico,
    detectedProtocol: protocol,
    reason: `Transporte ${request.packet.transport} con puerto ${request.packet.destinationPort} se infiere como ${formatearNombreProtocolo(
      protocol
    )} mediante puertos convencionales con fines didacticos.`,
    steps: crearPasosPredeterminados(request, true, true, ""),
    networkAutomata: definicionAutomataRedPredeterminada,
    networkAutomataTrace: crearTransicionesRedPredeterminadas(true),
    protocolAutomata: crearDefinicionAutomataProtocoloPredeterminada(request.packet, protocol, true),
    protocolAutomataTrace: crearTransicionesProtocoloPredeterminadas(request.packet, protocol, true, true)
  };
}

function simularDhcpLocalmente(request: SolicitudSimulacion): RespuestaSimulacion {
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
    reachedPath: recorridoCanonico,
    fullPath: recorridoCanonico,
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
    networkAutomata: definicionAutomataRedDhcpPredeterminada,
    networkAutomataTrace: recorridoRedDhcpPredeterminado,
    protocolAutomata: definicionAutomataProtocoloDhcpPredeterminada,
    protocolAutomataTrace: crearRecorridoProtocoloDhcpPredeterminado(protocolAccepted)
  };
}

function crearRespuestaDescartadaLocal(
  request: SolicitudSimulacion,
  reason: string,
  reachedPath: string[],
  options?: {
    networkTrace?: TransicionAutomata[];
    resultLabel?: string;
  }
): RespuestaSimulacion {
  const protocol = detectarProtocoloAplicacion(request.packet);
  return {
    delivered: false,
    networkAccepted: false,
    protocolAccepted: false,
    resultLabel: options?.resultLabel ?? "Paquete descartado",
    reachedPath,
    fullPath: recorridoCanonico,
    detectedProtocol: protocol,
    reason,
    steps: crearPasosPredeterminados(request, false, false, reason),
    networkAutomata: definicionAutomataRedPredeterminada,
    networkAutomataTrace: options?.networkTrace ?? crearTransicionesRedPredeterminadas(false),
    protocolAutomata: crearDefinicionAutomataProtocoloPredeterminada(request.packet, protocol, false),
    protocolAutomataTrace: crearTransicionesProtocoloPredeterminadas(
      request.packet,
      protocol,
      false,
      false,
      reason
    )
  };
}

function crearTransicionesFallaRetorno(): TransicionAutomata[] {
  const successfulPrefix = crearTransicionesRedPredeterminadas(true).slice(0, -1);
  return successfulPrefix.concat({
    from: "q9",
    symbol: "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER",
    to: "qError",
    status: "error"
  });
}

function crearTransicionesPuertoInvalido(): TransicionAutomata[] {
  return [
    { from: "q0", symbol: "IP_ORIGEN_OK", to: "q1", status: "ok" },
    { from: "q1", symbol: "IP_DESTINO_OK", to: "q2", status: "ok" },
    { from: "q2", symbol: "MASCARA_OK", to: "q3", status: "ok" },
    { from: "q3", symbol: "TRANSPORTE_OK", to: "q4", status: "ok" },
    { from: "q4", symbol: "PUERTO_INVALIDO", to: "qError", status: "error" }
  ];
}

const estadosRedPredeterminados = ["q0", "q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "qFinal", "qError"];
const alfabetoRedPredeterminado = [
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
const transicionesExplicitasRedPredeterminadas = [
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

const definicionAutomataRedPredeterminada: DefinicionAutomata = {
  id: "network-routing-af",
  name: "AF de red",
  states: estadosRedPredeterminados,
  alphabet: alfabetoRedPredeterminado,
  initialState: "q0",
  finalStates: ["qFinal"],
  transitions: completarTransicionesDefinicion(
    estadosRedPredeterminados,
    alfabetoRedPredeterminado,
    transicionesExplicitasRedPredeterminadas,
    "qError"
  ),
  sinkState: "qError"
};

const estadosRedDhcpPredeterminados = [
  "d0",
  "dClientReady",
  "dBroadcast",
  "dRelay",
  "dServer",
  "dFinal",
  "dError"
];
const alfabetoRedDhcpPredeterminado = [
  "DHCP_CONFIG_OK",
  "DHCP_CONFIG_INVALIDA",
  "DHCP_BROADCAST_LAN1",
  "DHCP_RELAY_A_SERVIDOR",
  "DHCP_SERVIDOR_ALCANZADO",
  "DHCP_RUTA_RELAY_OK"
];
const transicionesExplicitasRedDhcpPredeterminadas = [
  { from: "d0", symbol: "DHCP_CONFIG_OK", to: "dClientReady" },
  { from: "d0", symbol: "DHCP_CONFIG_INVALIDA", to: "dError" },
  { from: "dClientReady", symbol: "DHCP_BROADCAST_LAN1", to: "dBroadcast" },
  { from: "dBroadcast", symbol: "DHCP_RELAY_A_SERVIDOR", to: "dRelay" },
  { from: "dRelay", symbol: "DHCP_SERVIDOR_ALCANZADO", to: "dServer" },
  { from: "dServer", symbol: "DHCP_RUTA_RELAY_OK", to: "dFinal" }
];
const recorridoRedDhcpPredeterminado: TransicionAutomata[] = transicionesExplicitasRedDhcpPredeterminadas
  .filter((transition) => transition.symbol !== "DHCP_CONFIG_INVALIDA")
  .map((transition) => ({ ...transition, status: "ok" }));
const definicionAutomataRedDhcpPredeterminada: DefinicionAutomata = {
  id: "network-dhcp-relay-af",
  name: "AF de red para DHCP Relay",
  states: estadosRedDhcpPredeterminados,
  alphabet: alfabetoRedDhcpPredeterminado,
  initialState: "d0",
  finalStates: ["dFinal"],
  transitions: completarTransicionesDefinicion(
    estadosRedDhcpPredeterminados,
    alfabetoRedDhcpPredeterminado,
    transicionesExplicitasRedDhcpPredeterminadas,
    "dError"
  ),
  sinkState: "dError"
};

const estadosProtocoloDhcpPredeterminados = [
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
const alfabetoProtocoloDhcpPredeterminado = [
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
const transicionesExplicitasProtocoloDhcpPredeterminadas = [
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
const definicionAutomataProtocoloDhcpPredeterminada: DefinicionAutomata = {
  id: "protocol-dhcp-relay-af",
  name: "AF de protocolo DHCP con Relay",
  states: estadosProtocoloDhcpPredeterminados,
  alphabet: alfabetoProtocoloDhcpPredeterminado,
  initialState: "p0",
  finalStates: ["pDhcpBound"],
  transitions: completarTransicionesDefinicion(
    estadosProtocoloDhcpPredeterminados,
    alfabetoProtocoloDhcpPredeterminado,
    transicionesExplicitasProtocoloDhcpPredeterminadas,
    "pSink"
  ),
  sinkState: "pSink"
};

function crearRecorridoProtocoloDhcpPredeterminado(accepted: boolean): TransicionAutomata[] {
  const start: TransicionAutomata[] = [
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

function crearDefinicionAutomataProtocoloPredeterminada(
  packet: ConfiguracionPaquete,
  detectedProtocol: string,
  protocolAccepted: boolean
): DefinicionAutomata {
  const transitions = crearTransicionesProtocoloPredeterminadas(
    packet,
    detectedProtocol,
    protocolAccepted,
    protocolAccepted
  );
  const states: string[] = [];
  const alphabet: string[] = [];

  transitions.forEach((transition) => {
    agregarUnico(states, transition.from);
    agregarUnico(states, transition.to);
    agregarUnico(alphabet, transition.symbol);
  });

  return {
    id: `protocol-af-${packet.transport.toLowerCase()}`,
    name: `AF de protocolo ${detectedProtocol}`,
    states: [...states, "pSink"],
    alphabet,
    initialState: transitions[0]?.from ?? "p0",
    finalStates: protocolAccepted ? [transitions[transitions.length - 1]?.to ?? "pProtocolError"] : [],
    transitions: completarTransicionesDefinicion(
      [...states, "pSink"],
      alphabet,
      transitions.map(({ from, symbol, to }) => ({ from, symbol, to })),
      "pSink"
    ),
    sinkState: "pSink"
  };
}

function crearFaseArp(delivered: boolean, failureReason: string): TransicionAutomata[] {
  const transitions: TransicionAutomata[] = [
    { from: "p0", symbol: "FRAME_READY", to: "pL2", status: "ok" },
    { from: "pL2", symbol: "ARP_REQUEST_GATEWAY", to: "pArpWait", status: "ok" }
  ];

  if (!delivered && esFallaArp(failureReason)) {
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

function crearFaseTcp(
  startState: string,
  normalizedProtocol: string,
  protocolAccepted: boolean,
  destinationService: ConfiguracionPaquete["destinationService"]
): TransicionAutomata[] {
  const handshake: TransicionAutomata[] = [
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

function crearFaseUdp(
  startState: string,
  detectedProtocol: string,
  normalizedProtocol: string,
  delivered: boolean
): TransicionAutomata[] {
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

function esFallaPrevia(failureReason: string): boolean {
  return (
    failureReason.includes("ip de pc1 invalida") ||
    failureReason.includes("ip de pc2 invalida") ||
    failureReason.includes("mascara") ||
    failureReason.includes("quedaron en la misma red") ||
    failureReason.includes("puerto")
  );
}

function esFallaArp(failureReason: string): boolean {
  return (
    failureReason.includes("pc1") &&
    (failureReason.includes("gateway") || failureReason.includes("puerta de enlace"))
  );
}

function analizarIpv4(value: string): number[] | null {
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

function pertenecenMismaRed(ipA: number[], ipB: number[], mask: number[]): boolean {
  return ipA.every((octet, index) => (octet & mask[index]) === (ipB[index] & mask[index]));
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function agregarUnico(values: string[], value: string) {
  if (!values.includes(value)) {
    values.push(value);
  }
}

function completarTransicionesDefinicion(
  states: string[],
  alphabet: string[],
  explicitTransitions: DefinicionAutomata["transitions"],
  sinkState: string
): DefinicionAutomata["transitions"] {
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
