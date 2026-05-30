import { AutomataTransition, SimulationResponse } from "../types/simulation";

export interface PlaybackFrame {
  id: string;
  kind: "network" | "protocol";
  transition: AutomataTransition;
  packetNode: string;
  packetNodeIndex: number;
  title: string;
  explanation: string;
}

const NETWORK_TRANSITION_EXPLANATIONS: Record<string, string> = {
  IP_ORIGEN_OK: "PC1 valida que su IP de origen es correcta y puede iniciar el envio.",
  IP_DESTINO_OK: "El sistema confirma que la IP de destino existe y tiene formato valido.",
  MASCARA_OK: "La mascara de red es coherente y se puede calcular pertenencia de red.",
  DISTINTA_RED: "PC1 detecta que PC2 esta fuera de su red local y debe usar gateway.",
  GATEWAY_OK: "El gateway es alcanzable desde PC1 y el paquete sale hacia Router1.",
  RUTA_OK: "Router1 encuentra una ruta valida y reenvia hacia la red de PC2.",
  DESTINO_ALCANZADO: "PC2 recibe el paquete; el recorrido de red finaliza con exito.",
  GATEWAY_FUERA_DE_RED: "Error: el gateway configurado no pertenece a la red local de PC1.",
  GATEWAY_NO_CORRESPONDE_ROUTER: "Error: el gateway no coincide con la interfaz del router esperada.",
  RUTA_NO_ENCONTRADA: "Error: Router1 no encontro una ruta valida hacia la red destino.",
  RUTA_DESTINO_INVALIDA: "Error: la red de destino o su gateway no son consistentes.",
  IP_ORIGEN_INVALIDA: "Error: la direccion IP de PC1 no es valida.",
  IP_DESTINO_INVALIDA: "Error: la direccion IP de PC2 no es valida.",
  MASCARA_INVALIDA: "Error: se detecto una mascara invalida.",
  MISMA_RED: "La topologia esperaba redes distintas para enrutar, pero quedaron en la misma red."
};

export function buildPlaybackFrames(result: SimulationResponse): PlaybackFrame[] {
  const safePath = result.reachedPath.length > 0 ? result.reachedPath : ["PC1"];
  const frames: PlaybackFrame[] = [];

  let lastPacketNodeIndex = 0;
  result.networkAutomataTrace.forEach((transition, index) => {
    const estimatedNodeIndex = estimateNetworkPacketNodeIndex(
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
      title: stringifyTransition(transition),
      explanation: describeNetworkTransition(transition)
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
      title: stringifyTransition(transition),
      explanation: describeProtocolTransition(transition)
    });
  });

  return frames;
}

function stringifyTransition(transition: AutomataTransition): string {
  return `${transition.from} --${transition.symbol}--> ${transition.to}`;
}

function describeNetworkTransition(transition: AutomataTransition): string {
  const mapped = NETWORK_TRANSITION_EXPLANATIONS[transition.symbol];
  if (mapped) {
    return mapped;
  }

  if (transition.status === "error") {
    return "La simulacion encontro una condicion de error en esta transicion.";
  }

  return "El automata de red avanza al siguiente estado validando la condicion actual.";
}

function describeProtocolTransition(transition: AutomataTransition): string {
  if (transition.symbol === "TCP") {
    return "Se identifica que el paquete usa transporte TCP.";
  }
  if (transition.symbol === "UDP") {
    return "Se identifica que el paquete usa transporte UDP.";
  }
  if (transition.symbol === "ICMP") {
    return "Se identifica trafico ICMP sin puertos de aplicacion.";
  }
  if (transition.symbol.startsWith("PUERTO_")) {
    const port = transition.symbol.replace("PUERTO_", "");
    return `Se analiza el puerto ${port} para determinar el protocolo de aplicacion.`;
  }

  return "El automata de protocolo procesa la firma de transporte/aplicacion.";
}

function estimateNetworkPacketNodeIndex(
  transition: AutomataTransition,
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
