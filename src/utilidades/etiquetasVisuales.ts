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
  q4: "Destino en otra red",
  q5: "Puerta de enlace valida",
  qArpEspera: "Espera respuesta ARP",
  q6: "ARP resuelto",
  q7: "Ruta encontrada",
  q8: "Destino alcanzado",
  q9: "Retorno preparado",
  qFinal: "Comunicacion completada",
  qError: "Rechazo permanente",
  p0: "Inicio protocolo",
  pL2: "Trama lista",
  pArpWait: "Espera ARP",
  pArpOk: "ARP resuelto",
  pArpError: "Error ARP",
  pTcpSynSent: "Solicitud de conexion TCP enviada",
  pTcpSynReceived: "Respuesta de conexion TCP recibida",
  pTcpEstablished: "Conexion TCP establecida",
  pTcpFinWait: "Cierre TCP solicitado",
  pTcpClosed: "Conexion TCP finalizada",
  pTcpError: "Conexion TCP rechazada",
  pUdpTx: "UDP enviado",
  pUdpError: "Error UDP",
  pDnsWait: "Espera DNS",
  pDnsOk: "DNS resuelto",
  pDnsError: "Error DNS",
  pDhcpDiscover: "Descubrimiento DHCP",
  pDhcpOffered: "Oferta DHCP recibida",
  pDhcpRequested: "Configuracion DHCP solicitada",
  pDhcpBound: "DHCP configurado",
  pDhcpError: "Error DHCP",
  pIcmpWait: "Espera ICMP",
  pIcmpOk: "Echo Reply recibido",
  pIcmpError: "Timeout ICMP",
  pProtocolError: "Error protocolo",
  pSink: "Rechazo permanente protocolo"
};

const ETIQUETAS_TRANSICIONES: Record<string, string> = {
  IP_ORIGEN_OK: "IP de origen valida",
  IP_DESTINO_OK: "IP de destino valida",
  MASCARA_OK: "Mascara valida",
  TRANSPORTE_OK: "Protocolo valido",
  TRANSPORTE_INVALIDO: "Protocolo invalido",
  PUERTO_OK: "Puerto valido",
  PUERTO_NO_APLICA: "Puerto no aplicable",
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
  DHCP_DISCOVER: "Descubrimiento DHCP",
  DHCP_OFFER: "Oferta DHCP",
  DHCP_REQUEST: "Solicitud DHCP",
  DHCP_ACK: "Confirmacion DHCP",
  DHCP_TIMEOUT: "Tiempo de espera DHCP",
  ICMP_ECHO_REQUEST: "Solicitud de eco ICMP",
  ICMP_ECHO_REPLY: "Respuesta de eco ICMP",
  ICMP_TIMEOUT: "Tiempo de espera ICMP"
};

const ETIQUETAS_PROTOCOLOS: Record<string, string> = {
  DNS: "DNS",
  HTTP: "HTTP",
  HTTPS: "HTTPS",
  DHCP: "DHCP",
  ICMP: "ICMP"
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
