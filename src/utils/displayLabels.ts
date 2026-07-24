import { AutomataTransition } from "../types/simulation";

const DEVICE_LABELS: Record<string, string> = {
  PC1: "PC 1",
  PC2: "PC 2",
  Router1: "Router 1",
  Switch1: "Switch 1",
  Switch2: "Switch 2"
};

const STATE_LABELS: Record<string, string> = {
  q0: "Inicio red",
  q1: "IP origen valida",
  q2: "IP destino valida",
  q3: "Mascaras validas",
  q4: "Transporte valido",
  q5: "Puerto validado",
  q6: "LAN diferentes",
  q7: "Puerta enlace",
  q8: "Ruta valida",
  qFinal: "Entregado",
  qError: "Rechazo permanente",
  p0: "Inicio protocolo",
  pL2: "Trama lista",
  pArpWait: "Espera ARP",
  pArpOk: "ARP resuelto",
  pArpError: "Error ARP",
  pTcpSynSent: "SYN enviado",
  pTcpSynReceived: "SYN-ACK recibido",
  pTcpEstablished: "TCP conectado",
  pTcpFinWait: "Cierre TCP",
  pTcpClosed: "TCP cerrado",
  pTcpError: "Error TCP",
  pUdpTx: "UDP enviado",
  pUdpError: "Error UDP",
  pDnsWait: "Espera DNS",
  pDnsOk: "DNS resuelto",
  pDnsError: "Error DNS",
  pDhcpSelecting: "Buscando DHCP",
  pDhcpRequesting: "Solicitando DHCP",
  pDhcpBinding: "Asignando DHCP",
  pDhcpBound: "DHCP asignado",
  pDhcpError: "Error DHCP",
  pIcmpWait: "Espera ICMP",
  pIcmpOk: "ICMP correcto",
  pIcmpError: "Error ICMP",
  pProtocolError: "Error protocolo",
  pSink: "Rechazo permanente protocolo"
};

const TRANSITION_LABELS: Record<string, string> = {
  IP_ORIGEN_OK: "IP de origen valida",
  IP_DESTINO_OK: "IP de destino valida",
  MASCARA_OK: "Mascara valida",
  TRANSPORTE_OK: "Transporte valido",
  TRANSPORTE_INVALIDO: "Transporte invalido",
  PUERTO_OK: "Puerto valido",
  PUERTO_INVALIDO: "Puerto invalido",
  PUERTO_NO_APLICA: "Puerto no aplica",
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
  RUTA_DESTINO_INVALIDA: "Ruta destino invalida",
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
  TCP_FIN: "Cierre TCP",
  TCP_FIN_ACK: "Confirmacion de cierre TCP",
  UDP_DATAGRAM_OUT: "Datagrama UDP enviado",
  DNS_QUERY: "Consulta DNS",
  DNS_RESPONSE: "Respuesta DNS",
  DNS_TIMEOUT: "Tiempo de espera DNS",
  DHCP_DISCOVER: "Busqueda DHCP",
  DHCP_OFFER: "Oferta DHCP",
  DHCP_REQUEST: "Solicitud DHCP",
  DHCP_ACK: "Confirmacion DHCP",
  DHCP_TIMEOUT: "Tiempo de espera DHCP",
  ICMP_ECHO_REQUEST: "Eco ICMP enviado",
  ICMP_ECHO_REPLY: "Eco ICMP recibido",
  ICMP_DESTINATION_UNREACHABLE: "Destino ICMP inalcanzable",
  ICMP_TIME_EXCEEDED: "Tiempo ICMP excedido"
};

const PROTOCOL_LABELS: Record<string, string> = {
  "FTP-DATA": "FTP datos",
  FTP: "FTP",
  SSH: "SSH",
  SMTP: "SMTP",
  DNS: "DNS",
  HTTP: "HTTP",
  POP3: "POP3",
  IMAP: "IMAP",
  HTTPS: "HTTPS",
  DHCP: "DHCP",
  TFTP: "TFTP",
  NTP: "NTP",
  ICMP: "ICMP"
};

const STATUS_LABELS: Record<string, string> = {
  ok: "correcto",
  error: "error",
  warn: "advertencia",
  info: "informacion",
  neutral: "pendiente"
};

export function formatDeviceName(name: string): string {
  return DEVICE_LABELS[name] ?? name;
}

export function formatNetworkPath(path: string[]): string {
  return path.map(formatDeviceName).join(" -> ");
}

export function formatAutomataState(state: string): string {
  const mapped = STATE_LABELS[state];
  if (mapped) {
    return mapped;
  }

  if (state.startsWith("p") && state.length > 1) {
    return `Protocolo ${humanizeIdentifier(state.slice(1))}`;
  }

  if (state.startsWith("q") && state.length > 1) {
    return `Estado ${state.slice(1)}`;
  }

  return humanizeIdentifier(state);
}

export function formatTransitionSymbol(symbol: string): string {
  const mapped = TRANSITION_LABELS[symbol];
  if (mapped) {
    return mapped;
  }

  if (symbol.startsWith("APP_")) {
    return `Aplicacion ${humanizeIdentifier(symbol.replace("APP_", ""))}`;
  }

  if (symbol.startsWith("PUERTO_")) {
    return `Puerto ${symbol.replace("PUERTO_", "")}`;
  }

  return humanizeIdentifier(symbol);
}

export function formatAutomataTransition(transition: AutomataTransition): string {
  return `${formatAutomataState(transition.from)} --${formatTransitionSymbol(transition.symbol)}--> ${formatAutomataState(
    transition.to
  )}`;
}

export function formatProtocolName(protocol: string): string {
  return PROTOCOL_LABELS[protocol] ?? protocol.replace(/-/g, " ");
}

export function formatStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

function humanizeIdentifier(value: string): string {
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
