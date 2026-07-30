import { TransicionAutomata } from "../tipos/simulacion";

const ETIQUETAS_DISPOSITIVOS: Record<string, string> = {
  PC1: "PC 1",
  PC2: "PC 2",
  Router1: "Router 1",
  Switch1: "Switch 1",
  Switch2: "Switch 2"
};

const ETIQUETAS_ESTADOS: Record<string, string> = {
  q0: "Inicio red",
  q1: "IP origen valida",
  q2: "IP destino valida",
  q3: "Mascaras validas",
  q4: "Transporte valido",
  q5: "Puerto validado",
  q6: "LAN diferentes",
  q7: "Puerta enlace",
  q8: "Ruta valida",
  q9: "Destino alcanzado",
  qFinal: "Comunicacion completada",
  qError: "Rechazo permanente",
  d0: "Inicio DHCP de red",
  dClientReady: "Cliente sin IP",
  dBroadcast: "Broadcast en LAN 1",
  dRelay: "Router como DHCP Relay",
  dServer: "Servidor DHCP alcanzado",
  dFinal: "Ruta DHCP operativa",
  dError: "Error de red DHCP",
  p0: "Inicio protocolo",
  pL2: "Trama lista",
  pArpWait: "Espera ARP",
  pArpOk: "ARP resuelto",
  pArpError: "Error ARP",
  pTcpSynSent: "SYN enviado",
  pTcpSynReceived: "SYN-ACK recibido",
  pTcpEstablished: "TCP conectado",
  pTcpFinWait: "Cierre TCP",
  pTcpClosed: "Conexion TCP finalizada",
  pTcpError: "Conexion TCP rechazada",
  pUdpTx: "UDP enviado",
  pUdpError: "Error UDP",
  pDnsWait: "Espera DNS",
  pDnsOk: "DNS resuelto",
  pDnsError: "Error DNS",
  pDhcpReady: "Cliente DHCP listo",
  pDhcpDiscoverSent: "DHCPDISCOVER enviado",
  pDhcpRelayed: "Solicitud reenviada",
  pDhcpOfferReceived: "DHCPOFFER recibido",
  pDhcpRequestSent: "DHCPREQUEST enviado",
  pDhcpRequestRelayed: "DHCPREQUEST reenviado",
  pDhcpAckReceived: "DHCPACK recibido",
  pDhcpBound: "Configuracion DHCP aplicada",
  pDhcpError: "Tiempo de espera DHCP",
  pProtocolError: "Error protocolo",
  pSink: "Rechazo permanente protocolo"
};

const ETIQUETAS_TRANSICIONES: Record<string, string> = {
  IP_ORIGEN_OK: "IP de origen valida",
  IP_DESTINO_OK: "IP de destino valida",
  MASCARA_OK: "Mascara valida",
  TRANSPORTE_OK: "Transporte valido",
  TRANSPORTE_INVALIDO: "Transporte invalido",
  PUERTO_OK: "Puerto valido",
  PUERTO_INVALIDO: "Puerto invalido",
  IP_HOST_NO_UTILIZABLE: "IP de red o broadcast",
  IP_DUPLICADA: "IP duplicada",
  MASCARAS_INCOHERENTES: "Mascaras incoherentes",
  REDES_SUPERPUESTAS: "Redes superpuestas",
  DISTINTA_RED: "Destino en otra red",
  GATEWAY_OK: "Puerta de enlace valida",
  DESTINO_ALCANZADO: "Destino alcanzado",
  RUTA_OK: "Ruta encontrada",
  GATEWAY_INVALIDO: "Puerta de enlace invalida",
  GATEWAY_FUERA_DE_RED: "Puerta de enlace fuera de red",
  GATEWAY_NO_CORRESPONDE_ROUTER: "Puerta de enlace no coincide",
  RUTA_NO_ENCONTRADA: "Ruta no encontrada",
  GATEWAY_DESTINO_FORMATO_INVALIDO: "Gateway de retorno invalido",
  GATEWAY_DESTINO_FUERA_DE_RED: "Gateway de retorno fuera de red",
  GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER: "Gateway de retorno incorrecto",
  RETORNO_OK: "Ruta de retorno valida",
  DHCP_CONFIG_OK: "Configuracion para DHCP Relay valida",
  DHCP_CONFIG_INVALIDA: "Configuracion para DHCP Relay invalida",
  DHCP_BROADCAST_LAN1: "Broadcast DHCP en LAN 1",
  DHCP_RELAY_A_SERVIDOR: "Relay reenvia hacia servidor",
  DHCP_SERVIDOR_ALCANZADO: "Servidor DHCP alcanzado",
  DHCP_RUTA_RELAY_OK: "Ruta del DHCP Relay operativa",
  IP_ORIGEN_INVALIDA: "IP de origen invalida",
  IP_DESTINO_INVALIDA: "IP de destino invalida",
  MASCARA_INVALIDA: "Mascara invalida",
  MISMA_RED: "Origen y destino en misma red",
  PRECHECK_FAILED: "Chequeo previo fallido",
  FRAME_READY: "Trama preparada",
  ARP_REQUEST_GATEWAY: "Solicitud ARP a puerta de enlace",
  ARP_REPLY_GATEWAY: "Respuesta ARP de puerta de enlace",
  ARP_TIMEOUT_GATEWAY: "Tiempo de espera ARP",
  TCP_SYN: "Inicio TCP",
  TCP_SYN_ACK: "Respuesta TCP",
  TCP_ACK: "Confirmacion TCP",
  TCP_TIMEOUT: "Tiempo de espera TCP",
  TCP_RST: "Puerto TCP rechazado",
  TCP_FIN: "Cierre TCP",
  TCP_FIN_ACK: "Confirmacion de cierre TCP",
  UDP_DATAGRAM_OUT: "Datagrama UDP enviado",
  DNS_QUERY: "Consulta DNS",
  DNS_RESPONSE: "Respuesta DNS",
  DNS_TIMEOUT: "Tiempo de espera DNS",
  DHCP_CLIENT_START: "Cliente comienza sin IP",
  DHCP_DISCOVER_BROADCAST: "DHCPDISCOVER por broadcast",
  DHCP_RELAY_FORWARD: "Relay reenvia DHCPDISCOVER",
  DHCP_OFFER_RELAYED: "DHCPOFFER vuelve mediante relay",
  DHCP_TIMEOUT: "Tiempo de espera DHCP",
  DHCP_REQUEST_BROADCAST: "DHCPREQUEST por broadcast",
  DHCP_RELAY_REQUEST: "Relay reenvia DHCPREQUEST",
  DHCP_ACK_RELAYED: "DHCPACK vuelve mediante relay",
  DHCP_CONFIG_APPLIED: "Configuracion DHCP aplicada"
};

const ETIQUETAS_PROTOCOLOS: Record<string, string> = {
  DNS: "DNS",
  HTTP: "HTTP",
  HTTPS: "HTTPS",
  DHCP: "DHCP"
};

const ETIQUETAS_RESULTADOS: Record<string, string> = {
  ok: "correcto",
  error: "error",
  warn: "advertencia",
  info: "informacion",
  neutral: "pendiente"
};

export function formatearNombreDispositivo(name: string): string {
  return ETIQUETAS_DISPOSITIVOS[name] ?? name;
}

export function formatearRecorridoRed(path: string[]): string {
  return path.map(formatearNombreDispositivo).join(" -> ");
}

export function formatearEstadoAutomata(state: string): string {
  const mapped = ETIQUETAS_ESTADOS[state];
  if (mapped) {
    return mapped;
  }

  if (state.startsWith("p") && state.length > 1) {
    return `Protocolo ${humanizarIdentificador(state.slice(1))}`;
  }

  if (state.startsWith("q") && state.length > 1) {
    return `Estado ${state.slice(1)}`;
  }

  return humanizarIdentificador(state);
}

export function formatearSimboloTransicion(symbol: string): string {
  const mapped = ETIQUETAS_TRANSICIONES[symbol];
  if (mapped) {
    return mapped;
  }

  if (symbol.startsWith("APP_")) {
    return `Aplicacion ${humanizarIdentificador(symbol.replace("APP_", ""))}`;
  }

  if (symbol.startsWith("PUERTO_")) {
    return `Puerto ${symbol.replace("PUERTO_", "")}`;
  }

  return humanizarIdentificador(symbol);
}

export function formatearTransicionAutomata(transition: TransicionAutomata): string {
  return `${formatearEstadoAutomata(transition.from)} --${formatearSimboloTransicion(transition.symbol)}--> ${formatearEstadoAutomata(
    transition.to
  )}`;
}

export function formatearNombreProtocolo(protocol: string): string {
  return ETIQUETAS_PROTOCOLOS[protocol] ?? protocol.replace(/-/g, " ");
}

export function formatearEtiquetaEstado(status: string): string {
  return ETIQUETAS_RESULTADOS[status] ?? status;
}

export function formatearResultadoProtocolo(networkAccepted: boolean, protocolAccepted: boolean): string {
  if (!networkAccepted) {
    return "No completado por falla de red";
  }

  return protocolAccepted ? "Aceptado" : "Rechazado";
}

function humanizarIdentificador(value: string): string {
  const readable = value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();

  if (!readable) {
    return value;
  }

  return readable
    .split(" ")
    .filter(Boolean)
    .map((word, index) => {
      const upper = word.toUpperCase();
      if (upper === word && word.length <= 5) {
        return upper;
      }

      const lower = word.toLowerCase();
      return index === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
    })
    .join(" ");
}
