import { TransicionAutomata, RespuestaSimulacion } from "../tipos/simulacion";
import { formatearTransicionAutomata } from "../utilidades/etiquetasVisuales";

export interface CuadroReproduccion {
  id: string;
  kind: "network" | "protocol";
  transition: TransicionAutomata;
  packetNode: string;
  packetNodeIndex: number;
  title: string;
  explanation: string;
}

const EXPLICACIONES_TRANSICIONES_RED: Record<string, string> = {
  IP_ORIGEN_OK: "PC1 valida que su IP de origen es correcta y puede iniciar el envio.",
  IP_DESTINO_OK: "El sistema confirma que la IP de destino existe y tiene formato valido.",
  MASCARA_OK: "La mascara de red es coherente y se puede calcular pertenencia de red.",
  TRANSPORTE_OK: "El paquete utiliza un protocolo admitido por el simulador: TCP, UDP o ICMP.",
  PUERTO_OK: "El puerto contiene un numero entre 1 y 65535.",
  PUERTO_NO_APLICA: "ICMP trabaja directamente sobre IP y no utiliza puertos TCP/UDP.",
  DISTINTA_RED: "PC1 detecta que PC2 esta fuera de su red local y debe usar la puerta de enlace.",
  GATEWAY_OK: "La puerta de enlace es alcanzable desde PC1 y el paquete sale hacia el enrutador.",
  RUTA_OK: "El enrutador encuentra una ruta valida y reenvia hacia la red de PC2.",
  DESTINO_ALCANZADO: "PC2 recibe la solicitud enviada por PC1.",
  GATEWAY_DESTINO_FORMATO_INVALIDO: "Error: PC2 recibio la solicitud, pero su gateway no tiene un formato valido para responder.",
  GATEWAY_DESTINO_FUERA_DE_RED: "Error: PC2 recibio la solicitud, pero su gateway esta fuera de la red local.",
  GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER: "Error: PC2 envia la respuesta a una direccion que no corresponde a Router1 eth1.",
  RETORNO_OK: "PC2 dispone de una ruta de retorno valida y puede responder a PC1.",
  GATEWAY_FUERA_DE_RED: "Error: la puerta de enlace configurada no pertenece a la red local de PC1.",
  GATEWAY_NO_CORRESPONDE_ROUTER: "Error: la puerta de enlace no coincide con la interfaz del enrutador esperada.",
  RUTA_NO_ENCONTRADA: "Error: el enrutador no encontro una ruta valida hacia la red destino.",
  IP_ORIGEN_INVALIDA: "Error: la direccion IP de PC1 no es valida.",
  IP_DESTINO_INVALIDA: "Error: la direccion IP de PC2 no es valida.",
  MASCARA_INVALIDA: "Error: se detecto una mascara invalida.",
  TRANSPORTE_INVALIDO: "Error: el protocolo no es TCP, UDP ni ICMP.",
  PUERTO_INVALIDO: "Error: el puerto no es numerico o esta fuera del rango 1-65535.",
  IP_HOST_NO_UTILIZABLE: "Error: una IP asignada corresponde a la direccion de red o de broadcast.",
  IP_DUPLICADA: "Error: dos equipos o interfaces tienen la misma direccion IP.",
  MASCARAS_INCOHERENTES: "Error: una PC y la interfaz del router de su LAN utilizan mascaras diferentes.",
  REDES_SUPERPUESTAS: "Error: las LAN de origen y destino se superponen y no pueden enrutarse como redes distintas.",
  MISMA_RED: "La topologia esperaba redes distintas para enrutar, pero quedaron en la misma red."
};

export function construirCuadrosReproduccion(result: RespuestaSimulacion): CuadroReproduccion[] {
  const safePath = result.reachedPath.length > 0 ? result.reachedPath : ["PC1"];
  const frames: CuadroReproduccion[] = [];

  let lastPacketNodeIndex = 0;
  result.networkAutomataTrace.forEach((transition, index) => {
    const estimatedNodeIndex = estimarIndiceDispositivoPaquete(
      transition,
      index,
      result.networkAutomataTrace.length,
      safePath.length
    );
    const packetNodeIndex = Math.max(lastPacketNodeIndex, estimatedNodeIndex);
    lastPacketNodeIndex = packetNodeIndex;

    frames.push({
      id: `network-${index}-${transition.symbol}`,
      kind: "network",
      transition,
      packetNode: safePath[packetNodeIndex],
      packetNodeIndex,
      title: convertirTransicionATexto(transition),
      explanation: describirTransicionRed(transition)
    });
  });

  const protocolNodeIndex = safePath.length - 1;
  const protocolNode = safePath[protocolNodeIndex];
  result.protocolAutomataTrace.forEach((transition, index) => {
    frames.push({
      id: `protocol-${index}-${transition.symbol}`,
      kind: "protocol",
      transition,
      packetNode: protocolNode,
      packetNodeIndex: protocolNodeIndex,
      title: convertirTransicionATexto(transition),
      explanation: describirTransicionProtocolo(transition)
    });
  });

  return frames;
}

function convertirTransicionATexto(transition: TransicionAutomata): string {
  return formatearTransicionAutomata(transition);
}

function describirTransicionRed(transition: TransicionAutomata): string {
  const mapped = EXPLICACIONES_TRANSICIONES_RED[transition.symbol];
  if (mapped) {
    return mapped;
  }

  if (transition.status === "error") {
    return "La simulacion encontro una condicion de error en esta transicion.";
  }

  return "El automata de red avanza al siguiente estado validando la condicion actual.";
}

function describirTransicionProtocolo(transition: TransicionAutomata): string {
  const protocolStepExplanations: Record<string, string> = {
    PRECHECK_FAILED: "La simulacion detecto una inconsistencia previa al envio del paquete.",
    FRAME_READY: "La trama Ethernet se prepara para salir desde PC1.",
    ARP_REQUEST_GATEWAY: "PC1 emite ARP para resolver la MAC de la puerta de enlace.",
    ARP_REPLY_GATEWAY: "La puerta de enlace responde ARP y se aprende su direccion MAC.",
    ARP_TIMEOUT_GATEWAY: "No hubo respuesta ARP de la puerta de enlace; el envio se aborta.",
    TCP_SYN: "Inicio de la conexion TCP con un segmento SYN.",
    TCP_SYN_ACK: "El extremo remoto responde con SYN-ACK.",
    TCP_ACK: "PC1 confirma con ACK y la sesion TCP queda establecida.",
    TCP_TIMEOUT: "No llego SYN-ACK dentro de tiempo; la sesion TCP falla.",
    TCP_RST: "PC2 responde RST: el equipo es alcanzable, pero no hay un servicio escuchando en ese puerto TCP.",
    TCP_FIN: "Se inicia el cierre ordenado de la sesion TCP.",
    TCP_FIN_ACK: "La sesion TCP se cierra de forma controlada.",
    UDP_DATAGRAM_OUT: "Se envia un datagrama UDP sin conexion previa.",
    DNS_QUERY: "Se lanza una consulta DNS al servidor configurado.",
    DNS_RESPONSE: "Llega una respuesta DNS valida.",
    DNS_TIMEOUT: "La consulta DNS expiro sin respuesta.",
    DHCP_DISCOVER: "PC1 difunde DHCP Discover para localizar al servidor didactico en Router1.",
    DHCP_OFFER: "Router1 ofrece una configuracion de red a PC1.",
    DHCP_REQUEST: "PC1 solicita formalmente la configuracion ofrecida.",
    DHCP_ACK: "Router1 confirma la concesion DHCP.",
    DHCP_TIMEOUT: "No se recibio una oferta DHCP dentro del tiempo esperado.",
    ICMP_ECHO_REQUEST: "PC1 envia una solicitud ICMP Echo Request hacia PC2.",
    ICMP_ECHO_REPLY: "PC2 responde con ICMP Echo Reply.",
    ICMP_TIMEOUT: "No se recibio ICMP Echo Reply dentro del tiempo esperado."
  };

  const mapped = protocolStepExplanations[transition.symbol];
  if (mapped) {
    return mapped;
  }

  if (transition.symbol.startsWith("APP_")) {
    const appLabel = transition.symbol.replace("APP_", "").replace(/_/g, " ");
    return `La sesion se asocia al protocolo de aplicacion ${appLabel}.`;
  }

  if (transition.symbol === "TCP") {
    return "Se identifica que el paquete usa transporte TCP.";
  }
  if (transition.symbol === "UDP") {
    return "Se identifica que el paquete usa transporte UDP.";
  }
  if (transition.symbol.startsWith("PUERTO_")) {
    const port = transition.symbol.replace("PUERTO_", "");
    return `Se analiza el puerto ${port} para determinar el protocolo de aplicacion.`;
  }

  return "El automata de protocolo procesa la firma de transporte/aplicacion.";
}

function estimarIndiceDispositivoPaquete(
  transition: TransicionAutomata,
  transitionIndex: number,
  totalTransitions: number,
  reachedPathLength: number
): number {
  if (reachedPathLength <= 1) {
    return 0;
  }

  if (transition.symbol === "DESTINO_ALCANZADO") {
    return reachedPathLength - 1;
  }

  if (transition.symbol === "RUTA_OK") {
    return Math.min(2, reachedPathLength - 1);
  }

  if (transition.symbol === "GATEWAY_OK") {
    return Math.min(1, reachedPathLength - 1);
  }

  if (totalTransitions <= 1) {
    return reachedPathLength - 1;
  }

  return Math.floor((transitionIndex / (totalTransitions - 1)) * (reachedPathLength - 1));
}
